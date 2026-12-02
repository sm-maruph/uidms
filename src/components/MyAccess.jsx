import {requestTypeLabel} from './requestTitle.js';
import React, {useEffect, useRef, useState} from 'react';
import bankLogo from '../images-removebg-preview.png';
import { Button, Status } from './UI.jsx';
import {otherAccessSystems, requestRoles, supportsAdditionalFunction} from './requestCatalog.js';
import {api} from './SystemEmailWorkspace.jsx';
import {reportedAccessUpdate} from './profileEditing.js';

const groups = [
  { title:'A. Current Access — Systems the user currently has', names:['ICBS','RVI Web Portal Access','Query','ITMBD','T4S','Cheque Clearing','BEFTN','HRIS','LOS','WBO','Eximbills','SWIFT_Jump','SWIFT ID','SWIFT Demerged ID (ex-BNGLXXXXX / BD0XXXXXX)','CITRIX_R'] },
  { title:'A. Current Access — Other Access', names:otherAccessSystems },
  { title:'A. Current Access — Specialized Test Systems', names:['ITMBD Test','ICBS Test'] },
];
const label = system => system==='ITMBD'?'ITMBD (Card Center only)':system==='HRIS'?'HRIS (HR only)':system;

const drives=['IDrive','S Drive','N Drive'];
const accountIdSystems=new Set(['ITMBD','HRIS','CITRIX_R']);
const needsAccountId=system=>accountIdSystems.has(system)||/^SWIFT\s+Demer(?:ged|age)\s+ID\b/i.test(system);
const serviceGroups=[
  {title:'Email & software',names:['Email','MS Office','Other software']},
  {title:'Drive access',names:drives},
  {title:'Device access',names:['External Device Access']},
];

function AccessSection({title,names,access,editor}) {
  return <section className="access-form-section">
    <h3>{title}</h3>
    <div className="access-form-head"><span>System / Access</span><span>Assigned role level</span><span>Status</span></div>
    {names.map(system=>{
      const selected=access.systemRoles?.[system]||[];
      const hasAccess=selected.length>0||access.enabledSystems?.includes(system)||access.otherAccess?.includes(system);
      const recorded=editor?.grants.filter(row=>row.SystemName===system)||[];
      const entry=editor?.draft[system];
      const choice=editor?.catalog.systems.find(row=>row.Name===system);
      const canSelect=Boolean(choice&&editor?.editable);
      const roleOptions=choice?editor.catalog.systemRoles.filter(row=>row.SystemId===choice.Id):[];
      const roles=editor?[...new Set([...roleOptions.map(role=>role.Name),...entry?.roles.map(role=>role.name)||[],...recorded.map(row=>row.RoleName).filter(Boolean)])]:
        [...new Set([...(requestRoles[system]||[]),...selected])];
      const systemChecked=editor?Boolean(entry||recorded.length):Boolean(hasAccess);
      return <div className={`access-form-row ${systemChecked?'access-selected':''}`} key={system}>
        <label className="access-system-name">
          <input type="checkbox" checked={systemChecked} disabled={editor?(!canSelect&&!entry)||Boolean(recorded.length&&!entry):true} onChange={()=>editor?.toggleSystem(system,choice)}/>
          <strong>{label(system)}</strong>
          {access.specialInfo?.[system]&&<small>{access.specialInfo[system]}</small>}
        </label>
        <div className="access-role-options">
          {roles.length?roles.map(role=>{
            const option=roleOptions.find(row=>row.Name===role);
            const reported=entry?.roles.some(row=>row.name===role);
            const approved=recorded.some(row=>row.RoleName===role);
            return <label key={role}><input type="checkbox" checked={editor?Boolean(reported||approved):selected.includes(role)}
              disabled={editor?!editor.editable||Boolean(approved&&!reported)||(!canSelect||!option)&&!reported:true}
              aria-label={`${system} ? ${role}`}
              onChange={()=>editor?.toggleRole(system,choice,option||entry.roles.find(row=>row.name===role))}/>{role}</label>;
          }):<small>{systemChecked?'Standard access':'No access assigned'}</small>}
        </div>
        <div className="access-status">{editor?(recorded.length?<Status>Active</Status>:entry?<span>Selected</span>:<span>Not assigned</span>):
          access.selfReportedSystems?.includes(system)?<span>Self-reported</span>:hasAccess?<Status>Active</Status>:<span>Not assigned</span>}</div>
        {entry&&<div className="access-inventory-fields">
          {(system==='Email'||system==='Other software'||needsAccountId(system))&&<label className="field-label">{system==='Email'?'Email address':system==='Other software'?'Software name':'Account ID (optional)'}<input required={system==='Email'||system==='Other software'} type={system==='Email'?'email':'text'} maxLength={150} value={entry.username} onChange={event=>editor.update(system,'username',event.target.value)}/></label>}
          {drives.includes(system)&&<label className="field-label">Drive name<input required maxLength={250} value={entry.driveName} onChange={event=>editor.update(system,'driveName',event.target.value)}/></label>}
          {supportsAdditionalFunction(system)&&<label className="field-label">Additional function<input maxLength={250} placeholder="Separate multiple functions with commas" value={entry.additionalFunction} onChange={event=>editor.update(system,'additionalFunction',event.target.value)}/></label>}
        </div>}
      </div>;
    })}
  </section>;
}

