import React,{useState} from 'react';
import {Button} from './UI.jsx';

export default function RequestSlaSettings({types,write,onRefresh,onViewReport}){
 const [editing,setEditing]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const edit=type=>{
  setError('');setMessage('');
  setEditing({type,responseHours:type.ResponseSlaHours,resolutionHours:type.ResolutionSlaHours});
 };
 const save=async event=>{
  event.preventDefault();
  setBusy(true);setError('');setMessage('');
  const {type,responseHours,resolutionHours}=editing;
  try{
   await write('/admin/request-slas/'+type.Code,'PUT',{
    responseHours:Number(responseHours),resolutionHours:Number(resolutionHours),
    expectedResponseHours:type.ResponseSlaHours,expectedResolutionHours:type.ResolutionSlaHours
   });
   setEditing(null);setMessage('SLA targets saved.');
   await onRefresh();
  }catch(err){setError(err.message);}
  finally{setBusy(false);}
 };
 return <section className="admin-account-directory admin-sla-settings">
  <header><h3>Request SLA targets</h3><p>Set elapsed-hour targets per request type. Reports compare tickets with the current targets.</p></header>
  {error&&<p role="alert">{error} <Button type="button" variant="subtle" disabled={busy} onClick={async()=>{try{await onRefresh();setEditing(null);setError('');}catch(err){setError(err.message);}}}>Reload targets</Button></p>}
  {message&&<p role="status">{message}</p>}
  {editing&&<form className="admin-account-filters admin-sla-editor" onSubmit={save}>
   <strong>{editing.type.Name}</strong>
   <label>Response hours<input autoFocus required type="number" min="1" max="720" step="1" value={editing.responseHours} disabled={busy} onChange={event=>setEditing({...editing,responseHours:event.target.value})}/></label>
   <label>Resolution hours<input required type="number" min="1" max="720" step="1" value={editing.resolutionHours} disabled={busy} onChange={event=>setEditing({...editing,resolutionHours:event.target.value})}/></label>
   <div className="admin-account-actions"><Button type="submit" disabled={busy}>Save targets</Button><Button type="button" variant="subtle" disabled={busy} onClick={()=>setEditing(null)}>Cancel</Button></div>
  </form>}
  <div className="organization-table-wrap">
   <table>
    <thead><tr><th scope="col">Request type</th><th scope="col">Response</th><th scope="col">Resolution</th><th scope="col">Actions</th></tr></thead>
    <tbody>{types.map(type=><tr key={type.Code}>
     <th scope="row">{type.Name}</th><td>{type.ResponseSlaHours} h</td><td>{type.ResolutionSlaHours} h</td>
     <td><Button type="button" variant="subtle" disabled={busy} onClick={()=>edit(type)}>Edit targets</Button><Button type="button" variant="subtle" disabled={busy} onClick={()=>onViewReport(type.Code)}>View report</Button></td>
    </tr>)}</tbody>
   </table>
  </div>

 </section>;
}
