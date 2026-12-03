import ReportCharts from './components/ReportCharts.jsx';
import SystemAccessExport from './components/SystemAccessExport.jsx';
import {isAdminRoleDesignation} from './components/designations.js';
import NoticeWorkspace,{NoticeBadge,NoticeLoading} from './components/NoticeWorkspace.jsx';
import {formatReportSummary,formatTicketSla} from './components/reportMetrics.js';
import uidmsLogo from './uidms-logo.png';
import bankLogo from './images-removebg-preview.png';
import {initialWorkspaceConnection,beginWorkspaceRetry,workspaceConnectionFailed} from './components/workspaceReconnect.js';
import {LoadingRows,OverviewLoading,PageLoading,SessionLoading} from './components/WorkspaceLoading.jsx';
import {ticketActionMessage} from './components/ticketActionMessage.js';
import TransferAccessReview from './components/TransferAccessReview.jsx';
import NotificationCenter from './components/NotificationCenter.jsx';
import RequestDocumentActions from './components/RequestDocumentActions.jsx';
import AdminDeleteDialog from './components/AdminDeleteDialog.jsx';
import SessionTimeout from './components/SessionTimeout.jsx';
import {setOrganizationRouting} from './components/organizationRouting.js';
import {timeGreeting} from './components/greeting.js';
import LoginVerification from './components/LoginVerification.jsx';
import ProfileOnboarding from './components/ProfileOnboarding.jsx';
import {startPortalLogin,verifyPortalMfa,restorePortalSession} from './components/authFlow.js';
import {ticketApprovalFlow} from './components/ticketWorkflow.js';
import ActingAssignments from './components/ActingAssignments.jsx';
import ApproverAssignments from './components/ApproverAssignments.jsx';
import {canManageApprovers,hasPortalRole,canUseActingAppointments} from './components/portalRoles.js';
import {canReviewDatabaseTicket} from './components/workflowReview.js';
import {workspaceRequests} from './components/workspaceRequests.js';
import {submittedByMe} from './components/myRequests.js';
import RequestPagePagination from './components/RequestPagePagination.jsx';
import PersonalQueryThreads from './components/PersonalQueryThreads.jsx';
import {respondToQuery} from './components/queryInbox.js';
import { requestStatusLabel, requestStageLabel } from './components/requestLifecycle.js';
import { operationsRoles, operationsMetrics } from './components/operationsMetrics.js';
import { awaitsApproval } from './components/pendingApprovals.js';
import { clientIp, ticketAuditEvents } from './components/auditLog.js';
import { portalRoles, canManageUsers, savePortalUser } from './components/portalRoles.js';
import BranchTransferFields from './components/BranchTransferFields.jsx';
import TransferChangeModal from './components/TransferChangeModal.jsx';
import TransferChangeSummary from './components/TransferChangeSummary.jsx';
import { CHANGE_REQUEST,awaitsChangeAction,isChangeRequest,canReviewChange,canViewChange,destinationRole,validateChangeInitiation,validateEmployeeChange,selectedChangeAccess,changeAccessProfile } from './components/transferChangeWorkflow.js';
import { captureSubmittedForm } from './components/submittedForm.js';
import { canRequestBranchTransfer } from './components/requestPermissions.js';
import { isNewUser, newUserManagerRole, canReviewNewUser, normalizeHrCheck, updateHrClearance, validateHrClearance, validateNewUserRouting, canReceiveCredentials } from './components/newUserWorkflow.js';
import HrClearanceFields from './components/HrClearanceFields.jsx';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './components/Icon.jsx';
import Sidebar from './components/Sidebar.jsx';
import MyAccess, {assignedAccessSystems} from './components/MyAccess.jsx';
import {accessInventory} from './components/profileEditing.js';
import RequestFulfilment from './components/RequestFulfilment.jsx';
import SqlCredentialDelivery from './components/SqlCredentialDelivery.jsx';
import DatabaseAdministration,{DatabaseAudit,DatabaseWorkflows} from './components/DatabaseAdministration.jsx';
import {useSqlRefresh} from './components/useSqlRefresh.js';
import SystemEmailWorkspace,{api} from './components/SystemEmailWorkspace.jsx';
import {organizationId,requestFromDatabase,requestListItem,requestPayload,requestSubmittedDate,systemItems} from './components/databaseRequests.js';
import { readyForFulfilment, validateCredentials, mockProcessingDrafts } from './components/fulfilment.js';
import DeleteRequestDialog from './components/DeleteRequestDialog.jsx';
import ReviewActionDialog from './components/ReviewActionDialog.jsx';
import { queryRecipientsFor, validateReviewQuery, approvalDecisionLabel, approvalHistoryLabel } from './components/reviewActions.js';
import { allocateRequestId } from './components/requestIds.js';
import { requestTitle, requestTypeLabel } from './components/requestTitle.js';
import { canEditRequest } from './components/requestEditing.js';
import RequestModal from './components/RequestModal.jsx';
import NewRequestModal from './components/NewRequestModal.jsx';
import { mockSignature } from './components/signature.js';
import {approvalRoles} from './components/mockUsers.js';
import Login from './components/Login.jsx';
import SystemAccessPage from './components/SystemAccessPage.jsx';
import RequestTypeCards from './components/RequestTypeCards.jsx';
import QueryInbox from './components/QueryInbox.jsx';
import FloatingQueryChat from './components/FloatingQueryChat.jsx';
import TicketQueryBubble from './components/TicketQueryBubble.jsx';
import OverviewRequestQueue from './components/OverviewRequestQueue.jsx';
import ApprovalsPage from './components/ApprovalsPage.jsx';
import ApprovalWorkflow from './components/ApprovalWorkflow.jsx';
import { isDeactivation, deactivationFlow } from './components/deactivationRequests.js';
import TransferSummary from './components/TransferSummary.jsx';
import NewUserSummary from './components/NewUserSummary.jsx';
import BatchAccessSummary from './components/BatchAccessSummary.jsx';
import ResetSummary from './components/ResetSummary.jsx';
import { Avatar, Button, SectionTitle, Status } from './components/UI.jsx';
import './mock.css';
import './typography.css';
import './transfer.css';
import './transfer-extra.css';
import './batch.css';
import './form-structure.css';
import './my-access.css';
import './profile-prefill.css';
import './signature.css';
import './auto-forward.css';
import './system-access.css';
import './readability.css';
import './system-fonts.css';
import './viewport.css';
import './overview-design.css';
import './slim-topbar.css';
import './admin-users.css';
import './approval-sequence.css';
import './operations-dashboard.css';
import './upgrade-access.css';

const roles = portalRoles;
const canManageTemplates=(role,profile)=>hasPortalRole(profile||{role},'IT')||canManageUsers(role);
const pagePaths={'Overview':'/','Notices':'/notices','My requests':'/requests','My access':'/my-access','Create a request':'/create-request','Approvals':'/approvals','Reports':'/reports','User directory':'/users','Audit trail':'/audit-trail','Acting appointments':'/acting-appointments','Approver assignments':'/admin/approvers','Workflow studio':'/admin/workflows','Admin settings':'/admin/settings','System Email Templates':'/admin/system-email-templates','Joiners & transfers':'/joiners','Branch / Department change':'/request-types/branch-department-change'};
const routeFromPath=pathname=>{const path=pathname.replace(/\/+$/,'')||'/';if(path==='/changes')return {page:'My requests',requestId:null};const requestMatch=path.match(/^\/requests\/(.+)$/);if(requestMatch)return {page:'My requests',requestId:decodeURIComponent(requestMatch[1])};const page=Object.entries(pagePaths).find(([,route])=>route===path)?.[0]||'Overview';return {page,requestId:null};};
const navFor = (role,profile,canManageNotices=false) => {
  const base = ['Overview','My requests','Create a request'];
  base.splice(2, 0, 'My access');
  if (approvalRoles.includes(role)||profile?.canApproveRequests) base.push('Approvals');
  if (['IT','CITO','Admin','Platform Admin','Super Admin'].includes(role)) base.push('Reports');
  if (['IT','CITO','Admin','Platform Admin','Super Admin'].includes(role)) base.push('User directory');
  if(canManageApprovers(role)||hasPortalRole(profile,'IT'))base.push('Approver assignments');
  if(canUseActingAppointments(profile))base.push('Acting appointments');
  if(canManageUsers(role))base.push('Audit trail');
  if (canManageTemplates(role,profile)) base.push('System Email Templates');
  if (canManageUsers(role)) base.push('Workflow studio','Admin settings');
  if(canManageNotices)base.push('Notices');
  if (role === 'HR') base.push('Joiners & transfers');
  return base;
};

function Metric({label,value,note,icon,tone='blue',onClick,selected}) { const content=<><div className="metric-top"><span>{label}</span><i className={`metric-icon mi-${tone}`}><Icon name={icon} size={18}/></i></div><div className="metric-value">{value}</div><small>{note}</small></>;return onClick?<button type="button" className="metric-card metric-card-action" onClick={onClick} aria-pressed={selected} aria-label={`${label}: ${value}. ${note}`}>{content}</button>:<article className="metric-card">{content}</article>; }
function Field({label,children}) { return <label className="field-label">{label}{children}</label>; }
function OperationsFinder({users,requests,onViewAccess,onOpenRequest}) {
 const [mode,setMode]=useState('access');const [query,setQuery]=useState('');
 const term=query.trim().toLowerCase();
 const matchedUsers=term?users.filter(user=>`${user.name} ${user.employeeId} ${user.systemId}`.toLowerCase().includes(term)).slice(0,6):[];
 const matchedRequests=term?requests.filter(request=>`${request.id} ${request.name} ${request.requesterId||request.employeeId||''} ${request.system} ${requestTypeLabel(request.action)} ${request.role} ${request.branch}`.toLowerCase().includes(term)).slice(0,6):[];
 const matches=mode==='access'?matchedUsers:matchedRequests;
 return <div className="operations-finder"><div className="operations-finder-controls"><select aria-label="Search category" value={mode} onChange={event=>setMode(event.target.value)}><option value="access">Current access</option><option value="requests">New request</option></select><label><Icon name="search" size={16}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder={mode==='access'?'Search user name or ID':'Search ticket, user or system'}/></label></div>{term&&<div className="operations-finder-results">{matches.length?mode==='access'?matchedUsers.map(user=><article key={user.employeeId}><span><strong>{user.name}</strong><small>{user.employeeId} / {user.role} / {user.branch}</small></span><button type="button" onClick={()=>{onViewAccess(user);setQuery('');}}>View</button></article>):matchedRequests.map(request=><button type="button" className="operations-finder-request" key={request.id} onClick={()=>{onOpenRequest(request);setQuery('');}}><span><strong>{request.id} / {requestTypeLabel(request.action)}</strong><small>{request.name} / {request.system} / {request.state}</small></span><Icon name="chevron" size={16}/></button>):<p>No {mode==='access'?'users':'requests'} found.</p>}</div>}</div>;
}

function ProfileDetails({profile,onClose,onTemplates}) {
 const access=profile?.access||{};const assignments=[...Object.entries(access.systemRoles||{}).map(([system,levels])=>`${system} / ${levels?.length?levels.join(', '):'Assigned'}`),...(access.enabledSystems||[]),...(access.otherAccess||[])];
 const uniqueAssignments=[...new Set(assignments)];
 return <section className="profile-details-popover" role="dialog" aria-labelledby="profile-details-title"><header className="modal-header"><div><p className="eyebrow">WELCOME, {profile?.name?.split(' ')[0]||'USER'}</p><h2 id="profile-details-title">Your profile</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Close profile details"><Icon name="close"/></button></header><div className="profile-details-grid">{[['Full name',profile?.name],['Employee / System ID',profile?.employeeId||profile?.systemId],['Role',profile?.role],['Designation',profile?.designation],['Department',profile?.department],['Branch',profile?.branch]].map(([label,value])=><div key={label}><small>{label}</small><strong>{value||'—'}</strong></div>)}</div>{canManageTemplates(profile.role)&&<button type="button" className="button button-subtle" onClick={onTemplates}>System Email Templates</button>}<section className="profile-current-access"><h3>Current access ({uniqueAssignments.length})</h3>{uniqueAssignments.length?<ul>{uniqueAssignments.map(item=><li key={item}>{item}</li>)}</ul>:<p>No access assignments are listed.</p>}</section></section>;
}