const blankEntry=systemId=>({systemId,roles:[],edited:{},username:'',driveName:'',additionalFunction:'',similarId:''});

function AccessPreview({rows}){
 const systems=new Map();
 for(const row of rows){
  if(!systems.has(row.systemId))systems.set(row.systemId,[]);
  systems.get(row.systemId).push(row);
 }
 const list=values=>[...new Set(values.filter(Boolean))].join(', ');
 return <ul className="access-edit-preview">{[...systems].map(([id,entries])=>{
  const roles=list(entries.map(entry=>entry.roleName));
  const accounts=list(entries.map(entry=>entry.username));
  const drives=list(entries.map(entry=>entry.driveName));
  const functions=list(entries.flatMap(entry=>(entry.additionalFunction||'').split(',').map(value=>value.trim())));
  return <li key={id}>
   <strong>{entries[0].systemName}: {roles||'Standard access'}</strong>
   {accounts&&<span>{accounts}</span>}
   {drives&&<span>Drive: {drives}</span>}
   {functions&&<span>Additional function: {functions}</span>}
  </li>;
 })}</ul>;
}
function accessDraft(rows){
  const draft=Object.create(null);
  for(const row of rows){
    const {systemName,systemId,systemRoleId,roleName,username,driveName,similarId,additionalFunction}=row;
    const entry=draft[systemName]||={systemId,roles:[],edited:{},username,driveName,similarId,additionalFunction};
    entry.roles.push({id:systemRoleId,name:roleName});
  }
  return draft;
}

