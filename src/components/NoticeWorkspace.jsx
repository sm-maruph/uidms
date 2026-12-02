import React,{useEffect,useState} from 'react';
import {api} from './SystemEmailWorkspace.jsx';
import {portalRoles} from './portalRoles.js';
import Icon from './Icon.jsx';
import './NoticeWorkspace.css';

const zone='Asia/Dhaka';
const dateTime=new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:zone});
const inputTime=new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:zone});
const localTime=value=>value?inputTime.format(new Date(value)).replace(' ','T'):'';
const asUtc=value=>new Date(value+'+06:00').toISOString();
const blank={message:'',importance:'Standard',linkUrl:'',audienceRoles:[],audienceSystemIds:'',branchId:'',departmentId:'',startsAt:'',endsAt:'',enabled:true};
const priorities=['Standard','Important','Urgent'];

export function NoticeBadge({importance}){
 return <span className={`notice-badge notice-${importance.toLowerCase()}`}>{importance}</span>;
}

export function NoticeLoading({canGrant=false}){
 return <div className="notice-workspace-grid" role="status" aria-label="Loading notices">
  <div className="panel notice-editor notice-loading" aria-hidden="true">
   <div className="uidms-placeholder notice-loading-title"/>
   <div className="uidms-placeholder notice-loading-message"/>
   <div className="notice-pair"><div className="uidms-placeholder"/><div className="uidms-placeholder"/></div>
   <div className="uidms-placeholder notice-loading-audience"/>
   <div className="notice-pair"><div className="uidms-placeholder"/><div className="uidms-placeholder"/></div>
   <div className="uidms-placeholder notice-loading-button"/>
  </div>
  <div className="notice-management" aria-hidden="true">
   <div className="panel notice-list notice-loading">
    <div className="uidms-placeholder notice-loading-title"/>
    <div className="uidms-placeholder notice-loading-message"/>
    <div className="uidms-placeholder notice-loading-message"/>
   </div>
   <div className="notice-management-secondary">
    <div className="panel notice-list notice-loading"><div className="uidms-placeholder notice-loading-title"/><div className="uidms-placeholder"/></div>
    {canGrant&&<div className="panel notice-list notice-loading"><div className="uidms-placeholder notice-loading-title"/><div className="uidms-placeholder"/></div>}
   </div>
  </div>
 </div>;
}

function noticeState(row){
 if(!row.Enabled)return 'Paused';
 if(Date.parse(row.StartsAt)>Date.now())return 'Scheduled';
 if(row.EndsAt&&Date.parse(row.EndsAt)<=Date.now())return 'Expired';
 return 'Live';
}