function DeactivationSummary({details,type}) { return <section className="transfer-summary"><div className="transfer-summary-heading"><h3>{type} details</h3></div><div className="transfer-summary-grid">{[['Employee',details.name],['Employee ID',details.employeeId],['System ID',details.userId],['Department',details.department],['Branch',details.branch]].map(([label,value])=><div key={label}><small>{label}</small><strong>{value||'—'}</strong></div>)}</div>{type==='Employee ID deactivation'&&<p className="request-flow-note">Deactivate the employee identity and all associated system access.</p>}{type==='System ID deactivation'&&<p className="request-flow-note">Only the listed system IDs are requested for deactivation. Other access remains active.</p>}{type!=='Employee ID deactivation'&&<ul>{(details.systems||[]).map(system=><li key={system}>{system}</li>)}</ul>}</section>; }
function UpgradeSummary({details,requester}) {const systems=details.systems||[];return <section className="transfer-summary"><div className="transfer-summary-heading"><h3>System access and role change request</h3></div><div className="upgrade-summary-table"><table><thead><tr><th>System</th><th>Current role</th><th>Requested role</th></tr></thead><tbody>{systems.map(system=>{const current=details.currentAccess?.[system]||[];const hasCurrent=current.length>0||(details.currentEnabledSystems||[]).includes(system)||(details.currentOtherAccess||[]).includes(system);return <tr key={system}><td>{system}</td><td>{current.join(', ')||(hasCurrent?'Access enabled':'No access')}</td><td>{details.roles?.[system]||'Access request'}</td></tr>;})}</tbody></table></div><p>Requested by {requester}.</p></section>;}
const formatDhakaTimestamp = value => value ? new Intl.DateTimeFormat('en-BD',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Dhaka'}).format(new Date(value)) : 'Timestamp unavailable';
function TicketDetail({ticket,role,profile,users,mailingGroups,onBack,onAction,focusReply=false,onEdit,onDelete,onAdminDelete,delivery,onContinueChange,onConversationRead,onConversationReply,sqlWrite,detailError,onRetryDetails}) {

 const [hrChecks,setHrChecks]=useState(()=>(ticket.hrClearance?.checks||[]).map(normalizeHrCheck));
 useEffect(()=>setHrChecks((ticket.hrClearance?.checks||[]).map(normalizeHrCheck)),[ticket.id,ticket.hrClearance]);


 const [showDetails,setShowDetails]=useState(false);
 const [confirmDelete,setConfirmDelete]=useState(false);
 const [reviewDialog,setReviewDialog]=useState(null);
 const scrollToSection=id=>requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'}));
 const canReview=ticket.sqlId?canReviewDatabaseTicket(ticket,profile):approvalRoles.includes(role)&&canReviewNewUser(ticket,profile)&&canReviewChange(ticket,profile)&&['Pending','In review'].includes(ticket.state);
 const flow=ticketApprovalFlow(ticket);
 const decisionLabel=approvalDecisionLabel(ticket);
 const normalizeStage=value=>String(value||'').toLowerCase().replace(/\s+(review|final approval)$/,'').trim();
 const approvalEventFor=step=>(ticket.approvalHistory||[]).find(event=>normalizeStage(event.stage)===normalizeStage(step)||normalizeStage(event.role)===normalizeStage(step));
 const queryRecipients=queryRecipientsFor(users,profile,ticket);
 const currentFlowRole=ticket.assignedRole||(ticket.state==='Query'?ticket.queryReturnRole:null);
 const approvalForStep=step=>{const event=approvalEventFor(step);if(event)return `${event.status} by ${event.by} - ${formatDhakaTimestamp(event.at)}${event.remark?` - ${event.remark}`:''}`;return currentFlowRole&&normalizeStage(currentFlowRole)===normalizeStage(step)?ticket.step:'Upcoming approval step';};
 const sequence=[{title:'Request submitted',actor:ticket.name,role:'Requester',at:ticket.createdAt,message:ticket.justification},...(ticket.approvalHistory||[]).map(item=>({title:approvalHistoryLabel(ticket,item),actor:item.by,role:item.role||item.stage,at:item.at,message:item.remark})),...(ticket.queryHistory||[]).flatMap(item=>[{title:'Query raised',actor:item.by,role:item.role,at:item.at,message:`To ${(item.targetNames||[]).join(', ')}: ${item.message}`},...(item.responses||[]).map(response=>({title:'Query response',actor:response.responseBy,role:users.find(user=>user.employeeId===response.employeeId)?.role||'User',at:response.responseAt,message:response.response}))]),...(ticket.fulfilmentHistory||[]).map(item=>({title:item.status,actor:item.by,role:item.role,at:item.at,message:item.status==='Fulfilled'?'Request completed and ticket closed.':'Processing email marked sent.'})),...(ticket.hrClearanceHistory||[]).map(item=>({title:'HR clearance updated',actor:item.by,role:item.role,at:item.at,message:item.checks.map((check,index)=>`${ticket.newUserDetails?.people?.[index]?.name||'Employee'}: Police clearance - ${check.police}; Reference check - ${check.reference}${check.recommendation?`; Recommendation - ${check.recommendation}`:''}`).join(' | ')})),...(ticket.remarks||[]).map(item=>({title:'Remark',actor:item.by,role:item.role,at:item.at,message:item.message}))].filter(item=>item.at).sort((a,b)=>new Date(b.at)-new Date(a.at));
 const canManageRequest=!isChangeRequest(ticket)&&canEditRequest(ticket,profile);
 const canEditForm=canManageRequest&&ticket.egpDetails?.mode!=='on-behalf';
 return <section className="detail-layout">
  <div className="panel detail-main">
   <div className="ticket-detail-toolbar"><button className="back-link" onClick={onBack}>Back to requests</button></div>
   <div className="detail-heading"><div><p className="eyebrow">TICKET - {ticket.id}</p><h1>{ticket.action==='System ID creation (self-request)'?'New ID creation (self request)':ticket.action==='ID upgrade'?'ID Role Upgrade':requestTypeLabel(ticket.action)}</h1><p className="ticket-heading-systems" title={requestTitle(ticket,false).split(' - ').slice(1).join(' - ')}>{requestTitle(ticket,false).split(' - ').slice(1).join(' - ')||ticket.system}</p><p>{ticket.name} - {ticket.branch} - submitted {ticket.date}</p></div><Status>{requestStatusLabel(ticket)}</Status><TicketQueryBubble key={ticket.id} autoOpen={focusReply} ticket={ticket} profile={profile} onRead={onConversationRead} onReply={(index,message)=>onConversationReply(ticket,message,index)}/></div>

   <div id="ticket-approval-workflow"><ApprovalWorkflow ticket={ticket} flow={flow} users={users}/></div>
   {isChangeRequest(ticket)&&ticket.transferChange?.stage==='employee'&&<section className="request-flow-note"><span>A branch or department change was initiated for {ticket.transferChange.employee.name}. {ticket.transferChange.employee.employeeId===profile.employeeId?'Review your current access and continue the request.':'Waiting for the employee to review and continue.'}</span>{ticket.transferChange.employee.employeeId===profile.employeeId&&<Button onClick={()=>onContinueChange(ticket)}>Continue</Button>}</section>}
   <div className="ticket-request-actions">
    <div className="ticket-main-actions">
     {canManageRequest&&<button type="button" className="button ticket-delete-request" onClick={()=>setConfirmDelete(true)}><Icon name="trash" size={17}/>Delete request</button>}
     {canEditForm&&<Button variant="subtle" icon="edit" onClick={()=>onEdit(ticket)}>Edit request</Button>}
     <Button type="button" className="button button-subtle ticket-details-toggle" icon="idCard" aria-expanded={showDetails} aria-controls="ticket-form-details" onClick={()=>setShowDetails(open=>!open)}>{showDetails?'Close request details':'See request details'}</Button>
    </div>
    <RequestDocumentActions ticket={ticket} profile={profile}/>{canReview&&<div className="ticket-review-action-row"><button type="button" className="button review-reject" onClick={()=>setReviewDialog('reject')}><Icon name="close" size={17}/>Reject</button><button type="button" className="button review-query" onClick={()=>setReviewDialog('query')}>Have query?</button><button type="button" className="button review-approve" disabled={ticket.typeCode==='movement'&&ticket.assignedRole==='IT'&&!ticket.transferAccess?.itReview} title={ticket.typeCode==='movement'&&ticket.assignedRole==='IT'&&!ticket.transferAccess?.itReview?'Save the IT access review first':undefined} onClick={()=>setReviewDialog('approve')}><Icon name="check" size={17}/>{decisionLabel}</button></div>}{onAdminDelete&&<button type="button" className="button button-subtle" onClick={onAdminDelete}>Delete with dependencies</button>}</div>
   {ticket.typeCode==='movement'&&canReview&&ticket.assignedRole==='IT'&&hasPortalRole(profile,'IT')&&<TransferAccessReview key={`${ticket.sqlId}:${ticket.version}`} ticket={ticket} mode="it" onSave={details=>onAction('Transfer access reviewed',details)}/>}
   <div className="detail-facts"><div><small>SYSTEM</small><strong>{ticket.system}</strong></div><div><small>REQUESTED ROLE</small><strong>{ticket.role}</strong></div><div><small>CURRENT OWNER</small><strong>{requestStageLabel(ticket)}</strong></div></div>
   <div onTransitionEnd={event=>{if(showDetails&&event.target===event.currentTarget&&event.propertyName==='grid-template-rows')scrollToSection('ticket-form-details');}} id="ticket-form-details" className={`ticket-form-reveal ${showDetails?'is-open':''}`} aria-hidden={!showDetails} inert={showDetails?undefined:''}><div className="ticket-form-reveal-inner">{ticket.sqlId&&!ticket.sqlItems?(detailError?<div role="alert"><p>{detailError}</p><Button type="button" onClick={onRetryDetails}>Retry details</Button></div>:<LoadingRows label="Loading submitted request details"/>):isChangeRequest(ticket)?<><TransferChangeSummary ticket={ticket}/>{ticket.transferDetails&&<BranchTransferFields value={ticket.transferDetails} onChange={()=>{}} mode="self" profile={ticket.transferChange.employee} readOnly expandSections/>}</>:<RequestModal key={`${ticket.id}:${ticket.version||ticket.updatedAt||ticket.createdAt}`} embedded ticket={ticket} profile={users.find(user=>user.employeeId===ticket.requesterId)||{}} users={users} mailingGroups={mailingGroups}/>}</div></div>
   {ticket.sqlId&&ticket.state==='Completed'&&<SqlCredentialDelivery key={ticket.sqlId} ticket={ticket} write={sqlWrite}/>}
   <RequestFulfilment key={`${ticket.id}:${ticket.fulfilment?.emailSentAt||'draft'}`} ticket={ticket} profile={profile} onAction={onAction} delivery={delivery}/>
   <section className="ticket-interactions">
    {isNewUser(ticket)&&(role==='HR'||ticket.hrClearance)&&<><HrClearanceFields ticket={ticket} value={role==='HR'?hrChecks:ticket.hrClearance?.checks||[]} onChange={setHrChecks} readOnly={role!=='HR'}/>{role==='HR'&&<div className="detail-actions"><Button type="button" onClick={()=>onAction('Clearance updated',{hrChecks})}>Save clearance status</Button></div>}</>}
   </section>
  </div>
  <aside className="panel audit-panel"><h3>Approval sequence and audit trail</h3><p>Approver actions, queries, responses, remarks, and Dhaka timestamps.</p><div className="approval-sequence-scroll" tabIndex={0} role="region" aria-label="Approval sequence entries">{sequence.map((event,index)=><div className="audit-event approval-sequence-event" key={`${event.at}-${index}`}><i/><div><strong>{event.title}</strong><small>{event.actor} - {event.role} - {formatDhakaTimestamp(event.at)}</small>{event.message&&<small>{event.message}</small>}</div></div>)}</div></aside>
  {reviewDialog&&canReview&&<ReviewActionDialog key={`${ticket.id}:${reviewDialog}`} mode={reviewDialog==='approve'&&decisionLabel!=='Approve'?'recommend':reviewDialog} ticket={ticket} recipients={queryRecipients} onClose={()=>setReviewDialog(null)} onSubmit={(state,details)=>onAction(state,{...details,hrChecks})}/>}
  {confirmDelete&&<DeleteRequestDialog ticket={ticket} onCancel={()=>setConfirmDelete(false)} onConfirm={()=>{setConfirmDelete(false);onDelete(ticket);}}/>}
 </section>;
}

function SnapshotFields({value}) {
 if(Array.isArray(value))return value.length?<div className="request-snapshot-list">{value.map((entry,index)=><div className="request-snapshot-item" key={index}>{entry&&typeof entry==='object'?<SnapshotFields value={entry}/>:String(entry)}</div>)}</div>:<span className="snapshot-empty">None provided</span>;
 if(!value||typeof value!=='object')return <strong>{String(value??'—')}</strong>;
 const entries=Object.entries(value).filter(([key,item])=>item!==undefined&&item!==null&&item!==''&&!['signature','profileEmail','requesterName'].includes(key));
 if(!entries.length)return <span className="snapshot-empty">No additional details</span>;
 return <div className="request-snapshot-grid">{entries.map(([key,item])=><div className="request-snapshot-field" key={key}><small>{key.replace(/([A-Z])/g,' $1').replace(/^./,letter=>letter.toUpperCase())}</small>{Array.isArray(item)||typeof item==='object'?<SnapshotFields value={item}/>:<strong>{String(item)}</strong>}</div>)}</div>;
}

function requestedAccessRows(ticket) {
 const rows=[];
 const add=(system,requestedRole,employee='Request subject',requestType=ticket.action)=>{if(system)rows.push({system,requestedRole:requestedRole||'No role specified',employee,requestType});};
 const transfer=ticket.transferDetails||{};
 for(const [key,label] of [['newAccess','New system access'],['newOtherAccess','New other access'],['newTestSystems','New test system access'],['additionalTestSystems','Additional test system access'],['currentAccess','Current system access'],['currentOtherAccess','Current other access'],['currentTestSystems','Current test system access']]){
  const access=transfer[key]||{};const flags=transfer[`${key}Systems`]||{};
  for(const [system,selectedRole] of Object.entries(access))if(flags[system]||selectedRole?.length)add(system,Array.isArray(selectedRole)?selectedRole.join(', '):selectedRole,label);
 }
 for(const person of transfer.people||[])for(const requested of person.requestedSystems||[])add(requested.system,requested.role,person.fullName||person.name||person.employeeId||'Employee','Branch transfer');
 for(const person of ticket.batchDetails?.people||[])for(const requested of person.systems||[])add(requested.system,requested.role,person.name||person.employeeId||'Employee');
 for(const person of ticket.newUserDetails?.people||[]){if(person.adId)add('Active Directory ID',person.adRole||'New account',person.name||person.employeeId||'New employee','New ID creation');if(person.email)add('Email account',person.preferredEmail||'New email',person.name||person.employeeId||'New employee','New ID creation');if(person.msOffice)add('MS Office','Software access',person.name||person.employeeId||'New employee','New ID creation');if(person.otherSoftware)add(person.otherSoftware,'Software access',person.name||person.employeeId||'New employee','New ID creation');}
 for(const [system,level] of Object.entries(ticket.upgradeDetails?.roles||{}))add(system,level,ticket.name,'ID upgrade');
 for(const group of ticket.mailingGroupDetails?.groupAddresses||[])add(group,`Group ${requestTypeLabel(ticket.mailingGroupDetails.action)}`,ticket.name,'Mailing group change');
 if(ticket.emailCreationDetails)add('Email',ticket.emailCreationDetails.email||'Mailbox creation',ticket.emailCreationDetails.name||ticket.name,'Email creation');
 if(ticket.externalDeviceDetails)add('External device email access',`${ticket.externalDeviceDetails.deviceModel} / ${ticket.externalDeviceDetails.deviceNumber} / ${ticket.externalDeviceDetails.serialNumber}`,ticket.externalDeviceDetails.name||ticket.name,'External device email access');
 for(const system of ticket.resetDetails?.systems||[])add(system,'Reset / unlock',ticket.resetDetails.name||ticket.resetDetails.employeeId||'Employee','ID reset / unlock');
 for(const system of ticket.deactivationDetails?.systems||[])add(system,'Deactivate ID',ticket.deactivationDetails.name||ticket.deactivationDetails.employeeId||'Employee',ticket.action);
 if(!rows.length)add(ticket.system,ticket.role,ticket.name,ticket.action);
 return rows;
}

function RequestSummaryModal({ticket,flow,sequence,currentFlowRole,onClose}) {
 const formSections=[['Request details',{requestType:requestTypeLabel(ticket.action),requester:ticket.name,employeeId:ticket.requesterId,branch:ticket.branch,system:ticket.system,requestedRole:ticket.role}],['New ID request',ticket.newUserDetails],['Branch transfer / system access form',ticket.transferDetails],['Batch access request',ticket.batchDetails],['ID Role Upgrade form',ticket.upgradeDetails],['Email creation form',ticket.emailCreationDetails],['External device access form',ticket.externalDeviceDetails],['Unlock / Reset form',ticket.resetDetails],[ticket.action+' form',ticket.deactivationDetails],['Email auto-forward form',ticket.autoForwardDetails],['Mailing group form',ticket.mailingGroupDetails]].filter(([,value])=>value&&(!Array.isArray(value)||value.length));
 const accessRows=requestedAccessRows(ticket);
 return <div className="request-summary-scrim" onMouseDown={event=>event.target===event.currentTarget&&onClose()}><section className="request-summary-modal" role="dialog" aria-modal="true" aria-labelledby="request-summary-title"><header className="request-summary-header"><div><p className="eyebrow">REQUEST REVIEW</p><h2 id="request-summary-title">{requestTypeLabel(ticket.action)} - {ticket.id}</h2><p>{ticket.name} · {ticket.branch} · {formatDhakaTimestamp(ticket.createdAt)}</p></div><button type="button" className="icon-button" onClick={onClose} aria-label="Close request summary">×</button></header><div className="request-summary-content"><section className="request-summary-executive"><h3>Executive summary</h3><div className="request-summary-meta">{[['Status',ticket.state],['Current owner',ticket.step],['Requester',ticket.name],['Employee ID',ticket.requesterId],['Branch',ticket.branch],['System',ticket.system],['Requested role',ticket.role]].map(([label,value])=><div key={label}><small>{label}</small><strong>{value||'—'}</strong></div>)}</div><section className="request-summary-access"><h4>Systems and roles requested</h4><div className="request-summary-access-table"><table><thead><tr><th>System</th><th>Requested role / action</th><th>For</th><th>Request type</th></tr></thead><tbody>{accessRows.map((row,index)=><tr key={`${row.system}-${row.employee}-${index}`}><td>{row.system}</td><td>{row.requestedRole}</td><td>{row.employee}</td><td>{row.requestType}</td></tr>)}</tbody></table></div></section><div className="request-summary-justification"><strong>Business justification</strong><p>{ticket.justification||'No business justification was provided.'}</p></div></section><section className="request-summary-form"><h3>Submitted request form</h3>{formSections.map(([title,value])=><article className="request-snapshot-section" key={title}><h4>{title}</h4><SnapshotFields value={value}/></article>)}</section><section className="request-summary-flow"><h3>Approval flow</h3><div className="request-summary-steps">{flow.map((step,index)=>{const event=(ticket.approvalHistory||[]).find(item=>String(item.stage||item.role||'').toLowerCase().replace(/\s+(review|final approval)$/,'')===step.toLowerCase());const done=step==='Requester'||Boolean(event);const current=currentFlowRole&&String(currentFlowRole).toLowerCase().replace(/\s+(review|final approval)$/,'')===step.toLowerCase();return <div className={`request-summary-step ${done?'done':''} ${current?'current':''}`} key={step}><span>{done?'✓':index+1}</span><div><strong>{step}</strong><small>{event?`${event.status} by ${event.by} · ${formatDhakaTimestamp(event.at)}`:current?ticket.step:'Upcoming'}</small>{event?.remark&&<p>{event.remark}</p>}</div></div>;})}</div><h4>Queries, responses, and remarks</h4>{sequence.map((event,index)=><div className="request-summary-event" key={`${event.at}-${index}`}><strong>{event.title}</strong><small>{event.actor} · {event.role} · {formatDhakaTimestamp(event.at)}</small>{event.message&&<p>{event.message}</p>}</div>)}</section></div></section></div>;
}
export default function App() {
 const [changeModal,setChangeModal]=useState(null);
 const [credentialVault,setCredentialVault]=useState({});
 useEffect(()=>{const timer=setInterval(()=>setCredentialVault(current=>{const entries=Object.entries(current).filter(([,delivery])=>delivery.expiresAt>Date.now());return entries.length===Object.keys(current).length?current:Object.fromEntries(entries);}),30000);return ()=>clearInterval(timer);},[]);
 const [editingTicket,setEditingTicket]=useState(null);
 const [replyTicketId,setReplyTicketId]=useState(null);
 const [designations,setDesignations]=useState([]); const [operationsMetric,setOperationsMetric]=useState(null); const [profile,setProfile]=useState(null); const [users,setUsers]=useState([]); const [mailingGroups,setMailingGroups]=useState([]); const [branches,setBranches]=useState([]); const [departments,setDepartments]=useState([]); const [active,setActive]=useState(()=>routeFromPath(window.location.pathname).page); const [dark,setDark]=useState(()=>{try{return localStorage.getItem('uidmsTheme')!=='light';}catch{return true;}}); const [menu,setMenu]=useState(false); const [modal,setModal]=useState(false); const [requestChooserOpen,setRequestChooserOpen]=useState(false); const [requestType,setRequestType]=useState('ID reset / unlock'); const [requestDrive,setRequestDrive]=useState(null); const [search,setSearch]=useState(''); const [filter,setFilter]=useState('All'); const [sort,setSort]=useState('newest'); const [requests,setRequests]=useState([]); const [selected,setSelected]=useState(null); const [accessProfile,setAccessProfile]=useState(null); const [finderProfile,setFinderProfile]=useState(null); const [profileDetailsMode,setProfileDetailsMode]=useState(null); const [toast,setToast]=useState('');
 const [reportInitialType,setReportInitialType]=useState('');
 const [sidebarCollapsed,setSidebarCollapsed]=useState(()=>{try{return localStorage.getItem('uidmsSidebarCollapsed')==='true';}catch{return false;}});
 useEffect(()=>{try{localStorage.setItem('uidmsSidebarCollapsed',String(sidebarCollapsed));}catch{}},[sidebarCollapsed]);
 const [greetingTime,setGreetingTime]=useState(()=>new Date());
 useEffect(()=>{const update=()=>setGreetingTime(new Date());const timer=window.setInterval(update,60000);window.addEventListener('focus',update);document.addEventListener('visibilitychange',update);return()=>{window.clearInterval(timer);window.removeEventListener('focus',update);document.removeEventListener('visibilitychange',update);};},[]);
 const [apiSession,setApiSession]=useState(null);
 const [noticeFeed,setNoticeFeed]=useState(null);
 const noticeUserId=apiSession?.user?.id;
 const notices=noticeFeed?.userId===noticeUserId?noticeFeed?.data:null;
 const [noticeError,setNoticeError]=useState('');
 const refreshNotices=async signal=>{
  if(!noticeUserId)return;
  const data=await api('/notices',{signal});
  if(!signal?.aborted){setNoticeFeed({userId:noticeUserId,data});setNoticeError('');}
 };
 useEffect(()=>{
  if(!noticeUserId){setNoticeFeed(null);return;}
  const controller=new AbortController();
  setNoticeError('');
  refreshNotices(controller.signal).catch(error=>{if(!controller.signal.aborted)setNoticeError(error.message);});
  return ()=>controller.abort();
 },[noticeUserId]);

 const [sessionPaused,setSessionPaused]=useState(false);
 useSqlRefresh(Boolean(noticeUserId)&&!sessionPaused,refreshNotices,error=>setNoticeError(error.message),15000,noticeUserId);
 const [adminDeleteTarget,setAdminDeleteTarget]=useState(null);
 const [sessionRestore,setSessionRestore]=useState(initialWorkspaceConnection);
 const retryWorkspace=()=>setSessionRestore(state=>beginWorkspaceRetry(state));
 const [openingWorkspace,setOpeningWorkspace]=useState(false);
 const [workspaceAttempt,setWorkspaceAttempt]=useState(0);
 const [workspaceLoad,setWorkspaceLoad]=useState({requests:'loading',directory:'loading'});
 const pendingRequestRoute=useRef(null);
 const restoreRequest=useRef(null);
 const [pendingAuth,setPendingAuth]=useState(null);
 const [pendingEnrollment,setPendingEnrollment]=useState(null);

 const [syncError,setSyncError]=useState('');
 const [switchUsers,setSwitchUsers]=useState([]);
 const [mockLogin,setMockLogin]=useState(false);
 const [loginOptions,setLoginOptions]=useState({localLogin:false,adLogin:true});
 useEffect(()=>{const controller=new AbortController();api('/auth/options',{signal:controller.signal}).then(async options=>{if(controller.signal.aborted)return;setMockLogin(Boolean(options.mockLogin));setLoginOptions({localLogin:options.localLogin!==false,adLogin:Boolean(options.adLogin)});if(options.mockLogin){const result=await api('/auth/mock-directory',{signal:controller.signal});if(!controller.signal.aborted)setSwitchUsers(result.users);}}).catch(()=>{});return()=>controller.abort();},[]);
 const [sqlCatalog,setSqlCatalog]=useState(null);
 const [sqlDetailRevision,setSqlDetailRevision]=useState(0);
 const [detailFailure,setDetailFailure]=useState(null);
 const clearSignedInState=()=>{
     setApiSession(null);setSyncError('');pendingRequestRoute.current=null;
     
     setProfileDetailsMode(null);setAccessEditorOpen(false);setSelected(null);setModal(false);setProfile(null);setUsers([]);setRequests([]);
     setSessionPaused(false);setAdminDeleteTarget(null);
 };
 const logout=async()=>{
   try {
     if(apiSession)await api('/auth/logout',{method:'POST',body:{},csrfToken:apiSession.csrfToken}).catch(error=>{if(error.status!==401)throw error;});
     clearSignedInState();
   } catch(error) {
     notify('Sign-out failed. Please try again.');
   }
 };
 useEffect(()=>{document.documentElement.style.colorScheme=dark?'dark':'light';document.body.style.backgroundColor=dark?'#0b1422':'#f8fafc';try{localStorage.setItem('uidmsTheme',dark?'dark':'light');}catch{}},[dark]);
 useEffect(()=>{if(profile&&active!==CHANGE_REQUEST&&(active!=='Notices'||notices)&&!navFor(profile.role,profile,notices?.canManage).includes(active)){setActive('Overview');setSelected(null);}},[profile?.role,profile?.canApproveRequests,profile?.canManageActing,active,notices?.canManage]);
 useEffect(()=>{if(!profile||pendingRequestRoute.current&&!selected&&active==='My requests')return;const path=selected?`/requests/${encodeURIComponent(selected.id)}`:(pagePaths[active]||'/');if(window.location.pathname!==path)window.history.pushState({uidms:true},'',path);},[active,selected,profile?.employeeId,workspaceLoad.requests]);
 useEffect(()=>{const handlePopState=()=>{const route=routeFromPath(window.location.pathname);pendingRequestRoute.current=workspaceLoad.requests!=='ready'?route.requestId:null;setActive(route.page);setSelected(route.requestId?requests.find(request=>request.id===route.requestId)||null:null);};window.addEventListener('popstate',handlePopState);return()=>window.removeEventListener('popstate',handlePopState);},[requests,workspaceLoad.requests]);
 const lastAuditNavigation=useRef('');
 useEffect(()=>{
  if(!apiSession?.user?.id){lastAuditNavigation.current='';return;}
  const key=apiSession.user.id+':'+active+':'+(selected?.sqlId||'');
  if(lastAuditNavigation.current===key)return;lastAuditNavigation.current=key;
  let retry,cancelled=false;
  const record=async attempt=>{
   try{
    await api('/activity',{method:'POST',csrfToken:apiSession.csrfToken,body:{page:selected?.sqlId?'Ticket details':active,...(selected?.sqlId?{ticketId:selected.sqlId}:{})}});
   }catch(error){
    if(cancelled)return;
    if(!attempt&&error.status>=500)retry=setTimeout(()=>record(1),2000);
    else console.warn('UIDMS activity could not be recorded.',error.code||'ACTIVITY_UNAVAILABLE');
   }
  };
  record(0);
  return()=>{cancelled=true;clearTimeout(retry);};
 },[apiSession?.user?.id,apiSession?.csrfToken,active,selected?.sqlId]);
 const workflowReturnPage=useRef('Overview');
 const toastTimer=useRef(null);
 const [toastKey,setToastKey]=useState(0);
 const [accessEditorOpen,setAccessEditorOpen]=useState(false);
 useEffect(()=>{if(active!=='Workflow studio')workflowReturnPage.current=active;},[active]);
 useEffect(()=>()=>window.clearTimeout(toastTimer.current),[]);
 const closeWorkflow=()=>{const previous=workflowReturnPage.current;setSelected(null);setActive(navFor(profile?.role,profile).includes(previous)?previous:'Overview');};
 const notify=message=>{window.clearTimeout(toastTimer.current);setToast(message);setToastKey(key=>key+1);toastTimer.current=window.setTimeout(()=>setToast(''),3200);};
 const role=profile?.role||'User';
 const scopedRequests=useMemo(()=>workspaceRequests(requests,{profile,page:active,search,sort}),[requests,profile,active,search,sort]);
 const isOperationsRole=operationsRoles.includes(role);
 const myRequests=requests.filter(request=>submittedByMe(request,profile));
 const myAccessCount=assignedAccessSystems(profile?.recordedAccess||profile?.access).length;
 const myPendingCount=myRequests.filter(request=>request.state==='Pending').length;
 const myInProgressCount=myRequests.filter(request=>['Employee review','In review','Query','Approved','IT processing','HO processing'].includes(request.state)).length;
 const operationCards=operationsMetrics(requests.filter(ticket=>canViewChange(ticket,profile)),profile);
 const selectedOperation=operationCards.find(card=>card.key===operationsMetric)||operationCards.find(card=>card.key==='mine')||operationCards[0];
 useEffect(()=>setOperationsMetric(null),[profile?.employeeId,profile?.role]);
 useEffect(()=>{
   if(active==='Overview'||active==='My requests'){
     setFilter('All');
     setSearch('');
   }
   if(active==='Overview')setOperationsMetric(null);
 },[active]);
 const personalQueryMode=isOperationsRole?(selectedOperation.key==='my-queries'?'mine':selectedOperation.key==='queries'?'received':null):null;
 const replyToPersonalQuery=(ticket,index,message)=>{replySqlQuery(ticket,message,index).catch(error=>notify(error.message));return false;};
 const pendingApprovalRequests=requests.filter(request=>awaitsApproval(request,profile));
 const pendingChangeCount=requests.filter(request=>awaitsChangeAction(request,profile)).length;
 const visible=scopedRequests.filter(request=>filter==='All'||(filter==='Awaiting me'?awaitsChangeAction(request,profile):request.state===filter));
 const submit=form=>{saveSqlRequest(form);};
 const submitChange=form=>{saveSqlMovement(form);};
 const action=(state,details={})=>{if(!selected?.sqlId)return false;const pending=runSqlAction(state,details);return ['Approved','Rejected','Query','Fulfilled'].includes(state)?pending:false;};
 const enterWorkspace=current=>{
  setActive('Overview');setSelected(null);setReplyTicketId(null);setModal(false);
  setEditingTicket(null);setChangeModal(null);setFinderProfile(null);setAccessProfile(null);
  setMenu(false);setProfileDetailsMode(null);setSearch('');setFilter('All');setSort('newest');
  window.history.replaceState({uidms:true},'', '/');
  setProfile(current);
 };
 const fetchDatabaseRequests=async signal=>{
  let page=1,total;
  const rows=[];
  do{
   const result=await api(`/requests?scope=visible&pageSize=100&page=${page++}`,{signal});
   total=result.total;
   rows.push(...result.items);
   if(!result.items.length)break;
  }while(rows.length<total);
  const {items:queries}=await api('/queries?pageSize=100',{signal});
  const threads=new Map();
  for(const row of [...queries].reverse()){
   const history=threads.get(row.RequestId)||[];
   history.push({id:row.Id,by:row.AuthorName,employeeId:row.AuthorEmployeeId,role:row.AuthorRole,message:row.Message,at:row.CreatedAt,closedAt:row.ResolvedAt,
    targetIds:[row.RecipientEmployeeId],targetNames:[row.RecipientName],responses:row.ResponseAt?[{employeeId:row.RecipientEmployeeId,response:row.Response,responseBy:row.RecipientName,responseAt:row.ResponseAt}]:[]});
   threads.set(row.RequestId,history);
  }
  return rows.map(row=>requestListItem(row,threads.get(row.id)||[]));
 };

 const sqlWrite=(path,method,body)=>api(path,{method,body,csrfToken:apiSession.csrfToken});
 const refreshSqlRequests=async id=>{
  const tickets=await fetchDatabaseRequests();
  setRequests(tickets);
  if(id){setSelected(tickets.find(ticket=>ticket.id===id)||null);setSqlDetailRevision(revision=>revision+1);}
 };
 const saveSqlRequest=async form=>{
  try{
   const payload=requestPayload(form,profile,sqlCatalog);
   const saved=editingTicket?await sqlWrite('/requests/'+editingTicket.sqlId,'PUT',{...payload,version:editingTicket.version}):await sqlWrite('/requests','POST',payload);
   await refreshSqlRequests(saved?.ticketNumber||editingTicket?.id);
   setModal(false);setEditingTicket(null);setActive('My requests');
   notify(editingTicket?'Your request has been updated.':'Your request has been submitted.');
  }catch(error){notify(error.message);}
 };
 const saveSqlMovement=async({ticket,change,employee,access,justification,reasons})=>{
  try{
   const getOrg=(kind,name)=>organizationId(sqlCatalog,kind,name);
   if(ticket){
    if(!access.confirmedCurrentAccess||access.validation||!Array.isArray(access.transferAccessSelection))throw new Error(access.validation||'Confirm the access required after transfer.');
    const items=access.transferAccessSelection.map(item=>({...item,reason:item.reason||justification}));
    await sqlWrite('/requests/'+ticket.sqlId+'/employee-review','POST',{version:ticket.version,justification,confirmedCurrentAccess:true,inventoryVersion:access.inventoryVersion,items,sessionPrinter:access.sessionPrinter,currentSessionPrinter:access.currentSessionPrinter});
    await refreshSqlRequests(ticket.id);
   }else{
    const current=users.find(user=>user.employeeId===employee?.employeeId);
    const error=validateChangeInitiation(change,profile,current);
    if(error)throw new Error(error);
    const branchId=getOrg('branch',current.branch),departmentId=getOrg('department',current.department);
    const destinationBranchId=getOrg('branch',change.toBranch),destinationDepartmentId=getOrg('department',change.toDepartment);
    const {id,employeeId,name,branch,department,access}=current;
    const created=await sqlWrite('/requests','POST',{typeCode:'movement',subjectUserId:id,branchId,departmentId,destinationBranchId,destinationDepartmentId,justification:change.justification,consent:true,items:[],
     people:[{employeeId,name,userId:id,branchId:destinationBranchId,departmentId:destinationDepartmentId}],
     details:{transferChange:{...change,employee:{employeeId,name,branch,department,access},stage:'employee'}}});
    await refreshSqlRequests(created.ticketNumber);
   }
   setChangeModal(null);setActive('My requests');notify('The employee changes have been saved.');
  }catch(error){notify(error.message);}
 };
 const deleteSqlRequest=async ticket=>{
  try{await sqlWrite('/requests/'+ticket.sqlId,'DELETE',{version:ticket.version});await refreshSqlRequests();setSelected(null);notify('Request cancelled.');}
  catch(error){notify(error.message);}
 };
 const replySqlQuery=async(ticket,message,index)=>{
  const latest=await api('/requests/'+ticket.sqlId);
  const queries=latest.queries.filter(query=>query.recipientId===profile.id&&!query.resolvedAt);
  const match=ticket.queryHistory?.[index];
  const row=match?.id?queries.find(query=>query.id===match.id):queries.find(query=>query.message===match?.message)||queries[0];
  if(!row)throw new Error('This query has already closed or is assigned to another employee.');
  await sqlWrite('/queries/'+row.id+'/reply','POST',{message,version:latest.version});
  await refreshSqlRequests(ticket.id);notify(ticketActionMessage('Responded'));
 };
 const runSqlAction=async(state,details)=>{
  const ticket=selected;
  try{
   const path='/requests/'+ticket.sqlId;let decisionLabel;
   if(state==='Responded')return await replySqlQuery(ticket,details.message);
   if(state==='Query'){
    if(details.targetIds?.length!==1)throw new Error('Choose one query recipient.');
    const participants=queryRecipientsFor(users,profile,ticket);
    let recipient=participants.find(user=>user.employeeId===details.targetIds[0]&&user.id);
    if(!recipient){const directory=await api('/users?search='+encodeURIComponent(details.targetIds[0]));recipient=directory.items.find(user=>user.employeeId===details.targetIds[0]);}
    if(!recipient)throw new Error('The recipient could not be found in the directory.');
    await sqlWrite(path+'/queries','POST',{recipientId:recipient.id,message:details.message,version:ticket.version});
   }else if(state==='Clearance updated'||['Approved','Rejected'].includes(state)){
    let version=ticket.version;
    if(state==='Clearance updated'||state==='Approved'&&profile.role==='HR'&&ticket.typeCode==='new-user'){
     if(!ticket.sqlPeople||details.hrChecks?.length!==ticket.sqlPeople.length)throw new Error('Load the ticket and complete the clearance fields for every employee.');
     const checks=details.hrChecks.map((check,index)=>({...normalizeHrCheck(check),personId:ticket.sqlPeople[index].id}));
     await sqlWrite(path+'/hr-clearance','PUT',{version,checks});
     version=(await api(path)).version;
    }
    if(state!=='Clearance updated'){const decision=await sqlWrite(path+'/decisions','POST',{version,decision:state==='Approved'?'approve':'reject',...(details.remark?.trim()?{remark:details.remark.trim()}:{})});decisionLabel=decision.decisionLabel;}
   }else if(state==='Transfer access reviewed'){
    await sqlWrite(path+'/it-access-review','POST',{version:ticket.version,...details});
   }else if(state==='Refresh drafts'){
    await sqlWrite(path+'/email-drafts/rebuild','POST',{version:ticket.version});
   }else if(state==='Email sent'){
    await sqlWrite(path+'/email-drafts/'+details.draftId+'/sent','POST',{confirmedSent:true,email:details.email});
   }else if(state==='Fulfilled'){
    const credentials=details.credentials.flatMap(row=>ticket.sqlItems?.filter(item=>item.system===row.system&&ticket.sqlPeople.some(person=>person.id===item.personId&&person.employeeId===row.employeeId)).slice(0,1).map(item=>({employeeId:row.employeeId,systemId:item.systemId,username:row.username,password:row.password}))||[]);
    await sqlWrite(path+'/complete','POST',{version:ticket.version,notes:details.remarks,confirmedProvisioned:true,credentials});
   }else{
    throw new Error('This action is not available for SQL-backed tickets.');

   }
   await refreshSqlRequests(ticket.id);notify(ticketActionMessage(state,decisionLabel));return true;
  }catch(error){notify(error.message);return false;}
 };
 useEffect(()=>{
  if(!apiSession||sessionPaused||!selected?.sqlId)return;
  const controller=new AbortController(),ticket=selected;
  setDetailFailure(null);
  api('/requests/'+ticket.sqlId,{signal:controller.signal}).then(async detail=>{
   const updated=requestFromDatabase(ticket,detail);
   if(hasPortalRole(profile,'IT','Admin','Super Admin')&&['Approved','IT processing','HO processing','Completed'].includes(detail.state)){
    const {items}=await api('/requests/'+ticket.sqlId+'/email-drafts',{signal:controller.signal}).catch(error=>{
     if(!controller.signal.aborted)notify(error.message);
     return {items:[]};
    });
    const allSent=items.length&&items.every(draft=>draft.sentAt);
    const last=allSent?[...items].sort((a,b)=>b.sentAt.localeCompare(a.sentAt))[0]:null;
    updated.fulfilment={...updated.fulfilment,emailDrafts:items,emailSentAt:last?.sentAt,emailSentBy:last?.sentBy};
   }
   setSelected(current=>!controller.signal.aborted&&current?.sqlId===ticket.sqlId&&current.version===ticket.version?updated:current);
  }).catch(error=>{if(!controller.signal.aborted){setDetailFailure({id:ticket.sqlId,message:error.message});notify(error.message);}});
  return()=>controller.abort();
 },[apiSession?.user?.id,sessionPaused,selected?.sqlId,selected?.version,selected?.reviewableByMe,profile?.role,sqlDetailRevision]);
 const refreshOrganization=async(signal)=>{
  const [catalog,directory,self]=await Promise.all([api('/lookups',{signal}),api('/users?pageSize=100',{signal}),api('/profile',{signal})]);
  if(signal?.aborted)return;
  setOrganizationRouting(catalog.organizations);
  setSqlCatalog(catalog);
  const own={...self.user,branch:catalog.organizations.find(row=>row.Id===self.user.branchId)?.Name||'',department:catalog.organizations.find(row=>row.Id===self.user.departmentId)?.Name||''};
  if(own){
   const scope=self;
   if(signal?.aborted)return;
   const access=accessInventory(scope,catalog);
   const recordedAccess=accessInventory(scope,catalog,true);
   const designation=catalog.organizations.find(row=>row.Id===own.designationId)?.Name||'';
   setProfile(current=>current?.id===own.id?{...current,...own,designation,access,recordedAccess}:current);
   setApiSession(session=>session?{...session,user:own}:session);
  }
  setUsers(current=>directory.items.map(user=>{
   const previous=current.find(item=>item.id===user.id);
   const designation=catalog.organizations.find(row=>row.Id===user.designationId)?.Name||'';
   return {...previous,...user,branch:catalog.organizations.find(row=>row.Id===user.branchId)?.Name||'',department:catalog.organizations.find(row=>row.Id===user.departmentId)?.Name||'',designation,systemId:user.employeeId,access:previous?.access||{}};
  }));
  setBranches(catalog.organizations.filter(row=>row.Kind==='branch').map(row=>row.Name));
  setDepartments(catalog.organizations.filter(row=>row.Kind==='department').map(row=>row.Name));
  setDesignations(catalog.organizations.filter(row=>row.Kind==='designation'&&!isAdminRoleDesignation(row.Name)).map(row=>row.Name));
  setMailingGroups(catalog.mailingGroups.map(row=>({address:row.Email,name:row.Name,members:row.IsMember?[profile.employeeId]:[]})));
 };
 const loadFullWorkspace=!['User directory','Reports'].includes(active);
 const workspaceReady=loadFullWorkspace&&workspaceLoad.requests==='ready'&&workspaceLoad.directory==='ready';
 useEffect(()=>{
  if(!apiSession?.user?.id||!sqlCatalog||!loadFullWorkspace)return;
  const controller=new AbortController();
  const {signal}=controller;
  const settle=(key,status)=>{if(!signal.aborted)setWorkspaceLoad(current=>({...current,[key]:status}));};
  setWorkspaceLoad({requests:'loading',directory:'loading'});
  fetchDatabaseRequests(signal).then(tickets=>{
   if(signal.aborted)return;
   setRequests(tickets);
   const pending=pendingRequestRoute.current;
   pendingRequestRoute.current=null;
   if(pending===routeFromPath(window.location.pathname).requestId&&pending)setSelected(tickets.find(ticket=>ticket.id===pending)||null);
   settle('requests','ready');
  }).catch(()=>settle('requests','error'));
  api('/users?pageSize=100',{signal}).then(async directory=>{
   const lookup=id=>sqlCatalog.organizations.find(row=>row.Id===id)?.Name||'';
   const visibleUsers=await Promise.all(directory.items.filter(user=>user.id!==apiSession.user.id).map(async user=>{
    const inventory=await api('/users/'+user.id+'/access',{signal});
    return {...user,systemId:user.employeeId,branch:lookup(user.branchId),department:lookup(user.departmentId),designation:lookup(user.designationId),access:accessInventory(inventory,sqlCatalog)};
   }));
   if(signal.aborted)return;
   setUsers([profile,...visibleUsers]);
   settle('directory','ready');
  }).catch(()=>settle('directory','error'));
  return ()=>controller.abort();
 },[apiSession?.user?.id,workspaceAttempt,loadFullWorkspace]);
 const refreshLive=async signal=>{
  const [tickets]=await Promise.all([fetchDatabaseRequests(signal),refreshOrganization(signal)]);
  if(signal?.aborted)return;
  setRequests(tickets);

  setSelected(current=>{
   if(!current?.sqlId)return current;
   const latest=tickets.find(ticket=>ticket.sqlId===current.sqlId);
   return !latest?null:latest.version===current.version&&latest.reviewableByMe===current.reviewableByMe?{...current,branch:latest.branch,department:latest.department}:latest;
  });
  setSyncError('');
 };
 useSqlRefresh(Boolean(apiSession)&&!sessionPaused&&workspaceReady,refreshLive,error=>setSyncError(error.status===401?'':'Could not refresh UIDMS data. Updates will retry automatically.'));
 const [notificationReadRevision,setNotificationReadRevision]=useState(0);
 const markConversationRead=async ticket=>{
  if(!ticket.sqlId)return;
  await sqlWrite('/notifications/requests/'+ticket.sqlId+'/conversation/read','POST',{version:ticket.version});
  setNotificationReadRevision(value=>value+1);
 };
 const openSqlNotification=async notification=>{
  try{
   const conversation=Boolean(notification.RequestId)&&/:(?: query response received| a query needs your response)\.$/i.test(notification.Message);
   if(!conversation&&!notification.ReadAt)await sqlWrite('/notifications/'+notification.Id+'/read','POST',{});
   if(!notification.RequestId)return;
   let target=requests.find(ticket=>ticket.sqlId===notification.RequestId);
   if(!target){const tickets=await fetchDatabaseRequests();setRequests(tickets);target=tickets.find(ticket=>ticket.sqlId===notification.RequestId);}
   if(!target)throw new Error('This request is no longer available to your account.');
   setReplyTicketId(conversation?target.id:null);setSelected(target);
  }catch(error){notify(error.message);throw error;}
 };
 const completeDatabaseSignIn=async(result,{restoring=false,isCurrent=()=>true,signal,beforeOpen}={})=>{
  setOpeningWorkspace(true);
  try{
   const [catalog,inventory,signature]=await Promise.all([
    api('/lookups',{signal}),api('/profile',{signal}),
    api('/profile/signature',{format:'blob',signal}).catch(error=>{if(error.status!==404||error.code!=='SIGNATURE_NOT_FOUND')throw error;return null;}),
   ]);
   const lookup=id=>catalog.organizations.find(row=>row.Id===id)?.Name||'';
   const user=inventory.user;
   const current={...user,systemId:user.employeeId,branch:lookup(user.branchId),department:lookup(user.departmentId),
    designation:lookup(user.designationId),access:accessInventory(inventory,catalog),recordedAccess:accessInventory(inventory,catalog,true)};
   if(signature)current.signature=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('Could not read your saved signature.'));reader.readAsDataURL(signature);});
   if(!isCurrent())return;
   if(beforeOpen)await beforeOpen();
   if(!isCurrent())return;
   setWorkspaceLoad({requests:'loading',directory:'loading'});
   if(restoring){
    const route=routeFromPath(window.location.pathname);
    pendingRequestRoute.current=route.requestId;
    setProfile(current);setActive(route.page);setSelected(null);
   }else enterWorkspace(current);
   setOrganizationRouting(catalog.organizations);
  setSqlCatalog(catalog);
   setMailingGroups(catalog.mailingGroups.map(row=>({address:row.Email,name:row.Name,members:row.IsMember?[result.user.employeeId]:[]})));
   setUsers([current]);
   setBranches(catalog.organizations.filter(row=>row.Kind==='branch').map(row=>row.Name));
   setDepartments(catalog.organizations.filter(row=>row.Kind==='department').map(row=>row.Name));
   setDesignations(catalog.organizations.filter(row=>row.Kind==='designation'&&!isAdminRoleDesignation(row.Name)).map(row=>row.Name));
   setApiSession(result);

  }catch(error){
   if(!restoring)await api('/auth/logout',{method:'POST',body:{},csrfToken:result.csrfToken}).catch(()=>{});
   throw error;
  }finally{if(isCurrent())setOpeningWorkspace(false);}
 };
 useEffect(()=>{
  if(sessionRestore.nextAttempt===null)return;
  const timer=setTimeout(retryWorkspace,Math.max(0,sessionRestore.nextAttempt-Date.now()));
  return()=>clearTimeout(timer);
 },[sessionRestore.nextAttempt]);
 useEffect(()=>{
  let current=true;
  const attempt=sessionRestore.attempt;
  // Reuse the session request during React StrictMode effect replay.
  if(restoreRequest.current?.attempt!==attempt){
   restoreRequest.current={attempt,pending:restorePortalSession(api,AbortSignal.timeout(12000))};
  }
  const connected=async()=>{
   if(!current||attempt===1)return;
   setSessionRestore(state=>({...state,phase:'connected'}));
   await new Promise(resolve=>setTimeout(resolve,500));
  };
  restoreRequest.current.pending.then(async result=>{
   if(!current)return;
   if(result)await completeDatabaseSignIn(result,{restoring:true,isCurrent:()=>current,signal:AbortSignal.timeout(12000),beforeOpen:connected});
   else await connected();
   if(current)setSessionRestore(state=>({...state,phase:'ready',nextAttempt:null}));
  }).catch(error=>{if(current)setSessionRestore(state=>workspaceConnectionFailed(state,error));});
  return()=>{current=false;};
 },[sessionRestore.attempt]);
 const signInWithDatabase=async(selected,password,provider='local')=>{
  const result=await startPortalLogin(api,selected.employeeId,password,provider);
  if(result.onboardingRequired){setPendingEnrollment(result);return '';}
  if(result.challenge){setPendingAuth(result);return '';}
  await completeDatabaseSignIn(result);
 };
 const saveProfile=async changes=>{
  const result=await sqlWrite('/profile','PATCH',changes);
  const designation=sqlCatalog.organizations.find(row=>row.Id===result.user.designationId)?.Name||'';
  setProfile(current=>({...current,...result.user,designation,...(changes.signatureBase64?{signature:`data:image/png;base64,${changes.signatureBase64}`}:{})}));
  try{await refreshOrganization();notify('Your profile has been updated.');}
  catch{notify('Profile saved. Refresh the page to load the latest access records.');}
 };
 if(!profile&&sessionRestore.phase!=='ready')return <SessionLoading dark={dark} loading={sessionRestore.phase==='opening'} connection={sessionRestore} onRetry={retryWorkspace}/>;
 if(!profile&&pendingEnrollment)return <ProfileOnboarding enrollment={pendingEnrollment} api={api} onCancel={()=>setPendingEnrollment(null)} onComplete={async result=>{if(result.challenge)setPendingAuth(result);else await completeDatabaseSignIn(result);setPendingEnrollment(null);}}/>;
 if(!profile)return <>{openingWorkspace&&<SessionLoading dark={dark} loading overlay/>}<Login users={switchUsers} dark={dark} onToggleTheme={()=>setDark(value=>!value)} onLogin={signInWithDatabase} passwordRequired mockLogin={mockLogin} loginOptions={loginOptions}/>{pendingAuth&&<LoginVerification challenge={pendingAuth} api={api} onCancel={()=>setPendingAuth(null)} onVerify={async code=>{const result=await verifyPortalMfa(api,pendingAuth.challenge,code);await completeDatabaseSignIn(result);setPendingAuth(null);}}/>}</>;

 const needsDirectory=active==='Admin settings'||active==='Overview'&&isOperationsRole;
 const needsRequests=Boolean(pendingRequestRoute.current)||['Overview','My requests','Approvals','My access','Create a request','Joiners & transfers',CHANGE_REQUEST].includes(active);
 const pageResources=[...(needsRequests?[workspaceLoad.requests]:[]),...(needsDirectory?[workspaceLoad.directory]:[])];
 const pageLoading=pageResources.includes('loading');
 const pageLoadError=pageResources.includes('error');
 const operationMetricRows=[['total','active','approved','closed','rejected'],['mine','it','coo','it-processing','ho-processing','hr'],['cito','queries','my-queries']];
 const nav=navFor(role,profile,notices?.canManage); const displayName=profile.name||'Rahim Ahmed'; const initials=displayName.split(' ').map(x=>x[0]).join('').slice(0,2).toUpperCase();
 return <div className={`app-shell ${dark?'theme-dark':''}${sidebarCollapsed?' sidebar-collapsed':''}`}><Sidebar catalog={sqlCatalog} onSaveProfile={saveProfile} onUpdateAccess={()=>{setSelected(null);setAccessProfile(null);setActive('My access');setAccessEditorOpen(true);}} pendingApprovalCount={pendingApprovalRequests.length} active={active} onNavigate={x=>{pendingRequestRoute.current=null;setAccessEditorOpen(false);if(x==='Reports')setReportInitialType('');setActive(x);setSelected(null);setAccessProfile(null);if(x==='Approvals'){setOperationsMetric(null);setSearch('');setFilter(pendingApprovalRequests.length?'Awaiting me':'All');}}} open={menu} onClose={()=>setMenu(false)} items={nav} profile={profile} onLogout={logout} onSaveSignature={async signature=>{await sqlWrite('/profile/signature','PUT',{base64:signature.split(',')[1]});setProfile(current=>({...current,signature}));notify('Your signature has been saved.');}}/><main className={active === 'Overview' && !selected ? 'content-shell overview-shell' : active === 'Create a request' && !selected ? 'content-shell request-centre-shell' : active === 'Approvals' && !selected ? 'content-shell approvals-shell' : active === 'Audit trail' && !selected ? 'content-shell audit-shell' : active === 'Notices' ? 'content-shell notices-shell' : active === 'Acting appointments' && !selected ? 'content-shell acting-shell' : active === 'User directory' && !selected ? 'content-shell user-directory-shell' : active === 'Approver assignments' && !selected ? 'content-shell approver-shell' : active === 'System Email Templates' && !selected ? 'content-shell email-templates-shell' : active === 'Workflow studio' && !selected ? 'content-shell workflow-studio-shell' : 'content-shell'}><header className="topbar"><button type="button" className="sidebar-collapse-toggle" aria-expanded={!sidebarCollapsed} aria-controls="workspace-navigation" aria-label={sidebarCollapsed?'Expand sidebar':'Collapse sidebar'} title={sidebarCollapsed?'Expand sidebar':'Collapse sidebar'} onClick={()=>setSidebarCollapsed(value=>!value)}><Icon name="chevron" size={16}/></button><div className="topbar-left"><button className="icon-button mobile-menu" onClick={()=>setMenu(true)} aria-label="Open navigation"><Icon name="menu"/></button><div className="breadcrumbs"><span>UIDMS</span><Icon name="chevron" size={14}/><strong>{selected?.id||requestTypeLabel(active)}</strong></div></div>{Boolean(notices?.items.length)&&<div className="topbar-notice" style={{'--notice-cycle':`${Math.max(60,Math.ceil(notices.items.reduce((length,item)=>length+item.Message.length+40,0)/4))}s`}}>
   <Icon name="info" size={16}/><strong>Notice</strong>
   <div className="notice-window" tabIndex={0} role="region" aria-label="Workspace notices">
    <span className="notice-track">
     <img className="notice-separator notice-bank-logo" src="/commercial-bank.png" alt=""/>
     {notices.items.map((item,index)=><React.Fragment key={item.Id}>
      {index>0&&<img className="notice-separator" src={uidmsLogo} alt=""/>}
      <span className={`notice-ticker-item notice-${item.Importance.toLowerCase()}`}><NoticeBadge importance={item.Importance}/><span>{item.Message}</span>{item.LinkUrl&&<a href={item.LinkUrl} target="_blank" rel="noopener noreferrer">Click here</a>}</span>
     </React.Fragment>)}
     <img className="notice-separator notice-bank-logo" src="/commercial-bank.png" alt=""/>
    </span>
   </div>
   <div className="notice-sweep" aria-hidden="true"><img src={uidmsLogo} alt=""/><img src={bankLogo} alt=""/></div>
  </div>}<div className="topbar-actions"><label className="global-search"><Icon name="search" size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search tickets, people, systems" aria-label="Search"/><kbd>⌘ K</kbd></label><span className="topbar-divider"/><button type="button" className="topbar-theme-switch" role="switch" aria-checked={dark} onClick={()=>setDark(value=>!value)} aria-label="Dark theme" title={dark?"Switch to light mode":"Switch to dark mode"}><span className="theme-switch-thumb"/><span className="theme-switch-sun"><Icon name="sun" size={15}/></span><span className="theme-switch-moon"><Icon name="moon" size={15}/></span></button><SessionTimeout session={apiSession} onTiming={timing=>setApiSession(current=>current?{...current,session:timing}:current)} onBlock={setSessionPaused} onSignOut={logout} onSignIn={clearSignedInState}/><NotificationCenter key={profile.id} userId={profile.id} enabled={Boolean(apiSession)&&!sessionPaused} onOpen={openSqlNotification} onAlert={notify} readRevision={notificationReadRevision}/><span className="topbar-system-id" title="System ID">{profile?.systemId||profile?.employeeId||'No ID'}</span><span className="role-chip" aria-label="Current role">{role}</span><div className="profile-menu-wrap" onPointerEnter={event=>{
  if(event.pointerType==='mouse')setProfileDetailsMode(mode=>mode??'hover');
 }} onPointerLeave={()=>setProfileDetailsMode(mode=>mode==='hover'?null:mode)} onKeyDown={event=>{
  if(event.key==='Escape'){
   event.currentTarget.querySelector('.topbar-profile-trigger').focus();
   setProfileDetailsMode(null);
  }
 }}><button type="button" className="topbar-profile-trigger" onClick={()=>setProfileDetailsMode(mode=>mode==='pinned'?null:'pinned')} aria-label={`Open profile for ${displayName}`} aria-expanded={Boolean(profileDetailsMode)} title="View your profile"><Avatar initials={initials} tone="navy"/></button>{profileDetailsMode&&<ProfileDetails profile={profile} onClose={()=>setProfileDetailsMode(null)} onTemplates={()=>{setSelected(null);setActive('System Email Templates');setProfileDetailsMode(null);}}/>}</div><button type="button" className="icon-button topbar-logout logout-door-button" aria-label="Log out" title="Log out" onClick={logout}><Icon name="exitDoor" size={19}/></button></div></header><div className="page-content" aria-busy={pageLoading}>
 {syncError&&<p role="status" className="fulfilment-note workspace-sync-error">{syncError}</p>}
  {active==='Notices'?(notices?.canManage?<NoticeWorkspace catalog={sqlCatalog} session={apiSession} canGrant={notices.canGrant} onChanged={()=>refreshNotices()}/>:noticeError?<p role="alert">{noticeError}</p>:<NoticeLoading/>):pageLoadError?<section className="panel directory-panel" role="alert"><p>Could not load the data for this page.</p><Button type="button" onClick={()=>{setWorkspaceLoad({requests:'loading',directory:'loading'});setWorkspaceAttempt(attempt=>attempt+1);}}>Retry loading</Button></section>:pageLoading?(active==='Overview'&&!selected?<OverviewLoading profile={profile} role={role} operations={isOperationsRole} personalQueryMode={personalQueryMode} metricRows={operationMetricRows.map(keys=>keys.filter(key=>operationCards.some(card=>card.key===key)).length)}/>:<PageLoading page={pendingRequestRoute.current?'Ticket details':active}/>):selected&&!canViewChange(selected,profile)?<section className="panel directory-panel"><p>This request is not available to your account.</p><Button onClick={()=>setSelected(null)}>Back to requests</Button></section>:selected?<TicketDetail mailingGroups={mailingGroups} onAdminDelete={canManageUsers(role)&&selected.sqlId?()=>setAdminDeleteTarget({kind:'request',id:selected.sqlId}):undefined} sqlWrite={sqlWrite} detailError={detailFailure?.id===selected.sqlId?detailFailure?.message:undefined} onRetryDetails={()=>setSqlDetailRevision(value=>value+1)} onConversationRead={markConversationRead} onConversationReply={replySqlQuery} ticket={selected} role={role} profile={profile} users={users} focusReply={replyTicketId===selected.id} onBack={()=>{setSelected(null);setReplyTicketId(null);}} onAction={action} onContinueChange={ticket=>setChangeModal(ticket)} delivery={canReceiveCredentials(selected,profile)?credentialVault[selected.id]:undefined} onEdit={ticket=>{setEditingTicket(ticket);setModal(true);}} onDelete={deleteSqlRequest}/>:active==='Overview'?<><div className="welcome-banner"><div><p className="eyebrow">{new Intl.DateTimeFormat('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric',timeZone:'Asia/Dhaka'}).format(greetingTime).toUpperCase()} <span className="live-dot"/> {role.toUpperCase()} WORKSPACE</p><h1>{timeGreeting(greetingTime)}, {displayName}</h1><p className="welcome-audit-note"><Icon name="clock" size={13}/>All decisions and queries are logged on each ticket.</p></div>{['IT','CITO'].includes(role)&&<OperationsFinder users={users} requests={requests.filter(request=>canViewChange(request,profile))} onViewAccess={setFinderProfile} onOpenRequest={setSelected}/>}<div className="banner-art" aria-hidden="true"><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-shield"><Icon name="users" size={28}/></div></div></div>{isOperationsRole?<div className="metrics-grid operations-metrics">{operationMetricRows.map((keys,index)=><div key={index} className="metrics-grid operations-metric-row" style={{'--metric-columns':keys.filter(key=>operationCards.some(card=>card.key===key)).length}}>{keys.map(key=>operationCards.find(card=>card.key===key)).filter(Boolean).map(card=><Metric key={card.key} label={card.label} value={card.value} note={card.note} icon={card.icon} tone={card.tone} selected={selectedOperation.key===card.key} onClick={()=>{setOperationsMetric(card.key);setFilter('All');setSearch('');}}/>)}</div>)}</div>:(<div className="metrics-grid"><Metric label="My active access" value={myAccessCount} note="Recorded systems and services" icon="grid" onClick={()=>setActive('My access')}/><Metric label={role==='User'?'Pending requests':'Awaiting my review'} value={role==='User'?myPendingCount:pendingApprovalRequests.length} note="Needs attention" icon="clock" tone="amber" onClick={()=>{setFilter('Pending');setActive(role==='User'?'My requests':'Approvals');}}/><Metric label="In progress" value={myInProgressCount} note="My requests under review or processing" icon="inbox" tone="violet" onClick={()=>setActive('My requests')}/><Metric label="Total requests created" value={myRequests.length} note="All requests you submitted" icon="check" tone="green" onClick={()=>setActive('My requests')}/></div>)}{!isOperationsRole&&(<section className="panel overview-request-panel"><SectionTitle eyebrow="QUICK REQUESTS" title="Start a request"><span className="dashboard-section-note">Choose a service to get started</span></SectionTitle><RequestTypeCards profile={profile} pendingChangeCount={pendingChangeCount} compact role={role} department={profile?.department} onContinue={(type,drive)=>{setRequestDrive(drive||null);if(type===CHANGE_REQUEST||type==='Branch transfer'){setSelected(null);setFilter(pendingChangeCount?'Awaiting me':'All');setSearch('');setActive(CHANGE_REQUEST);return;}setRequestType(type);setModal(true);}}/></section>)}<div className={`main-grid${personalQueryMode?' personal-query-grid':''}`}><OverviewRequestQueue key={`${profile.employeeId}:${operationsMetric}`} rows={isOperationsRole?selectedOperation.rows.filter(ticket=>`${ticket.id} ${ticket.name} ${requestTypeLabel(ticket.action)} ${ticket.system} ${ticket.branch}`.toLowerCase().includes(search.toLowerCase())):scopedRequests} filter={filter} onFilter={setFilter} search={search} onSearch={setSearch} eyebrow={role==='User'?'YOUR ACTIVITY':'WORK QUEUE'} title={isOperationsRole?selectedOperation.label:role==='User'?'Recent requests':'Requests needing attention'} onViewQueue={()=>{if(isOperationsRole){setOperationsMetric(selectedOperation.key);setFilter('All');setSearch('');}setActive(role==='User'?'My requests':'Approvals');}} renderRows={rows=>personalQueryMode?<PersonalQueryThreads rows={rows} mode={personalQueryMode} profile={profile} users={users} onOpen={setSelected} onReply={replyToPersonalQuery}/>:<RequestRows rows={rows} onOpen={setSelected}/>}/>{!personalQueryMode&&<aside className="right-rail"><QueryInbox requests={requests.filter(request=>canViewChange(request,profile))} profile={profile} onOpen={(ticket,reply=false)=>{setReplyTicketId(reply?ticket.id:null);setSelected(ticket);}}/></aside>}</div></>:active==='Approvals'?<ApprovalsPage key={filter==='Awaiting me'?'awaiting-me':'all-approvals'} initialRange={filter==='Awaiting me'||isOperationsRole&&operationsMetric?'All time':'Today'} rows={filter==='Awaiting me'?pendingApprovalRequests:isOperationsRole&&operationsMetric?selectedOperation.rows:scopedRequests} role={role} filter={filter==='Awaiting me'?'All':filter} onFilter={setFilter} renderRows={rows=>personalQueryMode?<PersonalQueryThreads rows={rows} mode={personalQueryMode} profile={profile} users={users} onOpen={setSelected} onReply={replyToPersonalQuery}/>:<RequestRows rows={rows} onOpen={setSelected}/>}/>:active==='My access'?<MyAccess catalog={sqlCatalog} editing={accessEditorOpen} onEditAccess={()=>setAccessEditorOpen(true)} onCancelEdit={()=>setAccessEditorOpen(false)} onSaveAccess={async changes=>{await saveProfile(changes);setAccessEditorOpen(false);}} requests={requests} profile={profile} onOpen={setSelected}/>:active==='Create a request'?<SystemAccessPage profile={profile} pendingChangeCount={pendingChangeCount} department={profile?.department} role={role} onContinue={(type,drive)=>{setRequestDrive(drive||null);if(type===CHANGE_REQUEST||type==='Branch transfer'){setSelected(null);setFilter(pendingChangeCount?'Awaiting me':'All');setSearch('');setActive(CHANGE_REQUEST);return;}setRequestType(type);setModal(true);}}/>:active==='User directory'?(accessProfile?<MyAccess profile={accessProfile} requests={accessProfile.directoryRequests} onOpen={setSelected} onBack={()=>setAccessProfile(null)} readOnly/>:<UserDirectory onBack={()=>{setAccessProfile(null);setActive('Overview');}} catalog={sqlCatalog} onViewAccess={setAccessProfile}/>):active==='System Email Templates'&&canManageTemplates(role,profile)?<SystemEmailWorkspace session={apiSession}/>:active==='Acting appointments'&&canUseActingAppointments(profile)?<ActingAssignments profile={profile} write={sqlWrite} onRefresh={refreshLive}/>:active==='Approver assignments'&&(canManageApprovers(role)||hasPortalRole(profile,'IT'))?<ApproverAssignments write={sqlWrite} onRefresh={refreshLive}/>:active==='Workflow studio'&&canManageUsers(role)?<DatabaseWorkflows onBack={closeWorkflow} catalog={sqlCatalog} write={sqlWrite} onRefresh={refreshLive} notify={notify} role={role}/>:active==='Admin settings'&&canManageUsers(role)?<DatabaseAdministration onViewSlaReport={code=>{setReportInitialType(code);setSelected(null);setActive('Reports');}} currentUserId={profile.id} users={users} catalog={sqlCatalog} write={sqlWrite} onRefresh={refreshOrganization} notify={notify} role={role}/>:active==='Reports'?<Reports initialType={reportInitialType} catalog={sqlCatalog} onOpen={setSelected}/>:active==='Audit trail'&&canManageUsers(role)?<DatabaseAudit/>:active==='Joiners & transfers'?<RequestsPage title="Joiners & transfers" rows={requests.filter(ticket=>['new-user','movement','branch-transfer'].includes(ticket.typeCode))} showCreate role={role} onOpen={setSelected} onRequest={()=>setChangeModal('new')} onFilter={setFilter} filter={filter} sort={sort} onSort={setSort} notify={notify}/>:<RequestsPage title={active} rows={active===CHANGE_REQUEST?visible.filter(isChangeRequest):visible} showCreate={active!==CHANGE_REQUEST||canRequestBranchTransfer(profile)} role={role} onOpen={setSelected} onRequest={()=>active===CHANGE_REQUEST?setChangeModal('new'):setRequestChooserOpen(true)} onFilter={setFilter} filter={filter} sort={sort} onSort={setSort} notify={notify}/> }
 </div><footer className="page-footer"><span>&copy; 2026 Information Technology Department, CBC Bangladesh. All rights reserved.</span><span><i/> CBC internal portal</span></footer></main>{requestChooserOpen&&<NewRequestModal profile={profile} pendingChangeCount={pendingChangeCount} department={profile?.department} role={role} onClose={()=>setRequestChooserOpen(false)} onContinue={(type,drive)=>{setRequestDrive(drive||null);setRequestChooserOpen(false);if(type===CHANGE_REQUEST||type==='Branch transfer'){setSelected(null);setFilter(pendingChangeCount?'Awaiting me':'All');setSearch('');setActive(CHANGE_REQUEST);return;}setEditingTicket(null);setRequestType(type);setModal(true);}}/>}{changeModal&&<TransferChangeModal key={changeModal.id||'new-change'} ticket={changeModal==='new'?null:changeModal} profile={profile} users={users} branches={branches} departments={departments} onClose={()=>setChangeModal(null)} onSubmit={submitChange}/ >}{modal&&<RequestModal catalog={sqlCatalog} key={editingTicket?.id||'new'} ticket={editingTicket} editable={Boolean(editingTicket)} onClose={()=>{setModal(false);setEditingTicket(null);}} onSubmit={submit} profile={profile} users={users} branches={branches} departments={departments} mailingGroups={mailingGroups} initialType={requestType} initialDrive={requestDrive}/ >}{finderProfile&&<div className="modal-scrim" role="presentation" onClick={()=>setFinderProfile(null)}><section className="request-modal finder-access-modal" role="dialog" aria-modal="true" aria-label={`Current access for ${finderProfile.name}`} onClick={event=>event.stopPropagation()}><header className="modal-header"><div><p className="eyebrow">CURRENT ACCESS</p><h2>{finderProfile.name}</h2><p className="modal-subtitle">{finderProfile.employeeId} / {finderProfile.department} / {finderProfile.branch}</p></div><button type="button" className="icon-button" onClick={()=>setFinderProfile(null)} aria-label="Close current access"><Icon name="close"/></button></header><MyAccess profile={users.find(user=>user.employeeId===finderProfile.employeeId)||finderProfile} readOnly/></section></div>}<>{adminDeleteTarget&&<AdminDeleteDialog {...adminDeleteTarget} write={sqlWrite} onClose={()=>setAdminDeleteTarget(null)} onDeleted={async()=>{setAdminDeleteTarget(null);setSelected(null);notify("Request deleted. Audit history retained.");await refreshLive();}}/>}</>{!selected&&<FloatingQueryChat key={profile.employeeId} profile={profile} requests={requests.filter(request=>canViewChange(request,profile))} onOpen={(ticket,reply=false)=>{setSelected(ticket);setReplyTicketId(null);if(reply)requestAnimationFrame(()=>setReplyTicketId(ticket.id));}}/>}{toast&&<div key={toastKey} className="toast" role="status" aria-live="polite" aria-atomic="true"><span><Icon name="check" size={17}/></span>{toast}</div>}</div>;
}