function AccessEditor({catalog,onCancel,onSave,access}){
  const [snapshot,setSnapshot]=useState(null);
  const [draft,setDraft]=useState({});
  const [preview,setPreview]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [attempt,setAttempt]=useState(0);
  const sectionRef=useRef(null);
  useEffect(()=>{
    const controller=new AbortController();
    sectionRef.current?.scrollIntoView({block:'start'});
    api('/profile',{signal:controller.signal}).then(result=>{
      if(controller.signal.aborted)return;
      setDraft(accessDraft(result.reportedAccess||[]));
      setSnapshot(result);
    }).catch(error=>{if(!controller.signal.aborted)setError(error.message);});
    return ()=>controller.abort();
  },[attempt]);
  const editable=Boolean(snapshot?.accessEditsRemaining>0);
  const update=(system,field,value)=>setDraft(current=>{
    const entry=current[system];
    return {...current,[system]:{...entry,[field]:value,edited:{...entry.edited,[field]:value}}};
  });
  const toggleSystem=(system,choice)=>setDraft(current=>{
    const next={...current};
    if(next[system])delete next[system];
    else next[system]=blankEntry(choice.Id);
    return next;
  });
  const toggleRole=(system,choice,role)=>setDraft(current=>{
    const entry=current[system]||blankEntry(choice.Id);
    const id=role.Id||role.id;
    const roles=entry.roles.some(item=>item.id===id)?entry.roles.filter(item=>item.id!==id):
      [...entry.roles.filter(item=>item.id),{id,name:role.Name||role.name}];
    return {...current,[system]:{...entry,roles}};
  });
  const review=event=>{
    event.preventDefault();
    setError('');
    try{
      const original=snapshot.reportedAccess||[];
      const rows=Object.entries(draft).flatMap(([system,{roles,edited,...entry}])=>{
        if(catalog.systemRoles.some(role=>role.SystemId===entry.systemId)&&!roles.length)throw new Error(`Select a role for ${system}.`);
        return (roles.length?roles:[{id:null,name:''}]).map(role=>{
          const previous=original.find(row=>row.systemId===entry.systemId&&row.systemRoleId===role.id);
          return {...entry,...previous,...edited,systemRoleId:role.id,systemName:system,roleName:role.name};
        });
      });
      const payload=reportedAccessUpdate(rows,original);
      if(!payload){setError('Make a change before previewing.');return;}
      setPreview({rows,payload});
      sectionRef.current?.scrollIntoView({block:'start'});
    }catch(error){setError(error.message);}
  };
  const save=async()=>{
    setBusy(true);setError('');
    try{
      await onSave({designationId:snapshot.user.designationId||null,version:snapshot.user.version,reportedAccess:preview.payload});
    }catch(error){setError(error.message);}
    finally{setBusy(false);}
  };
  const names=[...new Set([...catalog.systems.map(system=>system.Name),...Object.keys(draft),...assignedAccessSystems(access)])];
  const editor={catalog,draft,grants:snapshot?.access||[],editable,update,toggleSystem,toggleRole};
  return <section className="access-inline-editor" ref={sectionRef} aria-labelledby="access-edit-heading">
    <h2 id="access-edit-heading">{preview?'Preview current access updates':'Update your already enrolled access'}</h2>
    {snapshot&&<p role="status"><strong>{snapshot.accessEditsRemaining} of 2 updates remaining.</strong>{editable&&' Review your entries before saving.'}</p>}
    {!snapshot&&!error&&<p role="status">Loading your current access?</p>}
    {!snapshot&&error&&<Button type="button" variant="subtle" onClick={()=>{setError('');setAttempt(value=>value+1);}}>Reload access</Button>}
    {snapshot&&!editable&&<>
      <p>You have used both updates for previously enrolled access. You can still review the form below.</p>
      <Button type="button" variant="subtle" onClick={onCancel}>Close editor</Button>
      <fieldset className="access-review-fields" disabled aria-label="Current access">
        <AccessGroups names={names} access={access} editor={editor}/>
      </fieldset>
    </>}
    {editable&&!preview&&<form onSubmit={review}>
      <p>Select your systems and assigned roles. Add the additional function where shown.</p>
      <AccessGroups names={names} access={access} editor={editor}/>
      {error&&<p className="form-error" role="alert">{error}</p>}
      <div className="access-edit-actions"><Button type="button" variant="subtle" onClick={onCancel}>Cancel</Button><Button type="submit">Preview changes</Button></div>
    </form>}
    {preview&&<>
      <p>These are the previously enrolled entries that will be saved together. This save uses one update.</p>
      {preview.rows.length?<AccessPreview rows={preview.rows}/>:<p>This will clear your self-reported entries.</p>}
      <div className="access-edit-actions"><Button type="button" disabled={busy} variant="subtle" onClick={()=>{setPreview(null);setError('');}}>Back to edit</Button><Button type="button" disabled={busy} onClick={save}>{busy?'Saving?':'Save all changes'}</Button></div>
    </>}
    {(!editable||preview)&&error&&<p className="form-error" role="alert">{error}</p>}
    {!snapshot&&<Button type="button" variant="subtle" onClick={onCancel}>Close editor</Button>}
  </section>;
}

