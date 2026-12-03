import { canReceiveCredentials, isNewUser } from './newUserWorkflow.js';
import {hasPortalRole} from './portalRoles.js';
import React,{useEffect,useState} from 'react';
import {readyForFulfilment,fulfilmentItems,mockProcessingDrafts,credentialVisible} from './fulfilment.js';
import Icon from './Icon.jsx';
import EmailDraftCard from './EmailDraftCard.jsx';
import '../fulfilment.css';
const stamp=value=>new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Dhaka'}).format(new Date(value));
export default function RequestFulfilment({ticket,profile,onAction,delivery,templates}){
 const [rows,setRows]=useState({});
 const [remarks,setRemarks]=useState(''),[closing,setClosing]=useState(false);
 const [refreshing,setRefreshing]=useState(false);
 const [reveal,setReveal]=useState(false);
 const [now,setNow]=useState(Date.now());
 useEffect(()=>{if(!delivery)return;const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[delivery]);
 const it=hasPortalRole(profile,'IT','Admin','Super Admin');
 const requester=ticket.requesterId===profile.employeeId||canReceiveCredentials(ticket,profile);
 const owner=canReceiveCredentials(ticket,profile);
 const final=readyForFulfilment(ticket);
 const emailSent=ticket.fulfilment?.emailSentAt;
 const drafts=it?(ticket.fulfilment?.emailDrafts||(ticket.sqlId?[]:mockProcessingDrafts(ticket,templates))):[];
 const items=fulfilmentItems(ticket);
 const emailReady=emailSent||(ticket.typeCode==='movement'&&ticket.transferAccess?.version===1&&ticket.sqlItems?.length===0);
 if(!it&&!owner&&!requester)return null;
 if(!final&&ticket.state!=='Completed')return null;
 const update=(key,field,value)=>setRows(current=>({...current,[key]:{...current[key],[field]:value}}));
 const credentials=items.map(item=>({...item,username:rows[item.key]?.username?.trim()||'',password:rows[item.key]?.password||''})).filter(row=>row.username||row.password);
 return <section className="fulfilment-panel"><header><span><Icon name="settings" size={20}/></span><div><p>IT FULFILMENT</p><h2>{ticket.state==='Completed'?'Request completed and ticket closed':final?(emailSent?'HO processing':'Processing'):'Prepare processing email'}</h2></div></header>
 {!final&&ticket.state!=='Completed'&&<p className="fulfilment-note">CITO approval is recorded. IT may prepare the draft; sending and fulfilment become available after final approval.</p>}
 {requester&&ticket.state!=='Completed'&&<p className="fulfilment-note">{final?'Your request is approved. IT is processing the requested systems. You will be notified here when completed.':'Your request is awaiting final approval.'}</p>}
 {it&&ticket.state!=='Completed'&&(!emailSent||ticket.fulfilment?.emailDrafts)&&<>
  <h3>Processing email drafts ({drafts.filter(draft=>draft.sentAt).length}/{drafts.length} sent)</h3>
  {ticket.sqlId&&final&&ticket.requesterUserId!==profile.id&&ticket.subjectUserId!==profile.id&&(!drafts.length||drafts.some(draft=>!draft.sentAt))&&<button className="button button-subtle" type="button" disabled={refreshing} onClick={async()=>{
   if(!window.confirm('Refresh unsent drafts using the current system-group templates? Unsent edits will be replaced. Sent emails and confirmations will be kept.'))return;
   setRefreshing(true);try{await onAction('Refresh drafts');}finally{setRefreshing(false);}
  }}>{refreshing?'Refreshing...':'Refresh unsent drafts'}</button>}

  {drafts.map(draft=><EmailDraftCard key={draft.id} draft={draft} requesterEmail={ticket.requesterProfile?.email} canSend={final&&!emailSent} onSent={(row,email)=>onAction('Email sent',{draftId:row.id,email})}/>)}
 </>}
 {emailSent&&<p className="fulfilment-note">Processing email marked sent by {ticket.fulfilment.emailSentBy} / {stamp(emailSent)}</p>}
 {it&&emailReady&&ticket.state!=='Completed'&&<form onSubmit={async event=>{
  event.preventDefault();
  if(closing||!remarks.trim()||credentials.some(row=>!row.username||!row.password))return;
  setClosing(true);
  try{if(await onAction('Fulfilled',{credentials,remarks:remarks.trim()})){setRows({});setRemarks('');}}
  finally{setClosing(false);}
 }}>
  <h3>Complete and close ticket</h3>
  <label>Completion remarks (required)<textarea required rows={3} maxLength={2000} value={remarks} onChange={event=>setRemarks(event.target.value)}/></label>
  {items.length>0&&<>
   <h3>System credentials (optional)</h3>
   <p className="fulfilment-help">If you provide credentials, enter both the ID and temporary password. {isNewUser(ticket)?'The designated custodian can view them for 24 hours.':'The requester can view them for 24 hours.'}</p>
   {items.map(item=><fieldset key={item.key}><legend>{item.system} / {item.person}</legend><div className="fulfilment-email-addresses">
    <label>ID / email<input required={Boolean(rows[item.key]?.password)} maxLength={150} autoComplete="off" value={rows[item.key]?.username||''} onChange={event=>update(item.key,'username',event.target.value)}/></label>
    <label>Temporary password<input required={Boolean(rows[item.key]?.username?.trim())} maxLength={256} type="password" autoComplete="new-password" value={rows[item.key]?.password||''} onChange={event=>update(item.key,'password',event.target.value)}/></label>
   </div></fieldset>)}
  </>}
  <button className="button button-primary" type="submit" disabled={closing||!remarks.trim()}>{closing?'Closing…':'Complete and close ticket'}</button>
 </form>}
 {ticket.state==='Completed'&&ticket.fulfilment?.Notes&&<p className="fulfilment-note"><strong>Completion remarks</strong><br/>{ticket.fulfilment.Notes}</p>}
 {owner&&ticket.state==='Completed'&&<div className="credential-delivery">{credentialVisible(delivery,ticket,profile,now)?<><p className="fulfilment-note">Credentials are available until {stamp(delivery.expiresAt)}. Change temporary passwords when you sign in.</p><button className="button button-subtle" type="button" onClick={()=>setReveal(value=>!value)}>{reveal?'Hide credentials':'Show my credentials'}</button>{reveal&&delivery.rows.map(row=><div className="credential-row" key={row.key}><strong>{row.system} / {row.person}</strong><dl><dt>ID / email</dt><dd>{row.username}</dd><dt>Temporary password</dt><dd>{row.password}</dd></dl></div>)}</>:<p className="fulfilment-note">This request is completed. Credential viewing has expired or is unavailable in this session. Contact IT for assistance.</p>}</div>}
 </section>;
}
