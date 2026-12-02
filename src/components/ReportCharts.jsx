import React from 'react';

const palette=['var(--bank-blue)','#51b44b','#e5a740','#755bc2','#269798','#cf5864','#56759a','#9a6845'];
const monthLabel=new Intl.DateTimeFormat('en',{month:'short',year:'2-digit',timeZone:'UTC'});

function ReportDonut({title,values,colors=palette,caption,onSelect,selection}){
 const total=values.reduce((sum,[,count])=>sum+count,0);
 let end=0;
 const stops=values.map(([,count],index)=>{
  const start=end;
  end+=total?count/total*100:0;
  return `${colors[index%colors.length]} ${start}% ${end}%`;
 });
 const selectSlice=event=>{
  const box=event.currentTarget.getBoundingClientRect();
  const x=event.clientX-box.left-box.width/2,y=event.clientY-box.top-box.height/2;
  const radius=Math.hypot(x,y);
  if(radius<box.width*.34||radius>box.width*.5)return;
  const point=((Math.atan2(x,-y)*180/Math.PI+360)%360)/360*total;
  let running=0;
  const match=values.find(([,count])=>{running+=count;return point<running;});
  if(match)onSelect(match[2]);
 };
 return <section className="report-chart">
  <h3>{title}</h3>{caption&&<p>{caption}</p>}
  {total?<div className="report-donut-layout">
   <div className={`report-donut${onSelect?' report-donut-interactive':''}`} aria-hidden="true" onClick={onSelect?selectSlice:undefined} style={{background:`conic-gradient(${stops.join(',')})`}}><strong>{total}</strong></div>
   <ul>{values.map(([label,count,key],index)=>{
    const swatch=<i aria-hidden="true" style={{background:colors[index%colors.length]}}/>;
    const entry=<>{swatch}<span>{label}</span><strong>{count}</strong></>;
    return <li key={label}>{onSelect?<button type="button" className="report-sla-legend-button" disabled={!count} aria-pressed={selection===key} onClick={()=>onSelect(key)}>{entry}</button>:entry}</li>;
   })}</ul>
  </div>:<p className="report-chart-empty">No matching data.</p>}
 </section>;
}

function ReportBars({title,values}){
 const max=values[0]?.[1]||1;
 return <section className="report-chart">
  <h3>{title}</h3>
  {values.length?<ul className="report-ranking">{values.map(([label,count])=><li key={label}>
   <span>{label}</span><i aria-hidden="true"><b style={{width:`${count/max*100}%`}}/></i><strong>{count}</strong>
  </li>)}</ul>:<p className="report-chart-empty">No matching data.</p>}
 </section>;
}

function MonthlyTrend({months}){
 const buckets=new Map(months.map(({name,total})=>[name,total]));
 const sorted=[...buckets.keys()].sort();
 const points=[];
 if(sorted.length){
  const date=new Date(sorted.at(-1)+'-01T00:00:00Z');
  for(let index=0;index<12;index++){
   const key=date.toISOString().slice(0,7);
   if(key<sorted[0])break;
   points.unshift({key,label:monthLabel.format(date),count:buckets.get(key)||0});
   date.setUTCMonth(date.getUTCMonth()-1);
  }
 }
 const max=Math.max(1,...points.map(point=>point.count));
 return <section className="report-chart report-trend">
  <h3>Monthly request volume</h3><p>Up to 12 months from the latest matching month, in Dhaka time.</p>
  {points.length?<ol>{points.map(({key,label,count})=><li key={key}>
   <div><strong>{count}</strong><i aria-hidden="true" style={{height:`${count/max*100}%`}}/></div><span>{label}</span>
  </li>)}</ol>:<p className="report-chart-empty">No matching data.</p>}
 </section>;
}

export default function ReportCharts({metrics,onSlaSelect,selectedSla}){
 const {responseSla,resolutionSla}=metrics;
 const slaColors=['#51b44b','#cf5864','#e5a740', 'var(--bank-blue)'];
 return <div className="report-charts">
  <MonthlyTrend months={metrics.months}/>
  <ReportDonut title="Request status" values={metrics.statuses}/>
  <ReportDonut title="Response SLA" caption="Time to the first recorded staff response, using the target for each request type."
   values={[[ 'Responded within target',responseSla.met,'met'],['Responded after target',responseSla.missed,'missed'],['Awaiting response and overdue',responseSla.overdue,'overdue'],['Awaiting response within target',responseSla.waiting,'waiting']]}
   colors={slaColors} onSelect={outcome=>onSlaSelect('response',outcome)} selection={selectedSla?.kind==='response'?selectedSla.outcome:null}/>
  <ReportDonut title="Resolution SLA" caption="Time to Completed, using the target for each request type."
   values={[[ 'Resolved within target',resolutionSla.met,'met'],['Resolved after target',resolutionSla.missed,'missed'],['Unresolved and overdue',resolutionSla.overdue,'overdue'],['Unresolved within target',resolutionSla.waiting,'waiting']]}
   colors={slaColors} onSelect={outcome=>onSlaSelect('resolution',outcome)} selection={selectedSla?.kind==='resolution'?selectedSla.outcome:null}/>
  <ReportBars title="Request types" values={metrics.types}/>
  <ReportBars title="Requests by branch" values={metrics.branches}/>
  <ReportBars title="Requests by department" values={metrics.departments}/>
 </div>;
}
