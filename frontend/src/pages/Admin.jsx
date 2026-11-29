import { useEffect, useState } from 'react';
import { Shield, Plus, Download } from 'lucide-react';
import { get, post, patch, formatDate, shortId } from '../api';
import { downloadCsv } from '../utils/downloadCsv';
import { SectionHeading, Panel, Field, Button, ErrorMessage, Success, Pill, SafeTable } from '../components/UI';

const roles=['Citizen','Volunteer','Donor','EmergencyCoordinator','CaseManager','LogisticsManager','ShelterAdministrator','VolunteerCoordinator','FundingOfficer','PartnerOfficer','SystemAdministrator'];

export default function Admin({ user }) {
  const isAdmin = user.role==='SystemAdministrator';
  const canAudit = ['SystemAdministrator','EmergencyCoordinator'].includes(user.role);
  const [users,setUsers]=useState([]),[audits,setAudits]=useState([]),[crises,setCrises]=useState([]),[error,setError]=useState(''),[success,setSuccess]=useState('');
  const [form,setForm]=useState({name:'',type:'Flood',country:'Sri Lanka',area:''});

  const reload=async()=>{
    const tasks=[get('/crises')];
    if(isAdmin)tasks.push(get('/users'));
    if(canAudit)tasks.push(get('/audit'));
    const data=await Promise.all(tasks);
    setCrises(data[0]);
    if(isAdmin)setUsers(data[1]);
    if(canAudit)setAudits(data[isAdmin?2:1]);
  };

  useEffect(()=>{reload().catch(e=>setError(e.message))},[]);

  const act=async(f,msg)=>{
    try{await f();setError('');setSuccess(msg);await reload();}
    catch(e){setError(e.message)}
  };

  const exportAudit=()=>{
    const rows=[
      ['Time','Entity','EntityId','Action','ActorId','Details'],
      ...audits.map(a=>[formatDate(a.at),a.entityType,a.entityId,a.eventType,a.actorId||'',a.detailJson||''])
    ];
    downloadCsv('crisisaid-audit-log.csv',rows);
  };

  return <>
    <SectionHeading kicker="GOVERNANCE / SETTINGS" title="Administration & audit" subtitle="Manage access, operations and accountable system activity"/>
    <ErrorMessage error={error}/><Success message={success}/>
    <div className="dash-grid">
      <Panel title="Active crisis operations" subtitle="Created by authorised emergency coordinators">
        {crises.map(c=><div className="crisis-line" key={c.id}><div className="crisis-badge"><Shield size={18}/></div><div><strong>{c.name}</strong><p>{c.type} · {c.area}, {c.country}</p></div><Pill>{c.status}</Pill></div>)}
      </Panel>
      {canAudit&&<Panel title="Launch an operation" subtitle="Create a new crisis response area">
        <div className="form-grid">
          <Field label="Crisis name"><input value={form.name} onChange={e=>setForm(s=>({...s,name:e.target.value}))}/></Field>
          <Field label="Event type"><select value={form.type} onChange={e=>setForm(s=>({...s,type:e.target.value}))}>{['Flood','Storm','Earthquake','Landslide','Disease Outbreak','Displacement','Other'].map(x=><option key={x}>{x}</option>)}</select></Field>
          <Field label="Country"><input value={form.country} onChange={e=>setForm(s=>({...s,country:e.target.value}))}/></Field>
          <Field label="Operational area"><input value={form.area} onChange={e=>setForm(s=>({...s,area:e.target.value}))}/></Field>
          <Button onClick={()=>act(()=>post('/crises',form),'New crisis operation created.')}><Plus size={16}/> Create crisis</Button>
        </div>
      </Panel>}
    </div>
    {isAdmin&&<Panel title="User access control" subtitle="Role assignment is restricted to system administrators">
      <SafeTable headers={['USER','EMAIL','ROLE','ACCOUNT','CHANGE ROLE']}>
        {users.map(u=><tr key={u.id}><td><strong>{u.displayName}</strong></td><td>{u.email}</td><td><Pill>{u.role}</Pill></td><td>{u.isActive?'Active':'Disabled'}</td><td><select aria-label={`Role for ${u.displayName}`} value={u.role} disabled={u.id===user.id} onChange={e=>act(()=>patch(`/users/${u.id}/role`,{role:e.target.value}),`Access updated for ${u.displayName}.`)}>{roles.map(r=><option key={r}>{r}</option>)}</select></td></tr>)}
      </SafeTable>
    </Panel>}
    {canAudit&&<Panel title="Immutable-intent audit events" subtitle="Timestamped decisions, recommendation reviews and user actions" action={audits.length>0&&<Button variant="secondary" onClick={exportAudit}><Download size={15}/> Export CSV</Button>}>
      <SafeTable headers={['TIME (LOCAL)','ENTITY','ACTION','ACTOR','DETAILS']} empty="No audit events recorded yet.">
        {audits.slice(0,80).map(a=><tr key={a.id}><td className="nowrap">{formatDate(a.at)}</td><td><strong>{a.entityType}</strong><small>{shortId(a.entityId)}</small></td><td><Pill>{a.eventType}</Pill></td><td>{shortId(a.actorId)}</td><td className="truncate-cell" title={a.detailJson}>{a.detailJson}</td></tr>)}
      </SafeTable>
    </Panel>}
  </>;
}