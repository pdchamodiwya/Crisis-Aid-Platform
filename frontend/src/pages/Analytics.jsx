import {useEffect,useState} from 'react';
import {Activity,BarChart3,Boxes,ShieldCheck,ClipboardList,Home,Clock3} from 'lucide-react';
import {get} from '../api';
import {SectionHeading,Panel,Stat,Loading,ErrorMessage,Progress,Empty} from '../components/UI';
export default function Analytics(){const [data,setData]=useState(null),[err,setErr]=useState('');useEffect(()=>{get('/dashboard').then(setData).catch(e=>setErr(e.message))},[]);
return <><SectionHeading kicker="OPERATIONS / REPORTING" title="Impact & analytics" subtitle="Live metrics calculated from the CrisisAid database"/><ErrorMessage error={err}/>{data?<>
<div className="stats-grid"><Stat icon={ClipboardList} label="Total cases" value={data.totalRequests} detail="All received requests"/>
<Stat icon={Activity} label="Unresolved" value={data.unresolved} detail={`${data.pendingReview} pending review`} tone="orange"/>
<Stat icon={Boxes} label="Available stock" value={data.resourceUnitsAvailable} detail="Units across resource types" tone="teal"/>
<Stat icon={ShieldCheck} label="AI override rate" value={`${data.aiOverrideFrequency}%`} detail="Modified after human review"/></div>
<div className="dash-grid"><Panel title="Aid needs by category" subtitle="Distribution across recorded requests">{data.byCategory?.length?data.byCategory.map(x=>
    <div className="analytics-bar" key={x.category}><div className="category-line"><strong>{x.category}</strong>
    <span>{x.count} requests</span></div><Progress value={x.count} max={Math.max(1,data.totalRequests)}/></div>):<Empty text="No categorised requests yet."/>}</Panel><Panel title="Response performance" subtitle="Overview of current outcomes">
        <div className="metric-line"><span><Clock3 size={18}/> Cases completed / closed</span><strong>{data.fulfilled}</strong></div>
        <div className="metric-line"><span><Clock3 size={18}/> Average response time</span><strong>{data.averageResponseTimeHours ?? 0} hrs</strong></div>
        <div className="metric-line"><span><Home size={18}/> Shelter occupancy</span><strong>{data.shelterOccupancyPercent}%</strong></div>
        <Progress value={data.shelterOccupancyPercent}/>
        <div className="metric-line"><span><BarChart3 size={18}/> High urgency open cases</span><strong>{data.urgent}</strong></div>
        <div className="metric-line"><span><ShieldCheck size={18}/> Recommendations overridden</span><strong>{data.aiOverrideFrequency}%</strong></div></Panel></div>
        <div className="capability-notice">These values come directly from the running API. See Decision Intelligence for the 14-day demand baseline forecast.</div>
        </>:<Loading/>}</>}