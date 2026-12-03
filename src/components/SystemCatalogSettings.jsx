import React,{useState} from 'react';
import {Button} from './UI.jsx';
import {losDepartmentFields,requestFieldSetting,systemRequestFields} from './selfRequestFields.js';

const groups=[['','Default group'],['systems','Systems Required'],['other','Other Access'],['test','Specialized Test Systems']];
const blank=()=>({name:'',group:'systems',roles:[],fields:[],builtIns:{}});

export default function SystemCatalogSettings({catalog,write,onRefresh}){
 const [selected,setSelected]=useState(''),[draft,setDraft]=useState(blank),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState(''),[remove,setRemove]=useState(false);
 const builtIn=[...systemRequestFields(draft.name),...(draft.name==='LOS'?
  [{id:'department',name:'Department',required:true},...losDepartmentFields().map(field=>({...field,required:true}))]:[])].map(field=>requestFieldSetting(field,draft));
 const editBuiltIn=(field,changes)=>setDraft(current=>({...current,builtIns:{...current.builtIns,[field.id]:{name:field.name,required:field.required,enabled:field.enabled,...changes}}}));
 const choose=systemId=>{
  const system=catalog.systems.find(row=>row.Id===systemId);
  setSelected(systemId);setError('');setMessage('');setRemove(false);
  setDraft(system?{name:system.Name,group:system.selfRequestConfig?.group||'',fields:system.selfRequestConfig?.fields||[],builtIns:system.selfRequestConfig?.builtIns||{},roles:catalog.systemRoles.filter(role=>role.SystemId===systemId).map(role=>({id:role.Id,name:role.Name}))}:blank());
 };
 const update=(collection,index,changes)=>setDraft(current=>({...current,[collection]:current[collection].map((row,i)=>i===index?{...row,...changes}:row)}));
 const add=(collection,row)=>setDraft(current=>({...current,[collection]:[...current[collection],row]}));
 const drop=(collection,index)=>setDraft(current=>({...current,[collection]:current[collection].filter((_,i)=>i!==index)}));
 const commit=async(event,deleting=false)=>{
  event.preventDefault();setBusy(true);setError('');setMessage('');
  try{
   const configuration={group:draft.group||null,roles:draft.roles,fields:draft.fields,builtIns:draft.builtIns};
   const created=await write('/admin/systems'+(selected?'/'+selected:''),deleting?'DELETE':selected?'PUT':'POST',
    deleting?{}:selected?configuration:{name:draft.name,configuration});
   await onRefresh();
   if(deleting)choose('');
   else if(created?.id){setSelected(created.id);setDraft(current=>({...current,roles:created.roles}));}
   setRemove(false);setMessage(deleting?'System removed from the catalog.':'System saved.');
  }catch(err){setError(err.message);}
  finally{setBusy(false);}
 };
 return <section className="admin-system-catalog">
  <h3>Systems</h3>
  <form onSubmit={commit}>
   <fieldset disabled={busy}>
    <div className="admin-system-row admin-system-selection"><label>System<select value={selected} onChange={event=>choose(event.target.value)}><option value="">Add a new system</option>{catalog.systems.map(system=><option key={system.Id} value={system.Id}>{system.Name}</option>)}</select></label>
    {!selected&&<label>System name<input required maxLength={150} value={draft.name} onChange={event=>setDraft({...draft,name:event.target.value})}/></label>}
    <label>New Request for Me group<select value={draft.group} onChange={event=>setDraft({...draft,group:event.target.value})}>{groups.filter(([value])=>value||selected).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>
    <div className="admin-system-editors">
    <section className="admin-system-editor" aria-labelledby="system-role-heading">
    <header><h4 id="system-role-heading">Roles</h4><Button type="button" variant="subtle" onClick={()=>add('roles',{name:''})}>Add role</Button></header>
    <div className="admin-system-list">
    {draft.roles.map((role,index)=><div className="admin-system-row" key={role.id||index}>
     <input aria-label={`Role ${index+1} name`} placeholder="Role name" required maxLength={150} value={role.name} onChange={event=>update('roles',index,{name:event.target.value})}/>
     <Button type="button" variant="subtle" aria-label={`Remove role ${role.name||index+1}`} onClick={()=>drop('roles',index)}>Remove</Button>
    </div>)}
    {!draft.roles.length&&<p>No roles added.</p>}
    </div></section>
    <section className="admin-system-editor" aria-labelledby="system-field-heading">
    <header><h4 id="system-field-heading">Request fields</h4><Button type="button" variant="subtle" onClick={()=>add('fields',{id:crypto.randomUUID(),name:'',required:false})}>Add field</Button></header>
    <div className="admin-system-list admin-system-field-list">
    {selected&&builtIn.length>0&&<><h5>Built-in</h5>
     {builtIn.map(field=><div className="admin-system-row" key={field.id}>
      {field.enabled?<><input aria-label={`Label for ${field.id}`} required maxLength={100} value={field.name} onChange={event=>editBuiltIn(field,{name:event.target.value})}/>
       <select aria-label={`Requirement for ${field.name}`} value={field.required?'required':'optional'} onChange={event=>editBuiltIn(field,{required:event.target.value==='required'})}><option value="required">Required</option><option value="optional">Optional</option></select>
       <Button type="button" variant="subtle" aria-label={`Remove field ${field.name}`} onClick={()=>editBuiltIn(field,{enabled:false})}>Remove</Button>
      </>:<><span>{field.name} (removed)</span><Button type="button" variant="subtle" onClick={()=>editBuiltIn(field,{enabled:true})}>Restore</Button></>}
     </div>)}</>}
    {draft.fields.length>0&&selected&&builtIn.length>0&&<h5>Additional</h5>}
    {draft.fields.map((field,index)=><div className="admin-system-row" key={field.id}>
     <input aria-label={`Additional field ${index+1} label`} placeholder="Field label" required maxLength={100} value={field.name} onChange={event=>update('fields',index,{name:event.target.value})}/>
     <select aria-label={`Requirement for ${field.name||`field ${index+1}`}`} value={field.required?'required':'optional'} onChange={event=>update('fields',index,{required:event.target.value==='required'})}><option value="required">Required</option><option value="optional">Optional</option></select>
     <Button type="button" variant="subtle" aria-label={`Remove field ${field.name||index+1}`} onClick={()=>drop('fields',index)}>Remove</Button>
    </div>)}
    {!(selected&&builtIn.length)&&!draft.fields.length&&<p>No request fields added.</p>}
    </div></section></div>
    <div className="admin-system-row admin-system-actions">
     <Button type="submit">{busy?'Saving…':'Save system'}</Button>
     {selected&&<Button type="button" variant="subtle" onClick={()=>setRemove(true)}>Delete system</Button>}
    </div>
    {remove&&<div role="group" aria-label="Confirm system deletion"><p>Remove {draft.name} from the request catalog? Existing request and access records are retained.</p><Button type="button" variant="subtle" onClick={()=>setRemove(false)}>Cancel</Button> <Button type="button" onClick={event=>commit(event,true)}>Confirm deletion</Button></div>}
   </fieldset>
  </form>
  {error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
 </section>;
}
