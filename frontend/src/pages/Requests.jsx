import { useEffect, useState } from 'react';
import { BrainCircuit, Check, X, Clock3, RotateCcw, ChevronRight, LocateFixed } from 'lucide-react';
import { get, post, patch, shortId, formatDate } from '../api';
import { SectionHeading, Panel, Loading, ErrorMessage, Success, Empty, Pill, Button, Field } from '../components/UI';
export default function Requests() {
  const [items, setItems] = useState([]), [selected, setSelected] = useState(null), [detail, setDetail] = useState(null);
    const [overdueCases, setOverdueCases] = useState([]), [priorityFilter, setPriorityFilter] = useState('All');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [success, setSuccess] = useState('');
  const [decision, setDecision] = useState('Approved'), [priority, setPriority] = useState(75), [finalCategory, setFinalCategory] = useState(''), [reason, setReason] = useState('');
  const [filter, setFilter] = useState('All');
  const [managers, setManagers] = useState([]);
  const [assignmentForm, setAssignmentForm] = useState({ caseManagerId:'', dueAt:'' });
  const [staffNote, setStaffNote] = useState('');
  const [staffNotes, setStaffNotes] = useState([]);
  const [duplicateId, setDuplicateId] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const refresh = async () => {
    const [all, overdue] = await Promise.all([get('/requests'), get('/requests/overdue')]);
    setItems(all);
    setOverdueCases(overdue.map(x => x.request));
    if (selected) setDetail(await get(`/requests/${selected}`));
  };
  useEffect(() => { 
    refresh().catch(e => setError(e.message)); 
    get('/case-managers').then(setManagers).catch(e => setError(e.message));
  }, []);
  const select = async id => { 
    setSelected(id); 
    setError(''); 
    setSuccess(''); 
    try { 
      setDetail(await get(`/requests/${id}`)); 
      get(`/requests/${id}/notes`).then(setStaffNotes).catch(e => setError(e.message));
    } catch(e) { setError(e.message); } 
  };
  const action = async (fn, message) => { 
    setBusy(true); 
    setError(''); 
    setSuccess(''); 
    try { 
      await fn(); 
      await refresh(); 
      setSuccess(message); 
    } catch(e) { setError(e.message); } 
    finally { setBusy(false); } 
  };
  const assess = () => action(() => post(`/requests/${selected}/assess`, {}), 'Recommendation generated for human review.');
  const review = () => action(() => post(`/requests/${selected}/review`, { recommendationId: rec?.id, rowVersion: rec?.rowVersion, decision, finalPriority: decision === 'Modified' ? +priority : null, finalCategory: decision === 'Modified' ? (finalCategory || rec?.recommendedCategory) : null, reason }), 'Human decision recorded in the audit trail.');
  const status = x => action(() => patch(`/requests/${selected}/status`, { status:x, notes:'Updated from coordination dashboard' }), `Case moved to ${x}.`);
    const escalate = () => action(() => post(`/requests/${selected}/escalate`, { note:'Escalated after the assigned due date' }), 'Overdue case escalated.');
  const assign = () => action(() => post(`/requests/${selected}/assign`, { caseManagerId: assignmentForm.caseManagerId, responsibleOrganisationId: req.assignedOrganisationId || null, dueAt: new Date(assignmentForm.dueAt).toISOString() }), 'Case assignment updated.');
  const addNote = () => action(() => post(`/requests/${selected}/notes`, { note: staffNote }), 'Note added to case.');
  const mergeDuplicate = () => { 
    if (window.confirm('Confirm merge with duplicate case.')) {
      action(() => post(`/requests/${selected}/merge`, { duplicateRequestId: duplicateId, reason:'Confirmed duplicate by authorised case reviewer' }), 'Cases merged.');
    }
  };
  const req = detail?.request;
  const rec = detail?.recommendations?.find(r => r.reviewStatus === 'Pending' || r.reviewStatus === 'Deferred') ?? detail?.recommendations?.[0];
  const priorityMatched = items.filter(i => priorityFilter === 'All' || i.urgency === priorityFilter);
  const filtered = filter === 'All' ? priorityMatched : priorityMatched.filter(i=>i.status === filter);
  const overdueFiltered = overdueOnly ? overdueCases.filter(i =>
    (filter === 'All' || i.status === filter) && (priorityFilter === 'All' || i.urgency === priorityFilter)) : filtered;
  return <><SectionHeading kicker="CASE MANAGEMENT" title="Assistance requests" subtitle="Verify reports, review AI advice and make accountable decisions" action={<span className="soft-label">{items.length} registered cases</span>}/><ErrorMessage error={error}/><Success message={success}/><div className="cases-layout"><Panel title="Case queue" subtitle="Select a request to inspect"><div className="tab-scroll">{['All','Submitted','PendingReview','Verified','Assigned','Escalated'].map(x => <button key={x} className={`tab ${filter===x?'active':''}`} onClick={() => setFilter(x)}>{x === 'PendingReview' ? 'Review' : x}</button>)}
  <button className={`tab ${overdueOnly?'active':''}`} onClick={() => setOverdueOnly(!overdueOnly)}>{overdueOnly ? 'All cases' : 'Overdue only'}</button>
  <select aria-label="Filter by priority" value={priorityFilter} onChange={e=>setPriorityFilter(e.target.value)}>{['All','Critical','High','Medium','Low'].map(x=><option key={x}>{x}</option>)}</select>
</div><div className="case-list">{overdueFiltered.length ? overdueFiltered.map(i=><button key={i.id} onClick={()=>select(i.id)} className={`case-row ${selected===i.id?'chosen':''}`}><div className="case-icon"><LocateFixed size={18}/></div><div className="case-row-main"><strong>{shortId(i.id)}</strong><span>{i.category} Â· {i.peopleAffected} people</span><small>{formatDate(i.createdAt)}</small></div><div className="case-row-side"><Pill>{i.urgency}</Pill><span>{i.status}</span></div><ChevronRight size={17}/></button>) : <Empty text="No cases match this filter."/>}</div></Panel><div className="detail-column">{!req ? <Panel title="Case details"><Empty text="Choose a case from the queue to see its history and AI recommendations."/></Panel> : <><Panel title={`Case ${shortId(req.id)}`} subtitle={`${req.category} assistance Â· ${req.urgency} urgency`} action={<Pill>{req.status}</Pill>}><div className="detail-grid"><div><span className="info-label">Reported needs</span><strong>{req.description}</strong></div><div><span className="info-label">People affected</span><strong>{req.peopleAffected}</strong></div><div><span className="info-label">Requested quantity</span><strong>{req.requestedQuantity}</strong></div><div><span className="info-label">Coordinates</span><strong>{Number(req.latitude).toFixed(4)}, {Number(req.longitude).toFixed(4)}</strong></div></div><div className="tag-list">{req.medicalEmergency && <Pill tone="red">Medical emergency</Pill>}{req.accessibilityNeeded && <Pill tone="amber">Accessible assistance required</Pill>}</div></Panel><Panel title="AI decision support" subtitle="Suggestions are not final decisions" action={<BrainCircuit size={23} className="accent-icon"/>}>{rec ? <><div className="ai-recommendation"><div><div className="eyebrow">RECOMMENDED PRIORITY</div><div className="priority-number">{rec.priority}<span>/100</span></div></div><div><div className="eyebrow">MODEL CONFIDENCE</div><strong>{Math.round(rec.confidence*100)}%</strong><p className="muted sm">{rec.model}</p></div></div><div className="feedback">
  <strong>Recommended category:</strong> {rec.recommendedCategory}
  <p className="muted sm">AI suggestion only. The original category remains unchanged until an authorised human reviewer approves or modifies it.</p>
</div>
<p className="rationale">{rec.rationale}</p>{rec.possibleDuplicateId && <div className="feedback warning">Potential duplicate: {shortId(rec.possibleDuplicateId)}. Review; no records are deleted automatically.</div>}<div className="review-meta">Review state: <Pill>{rec.reviewStatus}</Pill></div>{(rec.reviewStatus === 'Pending' || rec.reviewStatus === 'Deferred') && <div className="review-form"><Field label="Human decision"><select value={decision} onChange={e=>setDecision(e.target.value)}><option>Approved</option><option>Modified</option><option>Rejected</option><option>Deferred</option></select></Field>{decision === 'Modified' && <><Field label="Final priority (1â€“100)"><input type="number" min="1" max="100" value={priority} onChange={e=>setPriority(e.target.value)}/></Field><Field label="Final category"><select value={finalCategory || rec.recommendedCategory} onChange={e=>setFinalCategory(e.target.value)}>{['Food','Water','Medicine','Shelter','Transport','Accessibility','Other'].map(c=><option key={c}>{c}</option>)}</select></Field></>}<Field label="Reason / remarks"><textarea rows="2" value={reason} onChange={e=>setReason(e.target.value)} placeholder="Record reasoning for the decision"/></Field><Button disabled={busy} onClick={review}><Check size={16}/> Save human review</Button></div>}</> : <div className="assessment-empty"><p>There is no recommendation for this request yet.</p><Button disabled={busy} onClick={assess}><BrainCircuit size={16}/> Generate AI assessment</Button></div>}</Panel><Panel title="Case actions" subtitle="Only authorised staff may change critical states"><div className="button-row">{(req.status==='Verified' || req.status==='Escalated') && <Button disabled={busy} variant="secondary" onClick={()=>status('Assigned')}>Mark assigned</Button>}{req.status==='Assigned' && <Button disabled={busy} variant="secondary" onClick={()=>status('Dispatched')}>Mark dispatched</Button>}{req.status==='Dispatched' && <Button disabled={busy} variant="secondary" onClick={()=>status('Fulfilled')}>Mark fulfilled</Button>}{['Verified','Assigned','Dispatched'].includes(req.status) && <Button disabled={busy} variant="outline" onClick={()=>status('Escalated')}>Escalate</Button>}{['Fulfilled','Verified','Escalated'].includes(req.status) && <Button disabled={busy} variant="outline" onClick={()=>status('Closed')}>Close case</Button>}{overdueCases.some(x=>x.id===req.id) && <Button disabled={busy} variant="secondary" onClick={escalate}>Escalate overdue case</Button>}</div>
  <div className="staff-actions">
    <div className="staff-note">
      <Field label="Staff note">
        <textarea rows="2" value={staffNote} onChange={e=>setStaffNote(e.target.value)} placeholder="Optional note for internal use"/>
      </Field>
      <Button disabled={busy} onClick={addNote}>Add note</Button>
    </div>
    <div className="manager-assignment">
      <Field label="Assign to manager">
        <select value={assignmentForm.caseManagerId} onChange={e=>setAssignmentForm({ ...assignmentForm, caseManagerId: e.target.value })}>
          <option value="">Select manager</option>
          {managers.map(m => <option key={m.id} value={m.id}>{m.displayName}</option>)}
        </select>
      </Field>
      <Field label="Due date/time">
        <input type="datetime-local" value={assignmentForm.dueAt} onChange={e=>setAssignmentForm({ ...assignmentForm, dueAt: e.target.value })}/>
      </Field>
      <Button disabled={busy} onClick={assign}>Assign/Reassign</Button>
    </div>
    <div className="duplicate-merge">
      <Field label="Merge confirmed duplicate">
        <input type="text" value={duplicateId} onChange={e=>setDuplicateId(e.target.value)} placeholder="Enter duplicate case ID"/>
      </Field>
      <Button disabled={busy} onClick={mergeDuplicate}>Merge cases</Button>
    </div>
  </div>
  <div className="timeline">{detail.history?.map(h=><div className="timeline-event" key={h.id}><div className="timeline-mark"/><div><strong>{h.action}</strong><p>{h.notes}</p><small>{formatDate(h.at)}</small></div></div>)}
    {staffNotes.length > 0 && <div className="staff-notes">
      <h4>Staff notes</h4>
      {staffNotes.map((n, idx) => <div key={idx} className="staff-note-item"><p>{n.note}</p><small>{formatDate(n.createdAt)}</small></div>)}
    </div>}
  </div></Panel></>}</div></div></>;
}