export default function NoticeWorkspace({catalog,session,canGrant,onChanged}){
 const [items,setItems]=useState(null),[publishers,setPublishers]=useState([]);
 const [archived,setArchived]=useState([]);
 const [form,setForm]=useState(blank),[editing,setEditing]=useState(null);
 const [employeeId,setEmployeeId]=useState(''),[archive,setArchive]=useState(null);
 const [deleteId,setDeleteId]=useState(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const [attempt,setAttempt]=useState(0);
 const organizations=catalog?.organizations||[];
 const load=async signal=>{
  const [notices,grants]=await Promise.all([api('/notices/manage',{signal}),canGrant?api('/notice-publishers',{signal}):null]);
  if(signal?.aborted)return;
  setItems(notices.items);setArchived(notices.archived||[]);setPublishers(grants?.items||[]);
 };
 useEffect(()=>{
  const controller=new AbortController();
  load(controller.signal).catch(error=>{if(!controller.signal.aborted)setError(error.message);});
  return ()=>controller.abort();
 },[attempt,canGrant]);
 const update=(key,value)=>setForm(current=>({...current,[key]:value}));
 const reset=()=>{setEditing(null);setForm(blank);};
 const edit=row=>{
  setEditing(row);setArchive(null);
  setForm({message:row.Message,importance:row.Importance,linkUrl:row.LinkUrl||'',audienceRoles:row.AudienceRoles,audienceSystemIds:row.AudienceSystemIds.join(', '),
   branchId:row.BranchId||'',departmentId:row.DepartmentId||'',startsAt:localTime(row.StartsAt),endsAt:localTime(row.EndsAt),enabled:row.Enabled});
 };
 const run=async(work,success)=>{
  setBusy(true);setError('');setMessage('');
  try{await work();setMessage(success);await Promise.all([load(),onChanged()]);}
  catch(error){setError(error.message);}
  finally{setBusy(false);}
 };
 const write=(path,method,body)=>api(path,{method,body,csrfToken:session.csrfToken});
 const updateArchive=(row,permanent)=>run(async()=>{
  await write(`/notices/${row.Id}/${permanent?'permanent':'restore'}`,permanent?'DELETE':'POST',{version:row.Version});
  setDeleteId(null);
 },permanent?'Notice permanently deleted.':'Notice restored.');
 const save=event=>{
  event.preventDefault();
  run(async()=>{
   const startsAt=editing&&form.startsAt===localTime(editing.StartsAt)?editing.StartsAt:form.startsAt?asUtc(form.startsAt):new Date().toISOString();
   const endsAt=editing&&form.endsAt===localTime(editing.EndsAt)?editing.EndsAt:form.endsAt?asUtc(form.endsAt):null;
   const audienceSystemIds=[...new Set(form.audienceSystemIds.toUpperCase().split(/[\s,;]+/).filter(Boolean))];
   if(endsAt&&Date.parse(endsAt)<=Date.parse(startsAt))throw new Error('The end must be after the start.');
   if(form.audienceSystemIds.trim()&&!audienceSystemIds.length)throw new Error('Enter at least one System ID or clear the field.');
   await write(editing?`/notices/${editing.Id}`:'/notices',editing?'PATCH':'POST',{
    notice:{...form,startsAt,endsAt,audienceSystemIds,linkUrl:form.linkUrl.trim()||null,branchId:form.branchId||null,departmentId:form.departmentId||null},
    ...(editing?{version:editing.Version}:{})
   });
   reset();
  },editing?'Notice updated.':'Notice created.');
 };
 const nameFor=id=>organizations.find(row=>row.Id===id)?.Name;
 const audienceFor=row=>[row.AudienceRoles.join(', '),nameFor(row.BranchId)||row.BranchId,nameFor(row.DepartmentId)||row.DepartmentId,row.AudienceSystemIds.length&&`System IDs: ${row.AudienceSystemIds.join(', ')}`].filter(Boolean).join(' · ')||'Everyone';
 return <section className="notice-workspace">
  <header><Icon name="info" size={24}/><h1>Notices</h1></header>
  {error&&<p role="alert" className="notice-error">{error} {items===null&&<button className="button button-subtle" onClick={()=>{setError('');setAttempt(value=>value+1);}}>Retry</button>}</p>}
  {message&&<p role="status" className="notice-success">{message}</p>}
  {items===null&&!error&&<NoticeLoading canGrant={canGrant}/>}
  {items!==null&&<div className="notice-workspace-grid">
   <form className="panel notice-editor" onSubmit={save}>
    <h2>{editing?'Edit notice':'Create a notice'}</h2>
    <fieldset disabled={busy}>
     <label>Notice text<textarea required maxLength={300} rows={3} value={form.message} onChange={event=>update('message',event.target.value)}/></label>
     <div className="notice-pair notice-link-pair">
      <label>Importance<select value={form.importance} onChange={event=>update('importance',event.target.value)}>{priorities.map(level=><option key={level}>{level}</option>)}</select></label>
      <label>“Click here” link (optional)<input type="url" maxLength={2048} placeholder="https://" value={form.linkUrl} onChange={event=>update('linkUrl',event.target.value)}/></label>
     </div>
     <fieldset className="notice-audience">
      <legend>Audience</legend>
      <p>Recipients must match every filled filter. Leave all filters blank to show the notice to everyone.</p>
      <div className="notice-roles">{portalRoles.map(role=><label key={role}><input type="checkbox" checked={form.audienceRoles.includes(role)} onChange={event=>update('audienceRoles',event.target.checked?[...form.audienceRoles,role]:form.audienceRoles.filter(item=>item!==role))}/>{role}</label>)}</div>
      <div className="notice-pair">{['branch','department'].map(kind=><label key={kind}>{kind==='branch'?'Branch':'Department'}<select value={form[kind+'Id']} onChange={event=>update(kind+'Id',event.target.value)}><option value="">Any {kind}</option>{organizations.filter(row=>row.Kind===kind).map(row=><option key={row.Id} value={row.Id}>{row.Name}</option>)}</select></label>)}</div>
      <label>System IDs <small>Optional. Enter up to 100 IDs, separated by commas, spaces, or new lines.</small><textarea rows={2} maxLength={4200} value={form.audienceSystemIds} onChange={event=>update('audienceSystemIds',event.target.value)}/></label>
     </fieldset>
     <div className="notice-pair">
      <label>Start <small>Dhaka time, blank for now</small><input type="datetime-local" value={form.startsAt} onChange={event=>update('startsAt',event.target.value)}/></label>
      <label>End <small>Dhaka time, optional</small><input type="datetime-local" value={form.endsAt} onChange={event=>update('endsAt',event.target.value)}/></label>
     </div>
     <label className="notice-check"><input type="checkbox" checked={form.enabled} onChange={event=>update('enabled',event.target.checked)}/>Enable notice</label>
     <div className="notice-actions"><button className="button button-primary" type="submit">{editing?'Save changes':form.startsAt?'Save schedule':'Create notice'}</button>{editing&&<button type="button" className="button button-subtle" onClick={reset}>Cancel edit</button>}</div>
    </fieldset>
   </form>
   <div className="notice-management">
    <section className="panel notice-list">
     <h2>Manage notices</h2>
     {!items.length&&<p>No notices yet.</p>}
     {items.map(row=><article key={row.Id}>
      <div className="notice-list-state"><NoticeBadge importance={row.Importance}/><span>{noticeState(row)}</span></div>
      <p>{row.Message} {row.LinkUrl&&<a href={row.LinkUrl} target="_blank" rel="noopener noreferrer">Click here</a>}</p>
      <small>{dateTime.format(new Date(row.StartsAt))}{row.EndsAt?` → ${dateTime.format(new Date(row.EndsAt))}`:''} (Dhaka)</small>
      <small>{audienceFor(row)}</small>
      {archive===row.Id?<div className="notice-actions"><span>Archive this notice?</span><button disabled={busy} className="button button-subtle" onClick={()=>run(async()=>{await write(`/notices/${row.Id}`,'DELETE',{version:row.Version});setArchive(null);if(editing?.Id===row.Id)reset();},'Notice archived.')}>Archive notice</button><button className="button button-subtle" onClick={()=>setArchive(null)}>Cancel</button></div>:
       <div className="notice-actions"><button disabled={busy} className="button button-subtle" onClick={()=>edit(row)}>Edit</button><button disabled={busy} className="button button-subtle" onClick={()=>setArchive(row.Id)}>Archive</button></div>}
     </article>)}
    </section>
    <div className="notice-management-secondary">
    <section className="panel notice-list">
     <h2>Archived notices</h2>
     {!archived.length&&<p>No archived notices yet.</p>}
     {archived.map(row=><article key={row.Id}>
      <div><NoticeBadge importance={row.Importance}/></div>
      <p>{row.Message} {row.LinkUrl&&<a href={row.LinkUrl} target="_blank" rel="noopener noreferrer">Click here</a>}</p>
      <small>Archived {dateTime.format(new Date(row.ArchivedAt))} (Dhaka)</small>
      <small>{audienceFor(row)}</small>
      {deleteId===row.Id?<div className="notice-actions">
       <span>Permanently delete this notice? This cannot be undone.</span>
       <button disabled={busy} className="button button-subtle notice-danger notice-urgent" onClick={()=>updateArchive(row,true)}>Confirm deletion</button>
       <button disabled={busy} className="button button-subtle" onClick={()=>setDeleteId(null)}>Cancel</button>
      </div>:<div className="notice-actions">
       <button disabled={busy} className="button button-subtle" onClick={()=>updateArchive(row,false)}>Restore</button>
       <button disabled={busy} className="button button-subtle notice-danger notice-urgent" onClick={()=>setDeleteId(row.Id)}>Delete permanently</button>
      </div>}
     </article>)}
    </section>
    {canGrant&&<section className="panel notice-list">
     <h2>Publishing access</h2>
     <p>Grant employees access to create and manage their own notices.</p>
     <form className="notice-actions" onSubmit={event=>{event.preventDefault();run(async()=>{await write('/notice-publishers','POST',{employeeId});setEmployeeId('');},'Publishing access granted.');}}>
      <label>Employee ID<input required maxLength={40} value={employeeId} onChange={event=>setEmployeeId(event.target.value)}/></label>
      <button className="button button-primary" disabled={busy}>Grant access</button>
     </form>
     {publishers.map(user=><div className="notice-publisher" key={user.Id}><span>{user.Name} <small>{user.EmployeeId}{!user.Active?' · Inactive':''}</small></span><button disabled={busy} className="button button-subtle" onClick={()=>run(()=>write(`/notice-publishers/${user.Id}`,'DELETE',{}),'Publishing access removed.')}>Revoke</button></div>)}
    </section>}
    </div>
   </div>
  </div>}
 </section>;
}
