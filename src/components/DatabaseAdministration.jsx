import {LoadingRows} from './WorkspaceLoading.jsx';
import SystemCatalogSettings from './SystemCatalogSettings.jsx';
import {isAdminRoleDesignation} from './designations.js';
import GmailSetup from './GmailSetup.jsx';
import RequestSlaSettings from './RequestSlaSettings.jsx';
import AdminDeleteDialog from './AdminDeleteDialog.jsx';
import OrganizationManagement from './OrganizationManagement.jsx';
import React,{useEffect,useRef,useState} from 'react';
import {portalRoles,canSetPortalRole} from './portalRoles.js';
import {Button} from './UI.jsx';
import {api} from './SystemEmailWorkspace.jsx';
import {useSqlRefresh} from './useSqlRefresh.js';
import {configuredWorkflowRoles} from './ticketWorkflow.js';
import {currentWorkflowTypes,olderWorkflowTypes} from './workflowCatalog.js';
import Icon from './Icon.jsx';
import '../workflow-editor.css';
import '../organization-setup.css';

const accountFilters={search:'',role:'',branchId:'',departmentId:''};
const accountPageSize=10;

export default function DatabaseAdministration({users,catalog,write,onRefresh,notify,role,currentUserId,onViewSlaReport}){
 const [section,setSection]=useState('users');
 const [opened,setOpened]=useState([]);
 const canManageOrganization=['Admin','Super Admin'].includes(role);
 const sections=[
  {id:'users',label:'User accounts',icon:'users'},
  ...(canManageOrganization?[{id:'organization',label:'Branches, departments & designations',icon:'branch'}]:[]),
  {id:'mailing',label:'Mailing groups',icon:'mail'},
  ...(canManageOrganization?[{id:'systems',label:'System',icon:'grid'}]:[]),
  ...(canManageOrganization?[{id:'sla',label:'SLA Settings',icon:'clock'}]:[]),
  ...(role==='Super Admin'?[{id:'gmail',label:'Gmail setup',icon:'settings'}]:[]),
 ];
 const openSection=id=>{setSection(id);setOpened(current=>current.includes(id)?current:[...current,id]);};
 const activeSection=sections.some(item=>item.id===section)?section:'users';
 const handleTabKey=event=>{
  const index=sections.findIndex(item=>item.id===activeSection);
  const next={ArrowLeft:(index+sections.length-1)%sections.length,ArrowRight:(index+1)%sections.length,Home:0,End:sections.length-1}[event.key];
  if(next===undefined||busy)return;
  event.preventDefault();
  openSection(sections[next].id);
  event.currentTarget.children[next]?.focus();
 };
 const [form,setForm]=useState(null);
 const editName=useRef(null);
 useEffect(()=>{if(form?.id)editName.current?.focus();},[form?.id]);
 const [deleteTarget,setDeleteTarget]=useState(null);
 const [group,setGroup]=useState({name:'',email:''});
 const [membership,setMembership]=useState(null);
 const [filters,setFilters]=useState(accountFilters),[accountQuery,setAccountQuery]=useState(accountFilters);
 const [accountPage,setAccountPage]=useState(1),[accounts,setAccounts]=useState(null),[accountsError,setAccountsError]=useState('');
 const [accountRevision,setAccountRevision]=useState(0);
 const [busy,setBusy]=useState(false);
 useEffect(()=>{
  if(activeSection!=='users')return;
  const controller=new AbortController();
  const params=new URLSearchParams(Object.entries(accountQuery).filter(([,value])=>value));
  params.set('page',String(accountPage));params.set('pageSize',String(accountPageSize));
  setAccounts(null);setAccountsError('');
  api('/users?'+params,{signal:controller.signal})
   .then(result=>{if(!controller.signal.aborted)setAccounts(result);})
   .catch(error=>{if(!controller.signal.aborted)setAccountsError(error.message);});
  return()=>controller.abort();
 },[activeSection,accountQuery,accountPage,accountRevision]);
 const update=(key,value)=>setForm(current=>({...current,[key]:value}));
 const save=async work=>{
  setBusy(true);
  try{await work();await onRefresh();notify('Your changes have been saved.');}
  catch(error){notify(error.message);}finally{setBusy(false);}
 };
 const saveUser=event=>{
  event.preventDefault();
  return save(async()=>{
   const {id,version,name,email,role,branchId,departmentId,designationId,active}=form;
   await write('/users/'+id,'PATCH',{name,email,role,branchId,departmentId,designationId:designationId||null,version,active});
   setForm(null);setAccountRevision(value=>value+1);
  });
 };
 const applyFilters=next=>{setAccountPage(1);setAccountQuery({...next,search:next.search.trim()});};
 return <section className="panel directory-panel organization-setup-panel">
  <h2>Admin settings</h2>
  <div className="admin-settings-buttons" role="tablist" aria-label="Admin settings sections" onKeyDown={handleTabKey}>
   {sections.map(item=><button key={item.id} id={`admin-tab-${item.id}`} type="button" className="admin-settings-button" role="tab" aria-selected={activeSection===item.id} aria-controls={`admin-panel-${item.id}`} tabIndex={activeSection===item.id?0:-1} disabled={busy} onClick={()=>openSection(item.id)}><Icon name={item.icon} size={18}/><span>{item.label}</span></button>)}
  </div>
  {role==='Super Admin'&&<div id="admin-panel-gmail" role="tabpanel" aria-labelledby="admin-tab-gmail" className="admin-settings-section" hidden={activeSection!=='gmail'}>{opened.includes('gmail')&&<GmailSetup write={write}/>}</div>}
  {canManageOrganization&&<div id="admin-panel-organization" role="tabpanel" aria-labelledby="admin-tab-organization" className="admin-settings-section" hidden={activeSection!=='organization'}>{opened.includes('organization')&&<OrganizationManagement write={write} onRefresh={onRefresh} notify={notify}/>}</div>}
  {canManageOrganization&&<div id="admin-panel-sla" role="tabpanel" aria-labelledby="admin-tab-sla" className="admin-settings-section" hidden={activeSection!=='sla'}>{opened.includes('sla')&&<RequestSlaSettings types={catalog.requestTypes} write={write} onRefresh={onRefresh} onViewReport={onViewSlaReport}/>}</div>}
  {canManageOrganization&&<div id="admin-panel-systems" role="tabpanel" aria-labelledby="admin-tab-systems" className="admin-settings-section" hidden={activeSection!=='systems'}>{opened.includes('systems')&&<SystemCatalogSettings catalog={catalog} write={write} onRefresh={onRefresh}/>}</div>}
  <div id="admin-panel-users" role="tabpanel" aria-labelledby="admin-tab-users" className="admin-settings-section" hidden={activeSection!=='users'}>
   <section className="admin-account-directory">
    <header><h3>Enrolled user accounts</h3><p>Employees appear here after signing in and completing enrollment.</p></header>
    <form className="admin-account-filters" onSubmit={event=>{event.preventDefault();applyFilters(filters);}}>
     <label>Search<input type="search" maxLength={100} value={filters.search} placeholder="Name or System ID" onChange={event=>setFilters({...filters,search:event.target.value})}/></label>
     <label>Role<select value={filters.role} onChange={event=>setFilters({...filters,role:event.target.value})}><option value="">All roles</option>{portalRoles.map(item=><option key={item}>{item}</option>)}</select></label>
     {['branch','department'].map(kind=><label key={kind}>{kind==='branch'?'Branch':'Department'}<select value={filters[kind+'Id']} onChange={event=>setFilters({...filters,[kind+'Id']:event.target.value})}><option value="">All {kind==='branch'?'branches':'departments'}</option>{catalog.organizations.filter(row=>row.Kind===kind).map(row=><option key={row.Id} value={row.Id}>{row.Name}</option>)}</select></label>)}
     <div className="admin-account-actions"><Button type="submit">Search</Button><Button type="button" variant="subtle" onClick={()=>{setFilters(accountFilters);applyFilters(accountFilters);}}>Reset</Button></div>
    </form>
    {accountsError?<p role="alert">{accountsError} <Button type="button" variant="subtle" onClick={()=>setAccountRevision(value=>value+1)}>Retry</Button></p>:!accounts?<LoadingRows count={3} label="Loading enrolled users"/>:accounts.items.length?<>
     <ul className="admin-account-list">{accounts.items.map(user=><li key={user.id}>
      <div><strong>{user.name}</strong><small>{[user.employeeId,user.branch,user.department].filter(Boolean).join(' / ')}</small></div>
      <span className="admin-account-role">{user.baseRole||user.role}{!user.active?' (Inactive)':''}</span>
      <div className="admin-account-actions">
       <Button type="button" variant="subtle" disabled={busy||user.id===currentUserId} onClick={()=>setForm({...user,role:user.baseRole||user.role,originalRole:user.baseRole||user.role})}>Edit</Button>
       <Button type="button" variant="subtle" disabled={busy||user.id===currentUserId} onClick={()=>setDeleteTarget({kind:'user',id:user.id})}>Delete</Button>
      </div>
     </li>)}</ul>
     <nav className="queue-pagination admin-account-pagination" aria-label="User account pages"><span>{accounts.total} accounts</span><div className="admin-account-actions"><Button type="button" variant="subtle" disabled={accountPage===1} onClick={()=>setAccountPage(value=>value-1)}>Previous</Button><span>Page {accountPage} of {Math.ceil(accounts.total/accountPageSize)}</span><Button type="button" variant="subtle" disabled={accountPage*accountPageSize>=accounts.total} onClick={()=>setAccountPage(value=>value+1)}>Next</Button></div></nav>
    </>:<p role="status">No matching user accounts.</p>}
   </section>
   {form&&<form className="admin-user-form" onSubmit={saveUser}>
    <h3>Edit user</h3>
    <div className="transfer-field-grid">
     <label>System ID<input value={form.employeeId} readOnly/></label>
     <label>Full name<input ref={editName} value={form.name} required onChange={event=>update('name',event.target.value)}/></label>
     <label>Work email (optional)<input type="email" value={form.email||''} onChange={event=>update('email',event.target.value)}/></label>
     <label>Role<select value={form.role} onChange={event=>update('role',event.target.value)}>{portalRoles.filter(value=>canSetPortalRole(role,form.originalRole,value)).map(item=><option key={item}>{item}</option>)}</select></label>
     {['branch','department','designation'].map(kind=><label key={kind}>{kind[0].toUpperCase()+kind.slice(1)}<select required={kind!=='designation'} value={form[kind+'Id']||''} onChange={event=>update(kind+'Id',event.target.value)}><option value="">Select {kind}</option>{catalog.organizations.filter(row=>row.Kind===kind&&(kind!=='designation'||!isAdminRoleDesignation(row.Name))).map(row=><option key={row.Id} value={row.Id}>{row.Name}</option>)}</select></label>)}
     <label><input type="checkbox" checked={form.active} onChange={event=>update('active',event.target.checked)}/>Active account</label>
    </div>
    <div className="detail-actions"><Button disabled={busy} type="submit">Save user</Button><Button type="button" variant="subtle" onClick={()=>setForm(null)}>Cancel</Button></div>
   </form>}
  </div>
  <div id="admin-panel-mailing" role="tabpanel" aria-labelledby="admin-tab-mailing" className="admin-settings-section" hidden={activeSection!=='mailing'}>
  <form className="admin-user-form admin-mailing-form" onSubmit={event=>{event.preventDefault();save(async()=>{await write('/mailing-groups','POST',group);setGroup({name:'',email:''});});}}>
   <h3>Mailing groups</h3>{catalog.mailingGroups.length>0&&<ul className="admin-mailing-group-list">{catalog.mailingGroups.map(row=><li key={row.Id}>{row.Name} · {row.Email} {['Admin','Super Admin'].includes(role)&&<Button type="button" variant="subtle" onClick={async()=>{try{const {userIds}=await api('/admin/mailing-groups/'+row.Id+'/members');setMembership({group:row,userIds});}catch(error){notify(error.message);}}}>Edit members</Button>}</li>)}</ul>}<div className="admin-mailing-fields"><label>Name<input required value={group.name} onChange={event=>setGroup({...group,name:event.target.value})}/></label><label>Group email<input type="email" required value={group.email} onChange={event=>setGroup({...group,email:event.target.value})}/></label><Button type="submit" disabled={busy}>Add group</Button></div>
  </form>
  {membership&&<form className="admin-user-form" onSubmit={event=>{event.preventDefault();save(async()=>{await write('/admin/mailing-groups/'+membership.group.Id+'/members','PUT',{userIds:membership.userIds});setMembership(null);});}}>
   <h3>Members of {membership.group.Name}</h3><div className="admin-mailing-members">{users.filter(user=>user.active).map(user=><label key={user.id}><input type="checkbox" checked={membership.userIds.includes(user.id)} onChange={event=>setMembership(current=>({...current,userIds:event.target.checked?[...current.userIds,user.id]:current.userIds.filter(id=>id!==user.id)}))}/>{user.name} · {user.employeeId}</label>)}</div><div className="detail-actions"><Button type="submit" disabled={busy}>Save members</Button><Button type="button" variant="subtle" onClick={()=>setMembership(null)}>Cancel</Button></div>
  </form>}
  </div>
 {deleteTarget&&<AdminDeleteDialog {...deleteTarget} write={write} onClose={()=>setDeleteTarget(null)} onDeleted={async()=>{setDeleteTarget(null);setForm(null);setAccountPage(1);setAccountRevision(value=>value+1);notify("User deleted. Selected requests updated and audit history retained.");await onRefresh();}}/>}
 </section>;
}