function RequestRows({rows,onOpen}) {
 return <div className="request-list"><div className="request-head"><span>REQUESTER / TICKET</span><span>SYSTEM & ROLE</span><span>SUBMITTED</span><span>STATUS</span><span/></div>{rows.length?rows.map(r=>{
  const [submitted,...detail]=requestSubmittedDate(r).split(', ');
  return <button className="request-row" key={r.id} onClick={()=>onOpen(r)}><span className="request-person"><Avatar initials={r.initials} tone="blue"/><span><strong>{r.name}</strong><small>{r.id}  |  {requestTypeLabel(r.action)}</small></span></span><span className="system-role"><strong>{r.system}</strong><small>{r.role}</small></span><span className="submitted"><strong>{submitted}</strong><small>{detail.join(', ')}</small></span><span className="status-cell"><Status>{requestStatusLabel(r)}</Status><small>{requestStageLabel(r)}</small></span><Icon name="chevron" size={16} className="row-chevron"/></button>;
 }):<div className="empty-state">No requests match these filters.</div>}</div>;
}
function RequestsPage({title,rows,role,onOpen,onRequest,onFilter,filter,sort,onSort,notify,showCreate=true}) {return <section className="panel directory-panel requests-paginated-page"><SectionTitle eyebrow={title==='Approvals'?'REVIEW QUEUE':'REQUEST MANAGEMENT'} title={requestTypeLabel(title)}>{showCreate&&<Button icon={title==='Approvals'?'check':'plus'} onClick={title==='Approvals'?()=>notify('Showing requests assigned to your role.'):onRequest}>{title==='Approvals'?'Bulk review':title===CHANGE_REQUEST?'Initiate transfer':'New request'}</Button>}</SectionTitle><p className="directory-intro">{title==='Approvals'?`Review, query or decide requests routed to ${role}. Decisions and remarks are recorded on the ticket.`:'Search and review tickets with their current approval owner and status.'}</p><div className="table-toolbar"><div className="tabs">{['All',...(title===CHANGE_REQUEST?['Awaiting me']:[]),'Pending','In review','Query','Approved'].map(t=><button key={t} className={filter===t?'selected':''} onClick={()=>onFilter(t)}>{t}</button>)}</div><label className="sort-control">Sort <select value={sort} onChange={e=>onSort(e.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="ticket">Ticket ID</option></select></label></div><RequestPagePagination rows={rows} resetKey={`${title}:${filter}:${sort}:${rows.map(row=>row.id).join(",")}`} renderRows={pageRows=><RequestRows rows={pageRows} onOpen={onOpen}/>}/></section>;}
const directoryPageSize=10;
async function loadDirectoryPages(path,filters,signal){
 const items=[];
 let page=1,total;
 do{
  const params=new URLSearchParams({...filters,page:String(page++),pageSize:'100'});
  const result=await api(path+'?'+params,{signal});
  items.push(...result.items);total=result.total;
  if(!result.items.length)break;
 }while(items.length<total);
 return items;
}
function useDirectoryPage(path,filters,enabled=true,withSummary=false){
 const query=new URLSearchParams(Object.entries(filters).filter(([,value])=>value&&value!=='All')).toString();
 const pageKey=path+'?'+query;
 const summaryParams=new URLSearchParams(query);
 summaryParams.delete('slaKind');summaryParams.delete('slaOutcome');summaryParams.delete('sort');
 const summaryKey=summaryParams.toString();
 const [position,setPosition]=useState({query:pageKey,page:1});
 const page=position.query===pageKey?position.page:1;
 const [result,setResult]=useState(null),[attempt,setAttempt]=useState(0);
 const summaryCache=useRef(null);
 const key=`${pageKey}:${page}:${attempt}`;
 useEffect(()=>{
  if(!enabled)return;
  const controller=new AbortController();
  setPosition(current=>current.query===pageKey?current:{query:pageKey,page:1});
  const params=new URLSearchParams(query);
  params.set('page',String(page));params.set('pageSize',String(directoryPageSize));
  if(withSummary&&summaryCache.current?.key!==summaryKey)params.set('summary','1');
  const timer=setTimeout(()=>{
   api(path+'?'+params,{signal:controller.signal})
    .then(data=>{
     if(controller.signal.aborted)return;
     if(data.summary)summaryCache.current={key:summaryKey,summary:data.summary};
     setResult({key,data});
    })
    .catch(error=>{if(!controller.signal.aborted)setResult({key,error:error.message});});
  },params.get('search')?250:0);
  return()=>{clearTimeout(timer);controller.abort();};
 },[enabled,key,path,withSummary,summaryKey]);
 return {page,summary:summaryCache.current?.key===summaryKey?summaryCache.current.summary:null,setPage:value=>setPosition({query:pageKey,page:value}),retry:()=>setAttempt(value=>value+1),...(result?.key===key?result:{})};
}
function DirectoryPager({list,label}){
 if(!list.data)return null;
 const total=list.data.total;
 const pages=Math.max(1,Math.ceil(total/directoryPageSize));
 return <nav className="queue-pagination directory-pagination" aria-label={label}>
  <span>{total?<>{Math.min(total,(list.page-1)*directoryPageSize+1)}&ndash;{Math.min(total,list.page*directoryPageSize)} of {total}</>:'0 results'}</span>
  <div className="directory-pagination-controls"><button type="button" aria-label="Previous page" disabled={list.page===1} onClick={()=>list.setPage(list.page-1)}><Icon name="chevron" className="queue-prev" size={14}/></button><span>Page {list.page} of {pages}</span><button type="button" aria-label="Next page" disabled={list.page>=pages} onClick={()=>list.setPage(list.page+1)}><Icon name="chevron" size={14}/></button></div>
 </nav>;
}
function DirectoryPageState({list,label}){
 return list.error?<p role="alert">{list.error} <Button type="button" variant="subtle" onClick={list.retry}>Retry</Button></p>:!list.data?<LoadingRows count={3} label={label}/>:null;
}
function UserDirectory({catalog,onViewAccess,onBack}) {
 const [directoryTab,setDirectoryTab]=useState('employees');
 const [viewingRole,setViewingRole]=useState(null);
 const [rolePage,setRolePage]=useState(1);
 const roleDialog=useRef(null);
 useEffect(()=>{
  const dialog=roleDialog.current;
  if(viewingRole&&dialog&&!dialog.open)dialog.showModal();
 },[viewingRole]);
 const directoryAction=useRef(null);
 const breakdownAction=useRef(null);
 useEffect(()=>()=>{directoryAction.current?.abort();breakdownAction.current?.abort();},[]);
 const [userSearch,setUserSearch]=useState('');
 const [accessSystemFilter,setAccessSystemFilter]=useState('All');const [accessRoleFilter,setAccessRoleFilter]=useState('All');const [accessBranchFilter,setAccessBranchFilter]=useState('All');const [accessDepartmentFilter,setAccessDepartmentFilter]=useState('All');
 const [breakdown,setBreakdown]=useState(null),[breakdownBusy,setBreakdownBusy]=useState(false),[breakdownError,setBreakdownError]=useState('');
 const users=breakdown||[];
 const loadBreakdown=async()=>{
  const controller=new AbortController();
  breakdownAction.current=controller;
  setBreakdownBusy(true);setBreakdownError('');
  try{
   const directory=await loadDirectoryPages('/users',{},controller.signal);
   const detailed=[];
   for(let index=0;index<directory.length;index+=8){
    detailed.push(...await Promise.all(directory.slice(index,index+8).map(async user=>({...user,access:accessInventory(await api('/users/'+user.id+'/access',{signal:controller.signal}),catalog)}))));
   }
   if(!controller.signal.aborted)setBreakdown(detailed);
  }catch(error){if(!controller.signal.aborted)setBreakdownError(error.message);}
  finally{if(!controller.signal.aborted)setBreakdownBusy(false);}
 };
 const [roleSummary,setRoleSummary]=useState(null),[summaryError,setSummaryError]=useState(''),[summaryAttempt,setSummaryAttempt]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();
  setSummaryError('');
  api('/users/role-counts',{signal:controller.signal})
   .then(data=>{if(!controller.signal.aborted)setRoleSummary(data.items);})
   .catch(error=>{if(!controller.signal.aborted)setSummaryError(error.message);});
  return()=>controller.abort();
 },[summaryAttempt]);
 const roleCounts=[...(roleSummary||[])].sort((a,b)=>roles.indexOf(a.Role)-roles.indexOf(b.Role));
 const totalUsers=roleCounts.reduce((sum,item)=>sum+item.Total,0);
 const accessGroups=new Map();users.forEach(user=>{const access=user.access||{};const recorded=new Set();Object.entries(access.systemRoles||{}).forEach(([system,levels])=>{const roleNames=Array.isArray(levels)&&levels.length?levels:['Assigned'];roleNames.forEach(level=>{const key=`${system}|||${level}`;recorded.add(system);if(!accessGroups.has(key))accessGroups.set(key,{system,role:level,users:[]});accessGroups.get(key).users.push(user);});});[...(access.enabledSystems||[]),...(access.otherAccess||[])].forEach(system=>{if(recorded.has(system))return;const key=`${system}|||Assigned`;if(!accessGroups.has(key))accessGroups.set(key,{system,role:'Assigned',users:[]});accessGroups.get(key).users.push(user);});});
 const accessRows=[...accessGroups.values()].filter(row=>row.system!=='Wi-Fi Access').sort((a,b)=>a.system.localeCompare(b.system)||a.role.localeCompare(b.role));const accessSystems=[...new Set(accessRows.map(row=>row.system))].sort();const accessRoles=[...new Set(accessRows.map(row=>row.role))].sort();const accessBranches=[...new Set(users.map(user=>user.branch).filter(Boolean))].sort();const accessDepartments=[...new Set(users.map(user=>user.department).filter(Boolean))].sort();const filteredAccess=accessRows.map(row=>({...row,users:row.users.filter(user=>(accessBranchFilter==='All'||user.branch===accessBranchFilter)&&(accessDepartmentFilter==='All'||user.department===accessDepartmentFilter))})).filter(row=>row.users.length>0&&(accessSystemFilter==='All'||row.system===accessSystemFilter)&&(accessRoleFilter==='All'||row.role===accessRoleFilter));const accessUserTotal=new Set(filteredAccess.flatMap(row=>row.users.map(user=>user.employeeId))).size;const accessAssignmentTotal=filteredAccess.reduce((total,row)=>total+row.users.length,0);
 const accessBySystem=new Map();
 for(const row of filteredAccess){
  if(!accessBySystem.has(row.system))accessBySystem.set(row.system,[]);
  accessBySystem.get(row.system).push(row);
 }
 const [employeeRole,setEmployeeRole]=useState('');
 const [employeeBranch,setEmployeeBranch]=useState(''),[employeeDepartment,setEmployeeDepartment]=useState('');
 const employeePage=useDirectoryPage('/users',{search:userSearch.trim(),role:employeeRole,branchId:employeeBranch,departmentId:employeeDepartment},directoryTab==='employees');
 const [openingUser,setOpeningUser]=useState(null),[accessError,setAccessError]=useState('');
 const viewUser=async user=>{
  const controller=new AbortController();
  directoryAction.current=controller;
  setOpeningUser(user.id);setAccessError('');
  try{
   const [inventory,tickets]=await Promise.all([
    api('/users/'+user.id+'/access',{signal:controller.signal}),
    loadDirectoryPages('/requests',{scope:'visible',requesterId:user.id},controller.signal)
   ]);
   if(!controller.signal.aborted)onViewAccess({...user,systemId:user.employeeId,designation:catalog.organizations.find(row=>row.Id===user.designationId)?.Name||'',access:accessInventory(inventory,catalog),directoryRequests:tickets.map(row=>requestListItem(row))});
  }catch(error){if(!controller.signal.aborted)setAccessError(error.message);}
  finally{if(!controller.signal.aborted)setOpeningUser(null);}
 };
 return <section className="panel directory-panel operations-directory"><SectionTitle eyebrow="SYSTEM-WIDE ACCESS" title="Users and requests"><Button type="button" variant="subtle" onClick={onBack}>Back to overview</Button></SectionTitle><p className="directory-intro">View user access records and search requests across the system. Employee ID and system ID are the same.</p><div className="directory-section-tabs" role="group" aria-label="User directory sections">
  <button type="button" aria-pressed={directoryTab==='employees'} onClick={()=>setDirectoryTab('employees')}><Icon name="users" size={17}/>User access records</button>
  <button type="button" aria-pressed={directoryTab==='breakdown'} onClick={()=>{setDirectoryTab('breakdown');if(!breakdown&&!breakdownBusy&&!breakdownError)loadBreakdown();}}><Icon name="grid" size={17}/>Users by system and access role</button>
  <button type="button" aria-pressed={directoryTab==='groups'} onClick={()=>setDirectoryTab('groups')}><Icon name="mail" size={17}/>Group List</button>
 </div>
 {directoryTab==='employees'&&<section className="operations-users directory-employees"><SectionTitle eyebrow="EMPLOYEE DIRECTORY" title="User access records"/>{summaryError?<p role="alert">{summaryError} <Button type="button" variant="subtle" onClick={()=>setSummaryAttempt(value=>value+1)}>Retry counts</Button></p>:
 <div className="role-count-summary" role="group" aria-label="Filter employee records by registered role">
  <button type="button" aria-pressed={!employeeRole} onClick={()=>{setEmployeeRole('');setDirectoryTab('employees');}}><small>Total users</small>{roleSummary?<strong>{totalUsers}</strong>:<span className="uidms-placeholder directory-count-placeholder" role="status" aria-label="Loading user counts"/>}</button>
  {roleCounts.map(item=><button type="button" key={item.Role} aria-pressed={employeeRole===item.Role} onClick={()=>{setEmployeeRole(item.Role);setDirectoryTab('employees');}}><small>{item.Role}</small><strong>{item.Total}</strong></button>)}
 </div>}<div className="table-toolbar"><label className="table-search"><Icon name="search" size={16}/><input value={userSearch} onChange={event=>setUserSearch(event.target.value)} placeholder="Search name, employee ID, role" aria-label="Search employees"/></label>
 <label className="directory-employee-filter">Branch<select value={employeeBranch} onChange={event=>setEmployeeBranch(event.target.value)}><option value="">All branches</option>{catalog.organizations.filter(row=>row.Kind==='branch').map(row=><option key={row.Id} value={row.Id}>{row.Name}</option>)}</select></label>
 <label className="directory-employee-filter">Department<select value={employeeDepartment} onChange={event=>setEmployeeDepartment(event.target.value)}><option value="">All departments</option>{catalog.organizations.filter(row=>row.Kind==='department').map(row=><option key={row.Id} value={row.Id}>{row.Name}</option>)}</select></label>
 </div><DirectoryPageState list={employeePage} label="Loading employees"/>{accessError&&<p role="alert">{accessError}</p>}<div className="operations-user-list">{employeePage.data?.items.map(user=><article className="operations-user-row" key={user.employeeId}><div><strong>{user.name}</strong><small>{user.employeeId} - {user.role} - {user.department} - {user.branch}</small></div><Button variant="subtle" disabled={Boolean(openingUser)} onClick={()=>viewUser(user)}>{openingUser===user.id?'Loading access?':'View current access'}</Button></article>)}{employeePage.data?.items.length===0&&<p>No matching employees.</p>}</div><DirectoryPager list={employeePage} label="Employee pages"/></section>}{directoryTab==='breakdown'&&<>{!breakdown&&<section className="operations-users directory-access-breakdown"><SectionTitle eyebrow="ACCESS BREAKDOWN" title="Users by system and access role"><Button type="button" variant="subtle" disabled={breakdownBusy} onClick={loadBreakdown}>{breakdownBusy?'Loading breakdown?':'Load access breakdown'}</Button></SectionTitle>{breakdownError&&<p role="alert">{breakdownError}</p>}</section>}{breakdown&&<section className="operations-users directory-access-breakdown"><SectionTitle eyebrow="ACCESS BREAKDOWN" title="Users by system and access role"/><p className="directory-intro">Counts show employees with each role or access assignment in each system.</p><div className="system-role-summary"><article><span className="breakdown-metric-icon"><Icon name="users" size={18}/></span><div><small>Unique users</small><strong>{accessUserTotal}</strong></div></article><article><span className="breakdown-metric-icon"><Icon name="grid" size={18}/></span><div><small>System role assignments</small><strong>{accessAssignmentTotal}</strong></div></article></div><div className="system-role-filters"><label>System<select value={accessSystemFilter} onChange={event=>setAccessSystemFilter(event.target.value)}><option>All</option>{accessSystems.map(system=><option key={system}>{system}</option>)}</select></label><label>Access role<select value={accessRoleFilter} onChange={event=>setAccessRoleFilter(event.target.value)}><option>All</option>{accessRoles.map(accessRole=><option key={accessRole}>{accessRole}</option>)}</select></label><label>Branch<select value={accessBranchFilter} onChange={event=>setAccessBranchFilter(event.target.value)}><option>All</option>{accessBranches.map(branch=><option key={branch}>{branch}</option>)}</select></label><label>Department<select value={accessDepartmentFilter} onChange={event=>setAccessDepartmentFilter(event.target.value)}><option>All</option>{accessDepartments.map(department=><option key={department}>{department}</option>)}</select></label></div><div className="directory-system-list">
  {[...accessBySystem].map(([system,assignments])=>{
   const userCount=new Set(assignments.flatMap(row=>row.users.map(user=>user.employeeId))).size;
   return <details className="directory-system" key={system}>
    <summary><Icon name="chevron" size={15}/><strong>{system}</strong><span>{assignments.length} {assignments.length===1?'role':'roles'} &middot; {userCount} {userCount===1?'user':'users'}</span></summary>
    <div className="directory-system-roles">
     {assignments.map(row=><section key={row.role} className="directory-system-role">
      <h3>{row.role} <span>{row.users.length}</span></h3>
      <button type="button" className="system-role-view" aria-haspopup="dialog" aria-label={`View users for ${system}, ${row.role}`} onClick={()=>{setRolePage(1);setViewingRole(row);}}>View users</button>
     </section>)}
    </div>
   </details>;
  })}
  {!accessBySystem.size&&<p className="directory-intro">No matching system access records.</p>}
 </div>
 {viewingRole&&<dialog ref={roleDialog} className="directory-role-dialog" aria-labelledby="directory-role-dialog-title" onClose={()=>setViewingRole(null)}>
  <header className="directory-role-dialog-heading">
   <div><p>{viewingRole.system} &middot; {viewingRole.role}</p><h2 id="directory-role-dialog-title">Assigned users ({viewingRole.users.length})</h2></div>
   <button type="button" className="icon-button" aria-label="Close assigned users" onClick={()=>roleDialog.current.close()}><Icon name="close" size={18}/></button>
  </header>
  <ul className="directory-role-dialog-users">{viewingRole.users.slice((rolePage-1)*directoryPageSize,rolePage*directoryPageSize).map(user=><li key={user.employeeId}><strong>{user.name}</strong><small>{[user.employeeId,user.role,user.department,user.branch].filter(Boolean).join(' \u00b7 ')}</small></li>)}</ul>
  {viewingRole.users.length>directoryPageSize&&<DirectoryPager list={{data:{total:viewingRole.users.length},page:rolePage,setPage:setRolePage}} label="Assigned user pages"/>}
 </dialog>}
 </section>}</>}
 {directoryTab==='groups'&&<AccessRosterReport kind="groups"/>}</section>;
}
function Reports({catalog,onOpen,initialType}){
 const [tab,setTab]=useState('requests');
 const [requestView,setRequestView]=useState('analytics');
 return <section className="report-page report-tabs-shell" aria-label="Reports and exports">
  <div className="directory-section-tabs report-section-tabs" role="group" aria-label="Report sections">
   <button type="button" aria-pressed={tab==='requests'} onClick={()=>setTab('requests')}><Icon name="inbox" size={17}/>User ID Requests</button>
   <button type="button" aria-pressed={tab==='access'} onClick={()=>setTab('access')}><Icon name="users" size={17}/>User Access</button>
  </div>
  {tab==='requests'&&<div className="access-report-switch" role="group" aria-label="User ID request reports">
   <button type="button" aria-pressed={requestView==='analytics'} onClick={()=>setRequestView('analytics')}>Request analytics</button>
   <button type="button" aria-pressed={requestView==='groups'} onClick={()=>setRequestView('groups')}>Group List</button>
  </div>}
  <div hidden={tab!=='requests'||requestView!=='analytics'}><RequestReports catalog={catalog} onOpen={onOpen} initialType={initialType} active={tab==='requests'&&requestView==='analytics'}/></div>
  {tab==='requests'&&requestView==='groups'&&<AccessRosterReport kind="groups"/>}
  {tab==='access'&&<SystemAccessReports systems={catalog.systems}/>}
 </section>;
}

