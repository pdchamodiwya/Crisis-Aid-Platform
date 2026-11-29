import {useEffect,useState} from 'react';
import {BrainCircuit,TrendingUp,GitMerge,UsersRound,Search,ShieldAlert} from 'lucide-react';
import {get,post,shortId} from '../api';
import {SectionHeading,Panel,Field,ErrorMessage,Success,Empty,Pill,Button} from '../components/UI';

export default function DecisionLab(){
 const [anomalies,setAnomalies]=useState([]);
 const [shortages,setShortages]=useState([]);
 const [forecast,setForecast]=useState([]);
 const [duplicates,setDuplicates]=useState([]);
 const [matches,setMatches]=useState([]);
 const [skill,setSkill]=useState('First aid');
 const [error,setError]=useState('');
 const [scanMessage,setScanMessage]=useState('');
 const [scanning,setScanning]=useState(false);

 const loadInsights=()=>Promise.all([
  get('/insights/forecast'),
  get('/insights/duplicates'),
  get('/insights/anomalies').catch(()=>[]),
  get('/insights/shortages').catch(()=>[])
 ]).then(([a,b,c,d])=>{
  setForecast(a);setDuplicates(b);setAnomalies(c);setShortages(d);
 });

 useEffect(()=>{loadInsights().catch(e=>setError(e.message))},[]);

 const lookup=async e=>{
  e.preventDefault();setError('');
  try{setMatches(await get('/insights/volunteer-matches?skill='+encodeURIComponent(skill)))}
  catch(e){setError(e.message)}
 };

 const runAnomalyScan=async()=>{
  setScanning(true);setError('');setScanMessage('');
  try{
   const res=await post('/insights/anomalies/scan',{});
   setScanMessage(`Scanned ${res.scannedRequests} requests · Created ${res.investigationsCreated} new investigation(s). ${res.message}`);
   await loadInsights();
  }catch(e){setError(e.message);}
  finally{setScanning(false);}
 };

 return <>
  <SectionHeading kicker="AI / HUMAN OVERSIGHT" title="Decision intelligence" subtitle="Explainable operational estimates and reviewable candidates — not autonomous decisions"/>
  <ErrorMessage error={error}/>
  <Success message={scanMessage}/>
  <div className="dash-grid">
   <Panel title="Resource demand outlook" subtitle="14-day historical baseline with a 7-day estimate">
    <div className="insight-intro"><TrendingUp size={21}/>Estimates support planning; they are not trained-model predictions.</div>
    {forecast.length ? forecast.map((x, i) => (
     <div className="forecast-line" key={x.crisisId + '-' + x.area + '-' + x.category + '-' + x.unit + '-' + i}>
      <div><strong>{x.category} - {x.area}</strong><small>{x.requestCount} requests · {x.historicalUnits} {x.unit} requested in previous 14 days</small></div>
      <div className="forecast-value"><b>{x.predictedNext7Days}</b><span>next 7 days</span></div>
      <div className="forecast-stock">
       <span>{x.availableStock} {x.unit} in stock</span>
       <span>{x.shortage} {x.unit} indicative shortage</span>
       <small>{x.hasSufficientData ? 'Historical data threshold met.' : 'Insufficient historical data.'}</small>
       <small>{x.limitation}</small>
       <small>Method: {x.method}</small>
      </div>
     </div>
    )) : <Empty text="No recent demand records are available for a forecast."/>}
   </Panel>

   <Panel title="Potential duplicates" subtitle="Flagged for human review; no request is auto-deleted">
    <div className="insight-intro"><GitMerge size={21}/> Similarity flags are suggestions only.</div>
    {duplicates.length ? duplicates.map((x,i)=>(
     <div className="ops-record" key={i}>
      <div className="ops-icon"><GitMerge size={18}/></div>
      <div className="ops-data"><strong>{shortId(x.requestId)} may match {shortId(x.possibleDuplicateId)}</strong><span>{x.rationale}</span></div>
      <Pill>{x.reviewStatus}</Pill>
     </div>
    )) : <Empty text="No potential duplicates flagged."/>}
   </Panel>

   <Panel title="Shortage pressure" subtitle="Verified unassigned demand compared with available stock">
    {shortages.length ? shortages.map(x=>(
     <div className="forecast-line" key={x.category}>
      <div><strong>{x.category}</strong><small>{x.verifiedUnassignedRequests} approved cases · {x.requiredUnits} units needed</small></div>
      <div className="forecast-value"><b>{x.shortageUnits}</b><span>shortfall</span></div>
      <div className="forecast-stock">{x.availableUnits} available</div>
     </div>
    )) : <Empty text="No verified unassigned requests creating stock pressure."/>}
    <div className="capability-notice">A planning comparison only; dispatch must still be approved in Resource Management.</div>
   </Panel>

   <Panel title="Suspicious-request review queue" subtitle="Heuristic indicators, never automatic fraud findings" action={<Button variant="secondary" disabled={scanning} onClick={runAnomalyScan}><ShieldAlert size={15}/> {scanning ? 'Scanning...' : 'Run anomaly scan'}</Button>}>
    {anomalies.length ? anomalies.map(x=>(
     <div className="ops-record" key={x.requestId}>
      <div className="ops-icon"><Search size={18}/></div>
      <div className="ops-data"><strong>{shortId(x.requestId)} · {x.category}</strong><span>{x.reason}</span></div>
      <Pill>{x.status}</Pill>
     </div>
    )) : <Empty text="No requests meet the simple screening thresholds."/>}
   </Panel>

   <Panel title="Volunteer skill match" subtitle="Verified and available volunteers">
    <form className="inline-search" onSubmit={lookup}>
     <Field label="Required skill"><input value={skill} required onChange={e=>setSkill(e.target.value)} placeholder="First aid"/></Field>
     <button type="submit" className="btn primary"><Search size={16}/> Find matches</button>
    </form>
    {matches.length ? matches.map(x=>(
     <div className="ops-record" key={x.id}>
      <div className="ops-icon"><UsersRound size={18}/></div>
      <div className="ops-data"><strong>{x.area||'No area supplied'}</strong><span>{x.skills}</span><small>{x.rationale}</small></div>
     </div>
    )) : <Empty text="Search for a skill to see verified available volunteers."/>}
   </Panel>

   <Panel title="Decision governance" subtitle="Human approval is mandatory for critical actions">
    <div className="readiness-note"><BrainCircuit size={28}/><p>AI scores and candidate lists are decision-support information only. Human operators must verify emergencies, approve assistance, and allocate scarce resources through the existing audited workflows.</p></div>
    <div className="capability-notice">Forecast = transparent baseline. External AI classification depends on configured provider credentials. Automated fraud detection and route optimisation are not implemented.</div>
   </Panel>
  </div>
 </>;
}