export function DatabaseWorkflows({catalog,write,onRefresh,notify,role,onBack}){
 const [selection,setSelection]=useState('');
 const currentTypes=currentWorkflowTypes(catalog),olderTypes=olderWorkflowTypes(catalog);
 const type=[...currentTypes,...olderTypes].find(row=>(row.CardKey||row.Code)===selection);
 const code=type?.Code||'';
 const [draft,setDraft]=useState({roles:[],original:[],dirty:false});
 const [applyToOpenRequests,setApplyToOpenRequests]=useState(true);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [assignmentIssues,setAssignmentIssues]=useState([]);
 const choices=['Manager','HR','IT','CITO','COO'];
 const saved=configuredWorkflowRoles(catalog,code).join('|');
 React.useEffect(()=>{if(!draft.dirty){const roles=configuredWorkflowRoles(catalog,code);setDraft({roles,original:roles,dirty:false});}},[code,saved,draft.dirty]);
 const editable=['Admin','Super Admin'].includes(role)&&!busy;
 const chooseType=row=>{const key=row.CardKey||row.Code;if(key===selection)return;setSelection(key);if(row.Code===code)return;const roles=configuredWorkflowRoles(catalog,row.Code);setDraft({roles,original:roles,dirty:false});setError('');setAssignmentIssues([]);};
 const change=roles=>{setDraft(current=>({...current,roles,dirty:true}));setError('');setAssignmentIssues([]);};
 const move=(index,offset)=>{const roles=[...draft.roles];[roles[index],roles[index+offset]]=[roles[index+offset],roles[index]];change(roles);};
 const journey=['Submitted',...(code==='movement'?['Employee review']:[]),...draft.roles,'Processing','Completed'];
 return <section className="panel directory-panel workflow-editor" aria-labelledby="workflow-studio-title">
  <header className="workflow-editor-header">{onBack&&<button type="button" className="button button-subtle workflow-editor-back" onClick={onBack} disabled={busy}><Icon name="chevron" size={16}/><span>Back</span></button>}<span className="workflow-editor-mark"><Icon name="branch" size={23}/></span><div><p className="workflow-editor-eyebrow">REQUEST ADMINISTRATION</p><h2 id="workflow-studio-title">Workflow studio</h2><p>Set the approval journey for each request type.</p></div><span className="workflow-editor-access"><Icon name="settings" size={14}/>Configuration</span></header>
  <form className="workflow-editor-form" onSubmit={async event=>{
   event.preventDefault();if(!editable||!draft.roles.length)return;setBusy(true);setError('');setAssignmentIssues([]);
   try{
    const result=await write('/admin/workflows/'+code,'PUT',{roles:draft.roles,expectedRoles:draft.original,applyToOpenRequests});
    setDraft(current=>({...current,original:current.roles,dirty:false}));
    let refreshFailed=false;try{await onRefresh();}catch{refreshFailed=true;}
    notify(`Workflow saved. ${result.updatedRequests} ongoing request${result.updatedRequests===1?'':'s'} updated.${refreshFailed?' Reload the page to refresh the latest data.':''}`);
    setBusy(false);onBack?.();
   }catch(error){setError(error.message);setAssignmentIssues(Array.isArray(error.details?.assignments)?error.details.assignments:[]);}finally{setBusy(false);}
  }}>
   <div className="workflow-editor-toolbar">
    <div className="workflow-editor-toolbar-heading">
     <h3 id="workflow-request-types">Request type</h3>
     {type&&<span className={`workflow-editor-status${draft.dirty?' is-dirty':''}`} role="status"><i/>{draft.dirty?'Unsaved changes':'Saved workflow'}</span>}
    </div>
    <div className="workflow-editor-types" role="group" aria-labelledby="workflow-request-types">
     {currentTypes.map(row=><button type="button" className="workflow-type-card" key={row.CardKey||row.Code} aria-pressed={selection===(row.CardKey||row.Code)} disabled={busy} onClick={()=>chooseType(row)}><Icon name="branch" size={15}/><span>{row.Name}</span></button>)}
    </div>
    {olderTypes.length>0&&<details className="workflow-editor-older">
     <summary>Older request workflows{type&&!currentTypes.some(row=>row.Code===code)&&` ? ${type.Name}`}</summary>
     <div className="workflow-editor-types">
      {olderTypes.map(row=><button type="button" className="workflow-type-card" key={row.CardKey||row.Code} aria-pressed={selection===(row.CardKey||row.Code)} disabled={busy} onClick={()=>chooseType(row)}><Icon name="clock" size={15}/><span>{row.Name}<small>{row.ExistingRequests} existing requests</small></span></button>)}
     </div>
    </details>}
   </div>
   {type?<div className="workflow-editor-grid">
    <section className="workflow-editor-steps" aria-labelledby="workflow-steps-title">
     <div className="workflow-editor-section-heading"><div><h3 id="workflow-steps-title">Approval steps <span>{draft.roles.length}</span></h3><p>Choose up to 10 approval steps. Roles can repeat.</p></div><Button type="button" variant="subtle" icon="plus" disabled={!editable||draft.roles.length>=10} onClick={()=>change([...draft.roles,(choices.find(choice=>!draft.roles.includes(choice))||choices[0])])}>Add approval</Button></div>
     <ol className="workflow-editor-roles">{draft.roles.map((item,index)=><li key={index}>
      <span className="workflow-editor-step-number" aria-hidden="true">{String(index+1).padStart(2,'0')}</span>
      <label><span className="workflow-editor-field-label">Approval {index+1}</span><select aria-label={`Approval ${index+1} role`} value={item} disabled={!editable} onChange={event=>change(draft.roles.map((value,i)=>i===index?event.target.value:value))}>{choices.map(choice=><option key={choice}>{choice}</option>)}</select></label>
      <div className="workflow-editor-step-actions"><button type="button" disabled={!editable||index===0} aria-label={`Move approval ${index+1} up`} title="Move up" onClick={()=>move(index,-1)}><Icon name="chevron" size={16} className="workflow-editor-up"/></button><button type="button" disabled={!editable||index===draft.roles.length-1} aria-label={`Move approval ${index+1} down`} title="Move down" onClick={()=>move(index,1)}><Icon name="chevron" size={16} className="workflow-editor-down"/></button><button type="button" className="workflow-editor-remove" disabled={!editable} aria-label={`Remove approval ${index+1}`} title="Remove approval" onClick={()=>change(draft.roles.filter((_,i)=>i!==index))}><Icon name="trash" size={16}/></button></div>
     </li>)}</ol>
     {!draft.roles.length&&<div className="workflow-editor-no-steps" role="status"><Icon name="users" size={26}/><strong>No approval steps yet</strong><p>Add at least one reviewer to save this workflow.</p></div>}
     {code==='reset'&&<p className="workflow-editor-scope-note"><Icon name="info" size={15}/>This approval workflow applies to both self-service and AD resets for others.</p>}
     <p className="workflow-editor-scope-note"><Icon name="branch" size={15}/>Manager routes to the relevant branch manager or department head.</p>
    </section>
    <aside className="workflow-editor-summary" aria-label="Workflow preview and application settings">
     <section className="workflow-editor-preview"><div className="workflow-editor-preview-heading"><span><Icon name="branch" size={17}/></span><div><h3>Approval journey</h3><p>Preview of your selected steps</p></div></div><ol aria-label="Configured approval journey">{journey.map((stage,index)=>{const fixed=index===0||index>=journey.length-2||stage==='Employee review';return <li className={fixed?'is-fixed':''} key={`${stage}-${index}`}><span className="workflow-editor-journey-node">{stage==='Submitted'?<Icon name="idCard" size={14}/>:stage==='Processing'?<Icon name="settings" size={14}/>:stage==='Completed'?<Icon name="check" size={14}/>:<i/>}</span><strong>{stage}</strong><small>{stage==='Submitted'?'Requester':stage==='Processing'?'After approval':stage==='Completed'?'Request fulfilled':stage==='Employee review'?'Employee':'Approval'}</small></li>;})}</ol></section>
     <label className={`workflow-editor-apply${applyToOpenRequests?' is-enabled':''}`}><input type="checkbox" checked={applyToOpenRequests} disabled={!editable} onChange={event=>setApplyToOpenRequests(event.target.checked)}/><span><strong>Update ongoing requests</strong><small>Update pending steps. Keep completed approvals and finished requests unchanged.</small></span></label>
     <details className="workflow-editor-overrides"><summary>System-specific workflows</summary><p>Approval overrides set in System Email Templates remain in effect.</p></details>
    </aside>
   </div>:<div className="workflow-editor-empty"><span><Icon name="branch" size={34}/></span><h3>Choose a request type to get started</h3><p>Set its reviewers, check the journey, then save your workflow.</p></div>}
   {error&&<div className="workflow-editor-feedback" role="alert"><p>{error}</p>{assignmentIssues.length>0&&<><ul>{assignmentIssues.map(issue=><li key={issue.scopeId+issue.role}><div><strong>{issue.role}: {issue.scopeName}</strong><span>{issue.branch} / {issue.department} · {issue.requestCount} request{issue.requestCount===1?'':'s'}{issue.reason==='APPROVER_INACTIVE'?' · Assigned employee is inactive':''}</span><small>{issue.tickets.join(', ')}</small></div><a href={'/admin/approvers?scope='+encodeURIComponent(issue.scopeId)} target="_blank" rel="noopener noreferrer">Set assignment</a></li>)}</ul><p className="workflow-editor-exact-scope">Choose the exact department or branch shown above. Similar department names are separate records. Assignment opens in another tab so you can keep this workflow draft.</p></>}</div>}
   <footer className="workflow-editor-footer"><p><Icon name={draft.dirty?'edit':'check'} size={15}/>{type?draft.dirty?'Changes apply after saving':'Workflow is saved':'Select a request type to begin'}</p><div><Button type="button" variant="subtle" aria-label="Reload saved workflow" title="Reload saved workflow" disabled={busy||!type} onClick={async()=>{setBusy(true);try{await onRefresh();setDraft(current=>({...current,dirty:false}));setError('');}catch(error){setError(error.message);}finally{setBusy(false);}}}>Reload</Button>{['Admin','Super Admin'].includes(role)&&<Button type="submit" icon="check" disabled={busy||!type||!draft.roles.length}>{busy?'Saving…':'Save workflow'}</Button>}</div></footer>
  </form></section>;
}

export {default as DatabaseAudit} from './DatabaseAudit.jsx';
