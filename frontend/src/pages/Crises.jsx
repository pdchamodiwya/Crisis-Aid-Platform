import { useEffect, useState } from 'react';
import { AlertTriangle, Globe2, MapPinned, RadioTower } from 'lucide-react';
import { can, formatDate, get, patch, post, put } from '../api';
import { Button, Empty, ErrorMessage, Field, Panel, Pill, SectionHeading, Success } from '../components/UI';

const emptyCrisis = { name: '', type: 'Flood', country: 'Sri Lanka', area: '', severity: 'Moderate', description: '', startedAt: '', endsAt: '', responsibleOrganisation: '' };
const emptyArea = { name: '', latitude: '6.9271', longitude: '79.8612', radiusKm: 25 };

export default function Crises({ user }) {
  const [items, setItems] = useState([]);
  const [areas, setAreas] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [form, setForm] = useState(emptyCrisis);
  const [areaForm, setAreaForm] = useState(emptyArea);
  const [editingAreaId, setEditingAreaId] = useState('');
  const [editingAreaForm, setEditingAreaForm] = useState(emptyArea);
  const [editingId, setEditingId] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const allowed = can(user, 'EmergencyCoordinator', 'SystemAdministrator');
  const set = (key, value) => setForm(current => ({ ...current, [key]: value }));

  const load = async () => setItems(await get('/crises'));
  useEffect(() => { load().catch(e => setError(e.message)); }, []);

  const selectCrisis = async crisis => {
    setSelectedId(crisis.id);
    setError('');
    try { setAreas(await get(`/crises/${crisis.id}/areas`)); }
    catch (e) { setError(e.message); }
  };

  const edit = crisis => {
    setEditingId(crisis.id);
    setSelectedId(crisis.id);
    setForm({
      name: crisis.name, type: crisis.type, country: crisis.country, area: crisis.area,
      severity: crisis.severity || 'Moderate', description: crisis.description || '',
      startedAt: crisis.startedAt ? new Date(crisis.startedAt).toISOString().slice(0, 16) : '',
      endsAt: crisis.endsAt ? new Date(crisis.endsAt).toISOString().slice(0, 16) : '',
      responsibleOrganisation: crisis.responsibleOrganisation || ''
    });
    selectCrisis(crisis);
  };

  const save = async event => {
    event.preventDefault();
    setBusy(true); setError(''); setOk('');
    const payload = { ...form, startedAt: form.startedAt ? new Date(form.startedAt).toISOString() : new Date().toISOString(), endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null };
    try {
      if (editingId) { await put(`/crises/${editingId}`, payload); setOk('Crisis event updated.'); }
      else { await post('/crises', payload); setOk('Crisis event created.'); }
      setEditingId(''); setForm(emptyCrisis); await load();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const changeStatus = async (crisis, status) => {
    setBusy(true); setError(''); setOk('');
    try { await patch(`/crises/${crisis.id}/status`, { status, notes: 'Updated from crisis operations' }); setOk(`Crisis status changed to ${status}.`); await load(); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const addArea = async event => {
    event.preventDefault();
    if (!selectedId) return;
    setBusy(true); setError(''); setOk('');
    try {
      await post(`/crises/${selectedId}/areas`, { ...areaForm, latitude: Number(areaForm.latitude), longitude: Number(areaForm.longitude), radiusKm: Number(areaForm.radiusKm) });
      setAreaForm(emptyArea); setOk('Operational area added.'); await selectCrisis(items.find(x => x.id === selectedId));
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const editArea = area => {
    setEditingAreaId(area.id);
    setEditingAreaForm({ name: area.name, latitude: String(area.latitude), longitude: String(area.longitude), radiusKm: area.radiusKm });
  };

  const updateArea = async event => {
    event.preventDefault();
    if (!selectedId || !editingAreaId) return;
    setBusy(true); setError(''); setOk('');
    try {
      await put(`/crises/${selectedId}/areas/${editingAreaId}`, {
        ...editingAreaForm,
        latitude: Number(editingAreaForm.latitude),
        longitude: Number(editingAreaForm.longitude),
        radiusKm: Number(editingAreaForm.radiusKm)
      });
      setEditingAreaId(''); setEditingAreaForm(emptyArea); setOk('Operational area updated.');
      await selectCrisis(items.find(x => x.id === selectedId));
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const counts = { active: items.filter(x => x.status === 'Active').length, countries: new Set(items.map(x => x.country)).size };
  return <>
    <SectionHeading kicker="CRISIS RESPONSE / OPERATIONS" title="Crisis operations" subtitle="Coordinate incident lifecycle and operational service areas" action={<span className="soft-label">{items.length} recorded events</span>} />
    <ErrorMessage error={error} /><Success message={ok} />
    <div className="stats-grid compact">
      <div className="stat-card"><div className="stat-icon teal"><Globe2 size={20} /></div><div className="stat-label">Crisis events</div><div className="stat-value">{items.length}</div><div className="stat-detail">Across operational areas</div></div>
      <div className="stat-card"><div className="stat-icon orange"><AlertTriangle size={20} /></div><div className="stat-label">Active operations</div><div className="stat-value">{counts.active}</div><div className="stat-detail">Open for assistance requests</div></div>
      <div className="stat-card"><div className="stat-icon navy"><RadioTower size={20} /></div><div className="stat-label">Countries</div><div className="stat-value">{counts.countries}</div><div className="stat-detail">Covered by the platform</div></div>
    </div>
    <div className="dash-grid">
      <Panel title="Operational events" subtitle="Crisis history is retained; resolved events are not deleted">
        {items.length ? items.map(crisis => <article className="ops-record" key={crisis.id}>
          <button className="ops-data" onClick={() => selectCrisis(crisis)}><strong>{crisis.name}</strong><span>{crisis.type} · {crisis.area}, {crisis.country}</span>
            <small>{crisis.severity || 'Moderate'} · Started {formatDate(crisis.startedAt)}{crisis.endsAt ? ` · Ends ${formatDate(crisis.endsAt)}` : ''}</small></button>
          <Pill>{crisis.status || 'Active'}</Pill>
          {allowed && <div className="button-row">
            <Button disabled={busy} variant="secondary" onClick={() => edit(crisis)}>Edit</Button>
            {['Active', 'Monitoring', 'Resolved', 'Archived'].filter(status => status !== crisis.status).map(status => <Button key={status} disabled={busy} variant="secondary" onClick={() => changeStatus(crisis, status)}>{status}</Button>)}
          </div>}
        </article>) : <Empty text="No crisis events recorded yet." />}
      </Panel>
      <Panel title={allowed ? (editingId ? 'Edit crisis event' : 'Launch a response operation') : 'Operational guidance'} subtitle={allowed ? 'Coordinator-approved crisis registration' : 'Current operations are visible to authorised roles'}>
        {allowed && <form className="form-grid" onSubmit={save}>
          <Field label="Event name"><input required maxLength={160} value={form.name} onChange={e => set('name', e.target.value)} /></Field>
          <Field label="Type"><select value={form.type} onChange={e => set('type', e.target.value)}>{['Flood', 'Storm', 'Fire', 'Earthquake', 'Landslide', 'Other'].map(x => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Severity"><select value={form.severity} onChange={e => set('severity', e.target.value)}>{['Low', 'Moderate', 'High', 'Critical'].map(x => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Country"><input required value={form.country} onChange={e => set('country', e.target.value)} /></Field>
          <Field label="Main affected area"><input required value={form.area} onChange={e => set('area', e.target.value)} /></Field>
          <Field label="Responsible organisation"><input maxLength={160} value={form.responsibleOrganisation} onChange={e => set('responsibleOrganisation', e.target.value)} /></Field>
          <Field label="Start date"><input type="datetime-local" value={form.startedAt} onChange={e => set('startedAt', e.target.value)} /></Field>
          <Field label="End date"><input type="datetime-local" value={form.endsAt} onChange={e => set('endsAt', e.target.value)} /></Field>
          <Field label="Description"><textarea rows="3" maxLength={2000} value={form.description} onChange={e => set('description', e.target.value)} /></Field>
          <div className="button-row"><Button type="submit" disabled={busy}>{busy ? 'Saving...' : editingId ? 'Save changes' : 'Create crisis'}</Button>
            {editingId && <Button variant="secondary" disabled={busy} onClick={() => { setEditingId(''); setForm(emptyCrisis); }}>Cancel</Button>}
          </div>
        </form>}
      </Panel>
    </div>
    {selectedId && <Panel title="Operational areas" subtitle="Service areas associated with the selected crisis">
      {areas.length ? areas.map(area => <div className="ops-record" key={area.id}>
        <MapPinned size={18} /><strong>{area.name}</strong><span>{area.latitude}, {area.longitude} · {area.radiusKm} km</span>
        {allowed && <Button variant="secondary" disabled={busy} onClick={() => editArea(area)}>Edit area</Button>}
      </div>) : <Empty text="No operational areas recorded." />}
      {allowed && editingAreaId && <form className="form-grid" onSubmit={updateArea}>
        <Field label="Edit area name"><input required value={editingAreaForm.name} onChange={e => setEditingAreaForm({ ...editingAreaForm, name: e.target.value })} /></Field>
        <Field label="Edit latitude"><input type="number" step="any" required value={editingAreaForm.latitude} onChange={e => setEditingAreaForm({ ...editingAreaForm, latitude: e.target.value })} /></Field>
        <Field label="Edit longitude"><input type="number" step="any" required value={editingAreaForm.longitude} onChange={e => setEditingAreaForm({ ...editingAreaForm, longitude: e.target.value })} /></Field>
        <Field label="Edit radius in km"><input type="number" min="1" max="500" required value={editingAreaForm.radiusKm} onChange={e => setEditingAreaForm({ ...editingAreaForm, radiusKm: e.target.value })} /></Field>
        <div className="button-row"><Button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save area changes'}</Button>
          <Button variant="secondary" disabled={busy} onClick={() => setEditingAreaId('')}>Cancel</Button></div>
      </form>}
      {allowed && <form className="form-grid" onSubmit={addArea}>
        <Field label="Area name"><input required value={areaForm.name} onChange={e => setAreaForm({ ...areaForm, name: e.target.value })} /></Field>
        <Field label="Latitude"><input type="number" step="any" required value={areaForm.latitude} onChange={e => setAreaForm({ ...areaForm, latitude: e.target.value })} /></Field>
        <Field label="Longitude"><input type="number" step="any" required value={areaForm.longitude} onChange={e => setAreaForm({ ...areaForm, longitude: e.target.value })} /></Field>
        <Field label="Radius in km"><input type="number" min="1" max="500" required value={areaForm.radiusKm} onChange={e => setAreaForm({ ...areaForm, radiusKm: e.target.value })} /></Field>
        <Button type="submit" disabled={busy}>Add service area</Button>
      </form>}
    </Panel>}
  </>;
}