function AccessGroups({names,access,editor}){
 const sections=[...groups,...serviceGroups];
 const listed=new Set(sections.flatMap(group=>group.names));
 const additional=names.filter(system=>system!=='Wi-Fi Access'&&!listed.has(system));
 return <>
  {sections.map(group=><AccessSection key={group.title} title={group.title} names={group.names} access={access} editor={editor}/>)}
  {!!additional.length&&<AccessSection title="Additional access" names={additional} access={access} editor={editor}/>}
 </>;
}

export function assignedAccessSystems(access={}) {
  const roles=access.systemRoles||{};
  return [...new Set([
    ...Object.keys(roles).filter(system=>roles[system]?.length),
    ...(access.enabledSystems||[]),...(access.otherAccess||[]),
  ])].filter(system=>system!=='Wi-Fi Access');
}

export default function MyAccess({requests=[],profile,onOpen,onBack,onEditAccess,editing=false,onCancelEdit,onSaveAccess,catalog,readOnly=false}) {
  const pending=requests.filter(request=>(request.requesterId===profile?.employeeId||request.name===profile?.name)&&request.state!=='Approved');
  const access=(!readOnly&&profile?.recordedAccess)||profile?.access||{};
  const assignedSystems=assignedAccessSystems(access);
  return <section className="panel directory-panel my-access-page"><div className="my-access-paper">{onBack&&<div className="access-record-navigation"><Button type="button" variant="subtle" onClick={onBack}>Back to user directory</Button></div>}<header className="my-access-paper-header"><img className="my-access-bank-logo" src={bankLogo} alt="Commercial Bank of Ceylon"/><div><strong>Commercial Bank of Ceylon PLC</strong><span>Bangladesh Operations</span></div><small>IDENTITY & ACCESS</small></header><div className="my-access-title"><div><p className="eyebrow">{readOnly?'EMPLOYEE ACCESS RECORD':'PERSONAL ACCESS RECORD'}</p><h1>{readOnly?`Current access - ${profile?.name||'Employee'}`:'User ID Request Form - My Access'}</h1><p>Current systems and role levels recorded for {profile?.name||'employee'}.</p>{onEditAccess&&!editing&&<Button type="button" icon="edit" onClick={onEditAccess}>Edit current access</Button>}</div></div><div className="my-access-person"><span><small>FULL NAME</small><strong>{profile?.name||'—'}</strong></span><span><small>EMPLOYEE ID / SYSTEM ID</small><strong>{profile?.employeeId||'—'} / {profile?.systemId||'—'}</strong></span><span><small>DEPARTMENT / BRANCH</small><strong>{[profile?.department,profile?.branch].filter(Boolean).join(' / ')||'—'}</strong></span><span><small>RECORD STATUS</small><strong>{assignedSystems.length?`${assignedSystems.length} assigned systems / services`:'No access recorded'}</strong></span></div>{editing&&catalog?<AccessEditor catalog={catalog} onCancel={onCancelEdit} onSave={onSaveAccess} access={access}/>:<>
    {!assignedSystems.length&&<div className="no-pending-access" role="status">No current access assignments are recorded for this employee in UIDMS.</div>}
    <AccessGroups names={assignedSystems} access={access}/>
  </>}{onBack&&<div className="access-record-navigation"><Button type="button" variant="subtle" onClick={onBack}>Back to user directory</Button></div>}{!readOnly&&<section className="pending-access-section"><div><p className="eyebrow">SECTION B</p><h3>Pending access changes</h3><p>Requests that may add, update or remove systems from this access record.</p></div>{pending.length?pending.map(request=><button className="pending-access-row" key={request.id} onClick={()=>onOpen?.(request)}><span><strong>{request.system}</strong><small>{requestTypeLabel(request.action)} · {request.id} · submitted {request.date}</small></span><Status>{request.state}</Status><span className="pending-owner">{request.step}</span></button>):<div className="no-pending-access">No pending access changes.</div>}</section>}<footer className="my-access-paper-footer"><span>Commercial Bank of Ceylon PLC (Bangladesh Operations)</span><span>Generated from current UIDMS access records</span></footer></div></section>;
}