const accessReportKinds=[
 ['systems','System access'],['groups','Mailing group list'],['deletion','Employee ID deletion list'],
 ['pending-email','Pending email users'],['pending-approval','Requests pending approval']
];

function AccessReportTable({rows,label}){
 return <>
  <DirectoryPageState list={rows} label={'Loading '+label.toLowerCase()}/>
  {rows.data&&<div className="report-records">
   <div className="report-table-wrap"><table className="report-table">
    <thead><tr>{rows.data.columns.map(([key,heading])=><th key={key} scope="col">{heading}</th>)}</tr></thead>
    <tbody>{rows.data.items.map((row,index)=><tr key={(rows.page-1)*directoryPageSize+index}>
     {rows.data.columns.map(([key])=><td key={key}>{key==='Serial'?(rows.page-1)*directoryPageSize+index+1:row[key]||'\u2014'}</td>)}
    </tr>)}</tbody>
   </table></div>
   {!rows.data.items.length&&<p className="empty-state">No records for this selection.</p>}
   <DirectoryPager list={rows} label={label+' pages'}/>
  </div>}
 </>;
}

function AccessRosterReport({kind}){
 const [search,setSearch]=useState('');
 const label=accessReportKinds.find(([value])=>value===kind)[1];
 const rows=useDirectoryPage('/reports/access-rosters/'+kind,{search:search.trim()});
 return <section className="panel directory-panel system-access-report access-roster-report">
  <SectionTitle eyebrow="ACCESS INVENTORY" title={label}/>
  <div className="access-roster-controls">
   <label>Search <input type="search" maxLength={100} value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search this list"/></label>
   <SystemAccessExport roster={kind} search={search.trim()}/>
  </div>
  <AccessReportTable rows={rows} label={label}/>
 </section>;
}

