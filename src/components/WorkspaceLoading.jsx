import React,{useEffect,useState} from 'react';
import bankLogo from '../images-removebg-preview.png';
import uidmsLogo from '../uidms-logo.png';
import RequestTypeCards from './RequestTypeCards.jsx';
import {isExtendedOutage} from './workspaceReconnect.js';
import './WorkspaceLoading.css';

const guideTips=[
 'Use My requests to check a ticket’s status and respond to approval queries.',
 'Open My access to review your recorded systems and assigned roles.',
 'For a password reset or locked account, choose Unlock / Reset under Create a request.',
 'Keep your official email and e-signature current in Edit profile.',
 'Include a clear business justification when the request form asks for one.',
];

const attemptTime=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Dhaka',hour:'numeric',minute:'2-digit'});
const supportEmail=import.meta.env.VITE_UIDMS_IT_SUPPORT_EMAIL?.trim();
const supportExtension=import.meta.env.VITE_UIDMS_IT_SUPPORT_EXTENSION?.trim();

export function SessionLoading({dark,loading,connection,onRetry,overlay=false}){
 const [tip,setTip]=useState(0);
 const [now,setNow]=useState(()=>Date.now());
 useEffect(()=>{
  if(!loading)return;
  const timer=setInterval(()=>setTip(current=>(current+1)%guideTips.length),4200);
  return ()=>clearInterval(timer);
 },[loading]);
 useEffect(()=>{
  if(!connection?.firstFailure)return;
  setNow(Date.now());
  const timer=setInterval(()=>setNow(Date.now()),1000);
  return()=>clearInterval(timer);
 },[connection?.firstFailure,connection?.nextAttempt]);
 const connected=connection?.phase==='connected';
 const retrying=connection?.phase==='retrying';
 const extended=connection&&isExtendedOutage(connection,now);
 const automaticallyRetrying=Boolean(connection?.nextAttempt||retrying);
 const seconds=connection?.nextAttempt?Math.max(0,Math.ceil((connection.nextAttempt-now)/1000)):null;
 const Container=overlay?'div':'main';
 return <Container className={`uidms-session-loader${dark?' is-dark':''}${overlay?' is-overlay':''}`}>
  <section className="uidms-session-card" aria-labelledby="session-loading-title">
   <div className="uidms-session-brand"><img src={uidmsLogo} alt="UIDMS"/><span aria-hidden="true"/><img src={bankLogo} alt="Commercial Bank of Ceylon"/></div>
   <h1 id="session-loading-title">{loading||connected?'Opening your workspace':extended?'Still unable to connect':"We're having trouble loading your workspace"}</h1>
   {loading?<><p role="status">Restoring your session and loading your profile</p><div className="uidms-loading-track" aria-hidden="true"><span/></div>
    <div className="uidms-guide-tip"><strong>User guide tip</strong><p key={tip}>{guideTips[tip]}</p></div></>:
    connected?<p className="uidms-reconnect-success" role="status"><span aria-hidden="true">&#10003; </span>Connected. Loading your workspace...</p>:
    <><p>{automaticallyRetrying
     ?extended?"UIDMS is still unavailable. You can keep this page open, and we'll reconnect automatically.":"UIDMS is temporarily unavailable. We'll reconnect automatically."
     :connection?.error||'Try connecting again.'}</p>
     {extended&&<p>If you need urgent help, contact IT Support{supportEmail&&<> at <a href={`mailto:${supportEmail}`}>{supportEmail}</a></>}{supportExtension&&<> {supportEmail?'or at':'at'} extension {supportExtension}</>}.</p>}
     <div className="uidms-reconnect-status">
      {retrying?<p role="status"><span className="uidms-reconnect-spinner" aria-hidden="true"/>Reconnecting...</p>:
       seconds!==null&&<p><span aria-hidden="true">&#8635; </span>Reconnecting automatically. Next attempt in <strong>{seconds}s</strong></p>}
      <small>Last attempt: {attemptTime.format(connection.lastAttempt)}{extended&&<> &middot; Attempt {connection.attempt}</>}</small>
     </div>
     <button type="button" className="button button-primary" disabled={retrying} onClick={onRetry}>Try now</button>
    </>}
  </section>
 </Container>;
}

function blocks(count,className){
 return Array.from({length:count},(_,index)=><div className={`uidms-placeholder ${className}`} key={index}/>);
}

export function LoadingRows({count=5,label='Loading results'}){
 return <div className="uidms-loading-rows" role="status" aria-label={label} aria-busy="true">
  <div aria-hidden="true">{blocks(count,'uidms-placeholder-row')}</div>
 </div>;
}

export function OverviewLoading({operations,metricRows,profile,role,personalQueryMode}){
 const metrics=count=>Array.from({length:count},(_,index)=><article className="metric-card" key={index}>
  <div className="metric-top"><span className="uidms-placeholder uidms-metric-label"/><i className="metric-icon uidms-placeholder"/></div>
  <div className="metric-value uidms-placeholder uidms-metric-number"/>
  <small className="uidms-placeholder uidms-metric-note"/>
 </article>);
 return <>
  <span className="uidms-loading-status" role="status">Loading dashboard</span>
  <div className="uidms-overview-loader" aria-hidden="true">
   <div className="welcome-banner"><div className="uidms-loading-greeting">
    <div className="uidms-placeholder"/><div className="uidms-placeholder"/><div className="uidms-placeholder"/>
   </div>{['IT','CITO'].includes(role)&&<div className="uidms-placeholder uidms-loading-finder"/>}</div>
   {operations?<div className="metrics-grid operations-metrics">{metricRows.map((count,index)=>
    <div className="metrics-grid operations-metric-row" style={{'--metric-columns':count}} key={index}>{metrics(count)}</div>
   )}</div>:<div className="metrics-grid">{metrics(4)}</div>}
   {!operations&&<section className="panel overview-request-panel">
    <div className="section-title"><div className="uidms-placeholder uidms-placeholder-title"/></div>
    <RequestTypeCards profile={profile} role={role} department={profile.department} compact loading/>
   </section>}
   <div className={`main-grid${personalQueryMode?' personal-query-grid':''}`}>
    <section className="panel request-panel overview-paginated-queue">
     <div className="section-title"><div className="uidms-placeholder uidms-placeholder-title"/></div>
     <div className="table-toolbar"><div className="tabs">{blocks(4,'uidms-loading-tab')}</div><div className="table-search uidms-placeholder"/></div>
     <div className="queue-scroll-region uidms-loading-queue">{blocks(5,'uidms-placeholder-row')}</div>
     <footer className="queue-pagination">{blocks(3,'uidms-loading-tab')}</footer>
    </section>
    {!personalQueryMode&&<aside className="right-rail"><section className="query-inbox">
     <header className="query-inbox-heading"><span className="query-inbox-symbol uidms-placeholder"/><div className="uidms-placeholder uidms-placeholder-title"/></header>
     <div className="query-inbox-tabs">{blocks(3,'uidms-loading-tab')}</div>
     <div className="query-inbox-empty">{blocks(2,'uidms-placeholder-title')}</div>
    </section></aside>}
   </div>
  </div>
 </>;
}

export function PageLoading({page}){
 const cards=page==='Create a request';
 const split=['Approvals','Approver assignments','Acting appointments','Workflow studio','System Email Templates'].includes(page);
 const record=page==='My access'||page==='Ticket details';
 return <section className="uidms-page-loader" role="status" aria-label={`Loading ${page}`} aria-busy="true">
  <div className="uidms-skeleton-layout" aria-hidden="true">
   {blocks(1,'uidms-placeholder-heading')}
   {cards&&<div className="uidms-placeholder-grid" style={{'--loading-columns':3}}>{blocks(9,'uidms-placeholder-card')}</div>}
   {['Audit trail','Reports','User directory'].includes(page)&&<div className="uidms-placeholder-grid" style={{'--loading-columns':3}}>{blocks(3,'uidms-placeholder-metric')}</div>}
   {split&&<div className="uidms-placeholder-columns"><div className="uidms-placeholder-panel">{blocks(5,'uidms-placeholder-row')}</div><div className="uidms-placeholder-panel">{blocks(3,'uidms-placeholder-row')}</div></div>}
   {!cards&&!split&&<div className="uidms-placeholder-panel">
    {record&&<div className="uidms-placeholder-grid" style={{'--loading-columns':4}}>{blocks(4,'uidms-placeholder-metric')}</div>}
    {blocks(record?7:6,'uidms-placeholder-row')}
   </div>}
  </div>
 </section>;
}
