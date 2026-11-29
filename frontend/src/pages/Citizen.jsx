import { useEffect, useState, useRef } from 'react';
import { Send, LifeBuoy, MapPin, ClipboardCheck, Search, Download, Trash2 } from 'lucide-react';
import { get, post, postForm, formatDate, shortId, del, downloadFile } from '../api';
import { SectionHeading, Panel, Field, Button, ErrorMessage, Success, Pill, Empty, SafeTable } from '../components/UI';
import MapView from '../components/MapView';
const initial = { crisisId: '', category: 'Food', description: '', urgency: 'Medium', peopleAffected: 1,
  requestedQuantity: 1, unit: 'parcels', latitude: 6.9271, longitude: 79.8612, medicalEmergency: false, accessibilityNeeded: false, evidenceUrl: null,
  adultsAffected: 0, childrenAffected: 0, elderlyOrDisabledCount: 0, emergencyContact: '', preferredLanguage: 'en' };
export default function Citizen() {
  const [form, setForm] = useState(initial), [crises, setCrises] = useState([]), [mine, setMine] = useState([]), [shelters, setShelters] = useState([]);
  const [error, setError] = useState(''), [success, setSuccess] = useState(''), [busy, setBusy] = useState(false), [query, setQuery] = useState('');
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [evidenceItems, setEvidenceItems] = useState([]);
  const [evidenceBusy, setEvidenceBusy] = useState(false);
  const submitting = useRef(false);
    const unitByCategory = { Food: 'parcels', Water: 'cases', Medicine: 'kits', Shelter: 'people', Transport: 'trips', Accessibility: 'items', Other: 'items' };
  const set = (k,v) => setForm(x=>k === 'category' ? ({...x, category:v, unit:unitByCategory[v] || 'items'}) : ({...x,[k]:v}));
  const load = async () => { const [c,r,s,h] = await Promise.all([get('/crises'),get('/requests'),get('/shelters'),get('/household/me')]); 
    setCrises(c); setMine(r); setShelters(s); 
    setForm(x=>({...x,crisisId: x.crisisId || c[0]?.id || '', 
      peopleAffected: h?.members ?? x.peopleAffected,
      adultsAffected: h?.adults ?? h?.members ?? x.adultsAffected,
      childrenAffected: h?.children ?? x.childrenAffected,
      elderlyOrDisabledCount: h?.elderlyOrDisabled ?? x.elderlyOrDisabledCount,
      accessibilityNeeded: h?.accessibilityNeeded ?? x.accessibilityNeeded,
      emergencyContact: h?.contact ?? x.emergencyContact,
      preferredLanguage: h?.preferredLanguage ?? x.preferredLanguage,
      latitude: h?.latitude ?? x.latitude, longitude: h?.longitude ?? x.longitude })); };
  useEffect(()=>{ load().catch(e=>setError(e.message)); },[]);
  const submit = async e => {e.preventDefault(); setError(''); setSuccess(''); 
    if(submitting.current) return;
    if(!form.crisisId || !form.description || Number(form.peopleAffected) <= 0 || Number(form.requestedQuantity) <= 0 || Number(form.adultsAffected) < 0 || Number(form.childrenAffected) < 0 || Number(form.elderlyOrDisabledCount) < 0 || (Number(form.adultsAffected) + Number(form.childrenAffected)) > Number(form.peopleAffected)) return setError('Invalid form data. Please check your input.');
    if(!window.confirm('Confirm request submission.')) return;
    submitting.current = true;
    setBusy(true);
    try { 
      const result = await post('/requests', {...form,peopleAffected:+form.peopleAffected,requestedQuantity:+form.requestedQuantity,latitude:+form.latitude,longitude:+form.longitude}); 
      setSuccess(`Request ${shortId(result.id)} submitted. The coordination team will review it.`); 
      if(evidenceFile) {
        const formData = new FormData();
        formData.append('file', evidenceFile);
        try {
          await postForm(`/requests/${result.id}/evidence`, formData);
        } catch (e) {
          setError('Request submitted, but evidence upload failed: ' + e.message);
        }
      }
      setForm(x=>({...initial,crisisId:x.crisisId})); 
      setEvidenceFile(null);
      await load(); } 
    catch(e){setError(e.message)} 
    finally {setBusy(false); submitting.current = false} };
  const geocode = async () => { try { const results = await get('/map/geocode?query='+encodeURIComponent(query)); if(results.length) {set('latitude',+results[0].lat);set('longitude',+results[0].lon);} else setError('No matching location found. Click the map to choose coordinates.');} catch(e) {setError(e.message)} };
  const [selectedRequest, setSelectedRequest] = useState(null), [requestHistory, setRequestHistory] = useState([]);
  const selectRequest = async id => {
    setSelectedRequest(id);
    setError('');
    try {
      const [detail, evidence] = await Promise.all([get(`/requests/${id}`), get(`/requests/${id}/evidence`)]);
      setRequestHistory(detail.history || []);
      setEvidenceItems(evidence);
    } catch (e) {
      setError(e.message);
      setRequestHistory([]);
      setEvidenceItems([]);
    }
  };
  const removeEvidence = async item => {
    if(!window.confirm(`Confirm removal of evidence file "${item.originalFileName}"?`)) return;
    setEvidenceBusy(true);
    try {
      await del(`/evidence/${item.id}`);
      setEvidenceItems(x=>x.filter(i=>i.id!==item.id));
    } catch (e) {
      setError(e.message);
    } finally {
      setEvidenceBusy(false);
    }
  };
  const downloadEvidence = async item => {
    try {
      await downloadFile(`/evidence/${item.id}/download`, item.originalFileName);
    } catch (e) {
      setError(e.message);
    }
  };
  return <><SectionHeading kicker="AFFECTED COMMUNITY PORTAL" title="Request assistance" subtitle="Report what your household needs and track the response"/><ErrorMessage error={error}/><Success message={success}/><div className="dash-grid"><Panel title="Submit a new request" subtitle="Provide details as accurately as possible"><form onSubmit={submit} className="form-grid"><Field label="Current crisis"><select required value={form.crisisId} onChange={e=>set('crisisId',e.target.value)}>{crises.filter(c=>c.status==='Active').map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></Field><Field label="Assistance type"><select value={form.category} onChange={e=>set('category',e.target.value)}>{['Food','Water','Medicine','Shelter','Transport','Accessibility','Other'].map(c=><option key={c}>{c}</option>)}</select></Field><Field label="How urgent is this?"><select value={form.urgency} onChange={e=>set('urgency',e.target.value)}>{['Low','Medium','High','Critical'].map(x=><option key={x}>{x}</option>)}</select></Field><Field label="People affected"><input min="1" type="number" value={form.peopleAffected} onChange={e=>set('peopleAffected',e.target.value)}/></Field><Field label="Adults affected"><input min="0" type="number" value={form.adultsAffected} onChange={e=>set('adultsAffected',e.target.value)}/></Field><Field label="Children affected"><input min="0" type="number" value={form.childrenAffected} onChange={e=>set('childrenAffected',e.target.value)}/></Field><Field label="Elderly/Disabled count"><input min="0" type="number" value={form.elderlyOrDisabledCount} onChange={e=>set('elderlyOrDisabledCount',e.target.value)}/></Field><Field label="Emergency contact"><input type="text" value={form.emergencyContact} onChange={e=>set('emergencyContact',e.target.value)}/></Field><Field label="Preferred language"><select value={form.preferredLanguage} onChange={e=>set('preferredLanguage',e.target.value)}><option value="en">English</option><option value="si">සිංහල</option><option value="ta">தமிழ்</option></select></Field><Field label="Supporting photo or document (optional)"><input accept="image/jpeg,image/png,application/pdf" type="file" onChange={e=>{const file=e.target.files[0]; if(file&&file.size<=5e6)setEvidenceFile(file); else {setError('File too large (max 5MB).'); e.target.value=null;}}}/></Field><Field label="Quantity needed"><input min="1" type="number" value={form.requestedQuantity} onChange={e=>set('requestedQuantity',e.target.value)}/></Field><Field label="Unit"><select value={form.unit} onChange={e=>set('unit',e.target.value)}><option value="parcels">Parcels</option><option value="cases">Cases</option><option value="kits">Kits</option><option value="people">People</option><option value="trips">Trips</option><option value="items">Items</option></select></Field><Field label="Describe your situation"><textarea required minLength="10" maxLength="2000" rows="4" value={form.description} onChange={e=>set('description',e.target.value)} placeholder="What happened? What assistance is required?"/></Field><label className="check-row"><input type="checkbox" checked={form.medicalEmergency} onChange={e=>set('medicalEmergency',e.target.checked)}/> Immediate medical concern</label><label className="check-row"><input type="checkbox" checked={form.accessibilityNeeded} onChange={e=>set('accessibilityNeeded',e.target.checked)}/> Accessibility support required</label><div className="form-submit"><Button type="submit" disabled={busy} ><Send size={16}/> {busy?'Submitting...':'Submit request'}</Button></div></form></Panel><Panel title="Pin your location" subtitle="Click the map or search for an area"><MapView height={265} onLocation={({latitude,longitude})=>setForm(f=>({...f,latitude,longitude}))} points={[{name:'Your selected location',type:'request',latitude:form.latitude,longitude:form.longitude}]}/><div className="search-line"><input placeholder="Search a place" value={query} onChange={e=>setQuery(e.target.value)}/><Button variant="secondary" onClick={geocode}><Search size={16}/></Button></div><div className="coord-pair"><Field label="Latitude"><input type="number" step="any" value={form.latitude} onChange={e=>set('latitude',e.target.value)}/></Field><Field label="Longitude"><input type="number" step="any" value={form.longitude} onChange={e=>set('longitude',e.target.value)}/></Field></div><div className="insight"><MapPin size={17}/> OpenStreetMap location data requires internet. Manual coordinates work without map search.</div><div className="shelter-chips">{shelters.slice(0,3).map(s=><div key={s.id}><LifeBuoy size={15}/>{s.name}<small>{s.capacity-s.occupancy} places</small></div>)}</div></Panel></div><Panel title="My requests" subtitle="All requests you are authorised to view"><SafeTable headers={['REQUEST','CATEGORY','URGENCY','STATUS','SUBMITTED']} empty="No requests submitted yet.">{mine.map(x=><tr key={x.id} onClick={()=>selectRequest(x.id)} className={selectedRequest===x.id?'selected-request':''}><td><strong>{shortId(x.id)}</strong></td><td>{x.category}</td><td><Pill>{x.urgency}</Pill></td><td><Pill>{x.status}</Pill></td><td>{formatDate(x.createdAt)}</td></tr>)}</SafeTable></Panel>{selectedRequest && <Panel title={`Case timeline ${shortId(selectedRequest)}`} subtitle="Updates recorded for your request">
  <div className="evidence-section">
    <h3>Supporting evidence</h3>
    {evidenceItems.length > 0 ? <ul className="evidence-list">{evidenceItems.map(item => <li key={item.id} className="evidence-item">
      <div className="evidence-info">
        <strong>{item.originalFileName}</strong> <small>{(item.fileSize / 1024).toFixed(1)} KB</small> <time dateTime={item.uploadedAt}>{formatDate(item.uploadedAt)}</time>
      </div>
      <div className="evidence-actions">
        <Button variant="link" disabled={evidenceBusy} onClick={() => downloadEvidence(item)}><Download size={16}/> Download</Button>
        <Button variant="link" disabled={evidenceBusy} onClick={() => removeEvidence(item)}><Trash2 size={16}/> Remove</Button>
      </div>
    </li>)}</ul> : <Empty text="No supporting files uploaded."/>}
  </div>
  {requestHistory.length ? <ol className="request-timeline">{[...requestHistory].reverse().map(item => <li key={item.id}>
    <strong>{item.action}</strong>{item.notes && <p>{item.notes}</p>}<time dateTime={item.at}>{formatDate(item.at)}</time>
  </li>)}</ol> : <Empty text="No case updates have been recorded yet."/>}
</Panel>}</>;
}