const accessTemplates=[['creation','New ID Creation'],['updates','User Role Update'],['deactivation','User Deactivation'],['delays','Delay in Process (SLA Breaches)']];
const accessPeriods=[['month','Monthly'],['quarter','Quarterly'],['half-year','Half-yearly'],['year','Yearly'],['previous-year','Previous year']];

function AccessReportTemplates(){
 const [template,setTemplate]=useState('creation'),[period,setPeriod]=useState('year'),[part,setPart]=useState(1);
 const [ticketSearch,setTicketSearch]=useState('');
 const currentYear=Number(new Intl.DateTimeFormat('en',{timeZone:'Asia/Dhaka',year:'numeric'}).format(new Date()));
 const [year,setYear]=useState(String(currentYear));
 const parts={month:Array.from({length:12},(_,index)=>new Intl.DateTimeFormat('en',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2000,index,1)))),
  quarter:['Q1 (Jan–Mar)','Q2 (Apr–Jun)','Q3 (Jul–Sep)','Q4 (Oct–Dec)'],'half-year':['January–June','July–December']}[period];
 const filters={period,year:period==='previous-year'?'':year,part:parts?part:'',search:ticketSearch.trim()};
 const validYear=period==='previous-year'||Number.isInteger(Number(year))&&Number(year)>=1900&&Number(year)<=currentYear;
 const rows=useDirectoryPage('/reports/access-templates/'+template,filters,validYear);
 const title=accessTemplates.find(([key])=>key===template)[1];
 return <section className="panel directory-panel system-access-report access-template-report">
  <SectionTitle title="Report Templates"/>
  <div className="access-report-switch" role="group" aria-label="Report template">
   {accessTemplates.map(([key,label])=><button type="button" key={key} aria-pressed={template===key} onClick={()=>setTemplate(key)}>{label}</button>)}
  </div>
  <div className="access-template-controls">
   <label>Ticket ID<input type="search" value={ticketSearch} onChange={event=>setTicketSearch(event.target.value)} maxLength={40} placeholder="Search by ticket ID"/></label>
   <label>Period<select value={period} onChange={event=>{setPeriod(event.target.value);setPart(1);}}>
    {accessPeriods.map(([value,label])=><option key={value} value={value}>{label}</option>)}
   </select></label>
   {period==='previous-year'?<span className="access-template-year">{currentYear-1}</span>:<label>Year<input type="number" min="1900" max={currentYear} step="1" value={year} onChange={event=>setYear(event.target.value)}/></label>}
   {parts&&<label>{period==='month'?'Month':period==='quarter'?'Quarter':'Half'}<select value={part} onChange={event=>setPart(Number(event.target.value))}>
    {parts.map((label,index)=><option key={label} value={index+1}>{label}</option>)}
   </select></label>}
   <SystemAccessExport key={template} template={template} periodFilters={filters} disabled={!validYear}/>
  </div>
  <p className="directory-intro">Periods use the request creation date. Dates show Dhaka time. HO Processed Time runs from the last processing email marked sent to ticket closure.</p>
  {validYear&&<AccessReportTable rows={rows} label={title}/>}
 </section>;
}

function SystemAccessReports({systems}){
 const [kind,setKind]=useState('systems'),[systemId,setSystemId]=useState('');
 const rows=useDirectoryPage('/reports/system-access',{systemId},kind==='systems');
 return <>
  <div className="access-report-switch" role="group" aria-label="User access report type">
   {accessReportKinds.map(([value,label])=><button type="button" key={value} aria-pressed={kind===value} onClick={()=>setKind(value)}>{label}</button>)}
   <button type="button" aria-pressed={kind==='templates'} onClick={()=>setKind('templates')}>Report Templates</button>
  </div>
  {kind==='systems'?<section className="panel directory-panel report-page system-access-report">
   <SectionTitle eyebrow="ACCESS INVENTORY" title="System users"/>
   <p className="directory-intro">Preview or export one system or all systems.</p>
   <SystemAccessExport systems={systems} selected={systemId} onSelect={setSystemId}/>
   <AccessReportTable rows={rows} label="System users"/>
  </section>:kind==='templates'?<AccessReportTemplates/>:<AccessRosterReport key={kind} kind={kind}/>}
 </>;
}

function RequestReports({catalog,onOpen,initialType,active}) {
 const [search,setSearch]=useState('');const [fromDate,setFromDate]=useState('');const [toDate,setToDate]=useState('');const [branchFilter,setBranchFilter]=useState('');const [departmentFilter,setDepartmentFilter]=useState('');const [systemFilter,setSystemFilter]=useState('');const [roleFilter,setRoleFilter]=useState('');const [sortBy,setSortBy]=useState('newest');
 const [requestType,setRequestType]=useState(initialType),[slaDrill,setSlaDrill]=useState(null);
 const recordsRef=useRef(null),scrollToResults=useRef(false);
 const drillIntoSla=(kind,outcome)=>{scrollToResults.current=true;setSlaDrill({kind,outcome});};
 const invalidRange=Boolean(fromDate&&toDate&&fromDate>toDate);
 const query={scope:'visible',includeReport:'1',search:search.trim(),from:fromDate,to:toDate,branchId:branchFilter,departmentId:departmentFilter,systemId:systemFilter,requestedRole:roleFilter,sort:sortBy,requestType,slaKind:slaDrill?.kind,slaOutcome:slaDrill?.outcome};
 const list=useDirectoryPage('/requests',query,active&&!invalidRange,true);
 useEffect(()=>{
  if(scrollToResults.current&&list.data){
   scrollToResults.current=false;
   recordsRef.current?.scrollIntoView({block:'start'});
  }
 },[slaDrill,list.data]);
 const departmentFor=request=>request.department||request.resetDetails?.department||request.newUserDetails?.department||request.transferDetails?.department||request.batchDetails?.people?.[0]?.department||'Unspecified';
 const systemRolesFor=request=>{if(request.reportAccess?.length)return request.reportAccess.map(entry=>({...entry,role:entry.role||'Requested access'}));const entries=[];const add=(system,role=request.role)=>{if(system&&!entries.some(entry=>entry.system===system&&entry.role===(role||'Requested access')))entries.push({system,role:role||'Requested access'});};const addPeople=people=>(people||[]).forEach(person=>(person.requestedSystems||person.systems||[]).forEach(item=>add(item.system,item.role)));addPeople(request.transferDetails?.people);addPeople(request.newUserDetails?.people);addPeople(request.batchDetails?.people);(request.resetDetails?.systems||[]).forEach(system=>add(system,request.role));(request.deactivationDetails?.systems||[]).forEach(system=>add(system,request.role));if(!entries.length)String(request.system||'').split(',').map(value=>value.trim()).filter(Boolean).forEach(system=>add(system,request.role));return entries;};
 const systems=catalog.systems;
 const branches=catalog.organizations.filter(row=>row.Kind==='branch');
 const departments=catalog.organizations.filter(row=>row.Kind==='department');
 const requestedRoles=[...new Set(['Requested access',...catalog.systemRoles.map(row=>row.Name)])].sort();
 const metrics=list.summary?formatReportSummary(list.summary):null;
 const visibleRows=list.data?.items.map(row=>requestListItem(row))||[];
 return <section className="panel directory-panel report-page"><SectionTitle eyebrow="INSIGHTS" title="Reports & exports"><SystemAccessExport requestFilters={query} disabled={!list.data||invalidRange}/></SectionTitle><p className="directory-intro">Search, filter, and inspect request activity by date, organization, system, and access role.</p><div className="report-workspace"><aside className="report-filter-panel" aria-labelledby="report-filters-title"><h3 id="report-filters-title">Filters &amp; sorting</h3><div className="report-filters"><label className="report-search">Search<input value={search} onChange={event=>setSearch(event.target.value)} type="search" maxLength={100} placeholder="Ticket, requester, or request type"/></label><label>From<input type="date" value={fromDate} onChange={event=>setFromDate(event.target.value)}/></label><label>To<input type="date" value={toDate} onChange={event=>setToDate(event.target.value)}/></label><label>Branch<select value={branchFilter} onChange={event=>setBranchFilter(event.target.value)}><option value="">All</option>{branches.map(value=><option key={value.Id} value={value.Id}>{value.Name}</option>)}</select></label><label>Department<select value={departmentFilter} onChange={event=>setDepartmentFilter(event.target.value)}><option value="">All</option>{departments.map(value=><option key={value.Id} value={value.Id}>{value.Name}</option>)}</select></label><label>System<select value={systemFilter} onChange={event=>setSystemFilter(event.target.value)}><option value="">All</option>{systems.map(value=><option key={value.Id} value={value.Id}>{value.Name}</option>)}</select></label><label>System role<select value={roleFilter} onChange={event=>setRoleFilter(event.target.value)}><option value="">All</option>{requestedRoles.map(value=><option key={value}>{value}</option>)}</select></label><label>Sort by<select value={sortBy} onChange={event=>setSortBy(event.target.value)}><option value="newest">Newest date</option><option value="oldest">Oldest date</option><option value="requester">Requester A-Z</option><option value="system">System A-Z</option><option value="role">Role A-Z</option></select></label>
  <label>Request type<select value={requestType} onChange={event=>setRequestType(event.target.value)}><option value="">All request types</option>{[...catalog.requestTypes,...(catalog.legacyRequestTypes||[])].map(type=><option key={type.Code} value={type.Code}>{type.Name}</option>)}</select></label>
  <button type="button" onClick={()=>{setSearch('');setFromDate('');setToDate('');setBranchFilter('');setDepartmentFilter('');setSystemFilter('');setRoleFilter('');setSortBy('newest');setRequestType('');setSlaDrill(null);scrollToResults.current=false;}}>Clear filters</button>
 </div></aside><div className="report-data">{invalidRange?<p className="directory-intro" role="alert">The end date must be on or after the start date.</p>:<>
 {!metrics&&<DirectoryPageState list={list} label="Updating report"/>}
 {metrics&&<><div className="metrics-grid report-metrics">
  <Metric label="Matching requests" value={metrics.total} note="Across the selected filters" icon="inbox"/>
  <Metric label="Average approval time" value={metrics.averageHours===null?'N/A':`${metrics.averageHours.toFixed(1)} h`} note={`${metrics.approvalCount} requests with a recorded final approval`} icon="clock" tone="green"/>
  <Metric label="Open queries" value={metrics.openQueries} note="Unresolved questions" icon="search" tone="amber"/>
  <Metric label="Completion rate" value={metrics.completionRate===null?'N/A':`${metrics.completionRate}%`} note={`${metrics.completed} of ${metrics.total} matching requests completed`} icon="check" tone="violet"/>
  <Metric label="Response SLA met" value={metrics.responseSla.rate===null?'N/A':`${metrics.responseSla.rate}%`} note={`${metrics.responseSla.met} of ${metrics.responseSla.measured} recorded responses within target`} icon="check" tone="green"/>
  <Metric label="Resolution SLA met" value={metrics.resolutionSla.rate===null?'N/A':`${metrics.resolutionSla.rate}%`} note={`${metrics.resolutionSla.met} of ${metrics.resolutionSla.measured} recorded resolutions within target`} icon="check" tone="green"/>
  <Metric label="Average first response" value={metrics.responseSla.averageHours===null?'N/A':`${metrics.responseSla.averageHours.toFixed(1)} h`} note={`${metrics.responseSla.overdue} unanswered and overdue`} icon="clock" tone="amber"/>
  <Metric label="Average resolution time" value={metrics.resolutionSla.averageHours===null?'N/A':`${metrics.resolutionSla.averageHours.toFixed(1)} h`} note={`${metrics.resolutionSla.overdue} unresolved and overdue`} icon="clock" tone="amber"/>
 </div>
 <ReportCharts metrics={metrics} onSlaSelect={drillIntoSla} selectedSla={slaDrill}/>
 <section ref={recordsRef} className="report-records"><SectionTitle eyebrow="REQUEST DATA" title={list.data?`Individual requests (${list.data.total})`:'Individual requests'}>{slaDrill&&<Button type="button" variant="subtle" onClick={()=>setSlaDrill(null)}>Clear SLA filter</Button>}</SectionTitle>
 {slaDrill&&<p className="report-sla-selection" role="status">{slaDrill.kind==='response'?'Response SLA':'Resolution SLA'} &middot; {slaDrill.outcome==='met'?'Within target':slaDrill.outcome==='missed'?'Missed target':slaDrill.outcome==='overdue'?'Overdue':'Waiting within target'}</p>}{list.data?<div className="report-table-wrap"><table className="report-table"><thead><tr><th>Request / requester</th><th>Date</th><th>Branch</th><th>Department</th><th>System</th><th>System role</th><th>Status</th><th>Response SLA</th><th>Resolution SLA</th></tr></thead><tbody>{visibleRows.map(request=><tr key={request.id} onClick={()=>onOpen(request)} tabIndex={0} onKeyDown={event=>event.key==='Enter'&&onOpen(request)}><td><strong>{request.id}</strong><small>{request.name} · {requestTypeLabel(request.action)}</small></td><td>{request.createdAt?new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'Asia/Dhaka'}).format(new Date(request.createdAt)):request.date}</td><td>{request.branch||'—'}</td><td>{departmentFor(request)}</td><td>{systemRolesFor(request).map(entry=>entry.system).join(', ')}</td><td>{systemRolesFor(request).map(entry=>entry.role).join(', ')}</td><td><Status>{requestStatusLabel(request)}</Status></td><td>{formatTicketSla(request.responseOutcome,request.responseSlaHours)}</td><td>{formatTicketSla(request.resolutionOutcome,request.resolutionSlaHours)}</td></tr>)}</tbody></table>{!visibleRows.length&&<p className="empty-state">No requests match these report filters.</p>}</div>:<DirectoryPageState list={list} label="Loading report requests"/>}<DirectoryPager list={list} label="Report request pages"/></section></>}</>}</div></div></section>;
}

