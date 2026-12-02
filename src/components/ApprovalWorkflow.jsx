import {approvalHistoryLabel} from './reviewActions.js';
import { isChangeRequest, canReviewChange } from './transferChangeWorkflow.js';
import { isNewUser, matchesNewUserApprover } from './newUserWorkflow.js';
import {isTicketClosed,isFullyApproved,processingStage} from './requestLifecycle.js';
import React from 'react';
import Icon from './Icon.jsx';
import '../approval-workflow.css';

const normalize=value=>String(value||'').toLowerCase().replace(/\s+(review|final approval)$/,'').trim();
const timestamp=value=>value?new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Dhaka',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(value)):'';
export default function ApprovalWorkflow({ ticket, flow, users }) {
  const savedSteps=Array.isArray(ticket.workflowSteps)?[...ticket.workflowSteps].sort((a,b)=>a.position-b.position):null;
  const firstStep=flow[1]==='Employee review'?2:1;
  const eventFor=(stage,index)=>savedSteps?savedSteps[index-firstStep]:(ticket.approvalHistory||[]).find(event=>normalize(event.stage)===normalize(stage)||normalize(event.role)===normalize(stage));
  const awaitingEmployee=ticket.state==='Employee review'||isChangeRequest(ticket)&&ticket.transferChange?.stage==='employee';
  const owner=(awaitingEmployee?'Employee review':ticket.assignedRole)||(ticket.state==='Query'?ticket.queryReturnRole:null);
  const closed=isTicketClosed(ticket);
  const rejectedIndex=flow.findIndex((stage,index)=>eventFor(stage,index)?.status==='Rejected');
  const approvalStages=flow.map((stage,index)=>{
    const event=eventFor(stage,index);
    const isOwner=event&&savedSteps?event.position===ticket.currentPosition:normalize(owner)===normalize(stage);
    const state=stage==='Requester'||stage==='Employee review'&&!awaitingEmployee?'done':event?.status==='Rejected'?'rejected':event?.status==='Approved'?'done':closed?'unrecorded':ticket.state==='Query'&&isOwner?'query':isOwner&&!isFullyApproved(ticket)&&ticket.state!=='Rejected'?'active':rejectedIndex>=0&&index>rejectedIndex?'stopped':'upcoming';
    const approver=stage==='Requester'?ticket.name:stage==='Employee review'?ticket.transferChange?.employee?.name:event?.by||event?.eligibleApprovers?.map(user=>user.name).join(', ')||event?.assignedName||users.find(user=>user.role===stage&&(isChangeRequest(ticket)&&['Branch manager','Department head'].includes(stage)?canReviewChange({...ticket,assignedRole:stage,transferChange:{...ticket.transferChange,stage:'approval'}},user):isNewUser(ticket)&&['Branch manager','Department head'].includes(stage)?matchesNewUserApprover(ticket.newUserDetails?.people?.[0],user):(stage!=='Branch manager'||user.branch===ticket.branch)))?.name;
    return {stage,event,state,approver:state==='unrecorded'?undefined:approver};
  });
  const approved=isFullyApproved(ticket);
  const stages=[...approvalStages,
    {stage:'IT fulfilment',state:closed?'done':approved?'active':ticket.state==='Rejected'?'stopped':'upcoming',approver:ticket.fulfilment?.emailSentBy||users.find(user=>user.role==='IT')?.name,event:ticket.fulfilment?.emailSentAt?{at:ticket.fulfilment.emailSentAt}:null},
    {stage:'Ticket closed',state:closed?'done':ticket.state==='Rejected'?'stopped':'upcoming',approver:ticket.fulfilment?.completedBy,event:closed?{at:ticket.fulfilment?.completedAt}:null},
  ];
  const completed=stages.filter(stage=>stage.state==='done').length;
  const total=stages.length;
  const progress=closed?100:completed/total*100;
  const current=stages.find(stage=>['active','query','rejected'].includes(stage.state));
  const label=closed?'Request completed - ticket closed':approved?'Approved - Processing':ticket.state==='Rejected'?'Request rejected':ticket.state==='Query'?'Awaiting query response':current?`Waiting for ${current.stage}`:'Awaiting approval';
  const labels={done:'Completed',rejected:'Rejected',query:'Query raised',active:'Awaiting approval',upcoming:'Upcoming',stopped:'Not reached',unrecorded:'No decision recorded'};
  return <section className={`approval-workflow${!closed&&ticket.state!=='Rejected'?' aw-live':''}`} aria-labelledby="approval-workflow-title">
    <header className="aw-header"><div><p>APPROVAL JOURNEY</p><h3 id="approval-workflow-title">Approval workflow</h3></div><span className={`aw-state aw-state-${ticket.state.toLowerCase().replace(' ','-')}`}><i/>{label}</span></header>
    <div className="aw-progress-meta"><span>{closed?'Request complete':`${completed} of ${total} stages complete`}</span><strong>{Math.round(progress)}%</strong></div>
    <div key={`progress-${ticket.id}`} className="aw-progress" role="progressbar" aria-label="Request progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}><span style={{width:`${progress}%`,'--aw-progress-duration':`${Math.max(600,completed*420)}ms`}}/></div>
    <ol key={ticket.id} className={`aw-stages${stages.length>8?' aw-stages-long':''}`} style={{'--aw-columns':stages.length}}>{stages.map(({stage,event,state,approver},index)=><li key={`${ticket.id}-${index}`} className={`aw-stage aw-${state}`} style={{'--aw-delay':`${Math.min(index*420,2200)}ms`}} aria-current={['active','query'].includes(state)?'step':undefined}>
      <div className="aw-track"><span className="aw-node">{state==='done'?<Icon name="check" size={18}/>:state==='rejected'?<Icon name="close" size={18}/>:state==='query'?<Icon name="mail" size={17}/>:state==='active'?<Icon name="clock" size={18}/>:String(index+1).padStart(2,'0')}</span>{index<stages.length-1&&<span className="aw-connector"><i/></span>}</div>
      <div className="aw-stage-copy"><span className="aw-stage-label">{stage==='Requester'?'Submitted':stage==='IT fulfilment'?'Processing':stage==='Ticket closed'?'Completed':stage}</span>{state!=='unrecorded'&&<strong>{approver||'Assigned by role'}</strong>}<span className="aw-stage-status">{stage==='IT fulfilment'&&state==='active'?processingStage(ticket):state==='done'&&event?.status==='Approved'?approvalHistoryLabel(ticket,event):labels[state]}</span><time dateTime={stage==='Requester'?ticket.createdAt:event?.at}>{timestamp(stage==='Requester'?ticket.createdAt:event?.at)||(['active','query'].includes(state)?'Action required':'—')}</time>{event?.remark&&<p className="aw-remark">{event.remark}</p>}</div>
    </li>)}</ol>
    {ticket.state==='Query'&&<div className="aw-query-note"><Icon name="mail" size={16}/><p>Approval is paused while <strong>{ticket.queryHistory?.at(-1)?.targetNames?.join(', ')||'the requested employees'}</strong> respond. It will return to <strong>{ticket.queryReturnRole||'the reviewer'}</strong>.</p></div>}
    {approved&&!closed&&<div className="aw-query-note"><Icon name="settings" size={16}/><p>Your request is approved. <strong>Processing.</strong> You will be notified here when completed.</p></div>}
    {closed&&<div className="aw-query-note"><Icon name="check" size={16}/><p>{isNewUser(ticket)?`IDs have been handed to ${ticket.custodian?.name||'the scoped manager or department head'} for custody. The ticket is closed.`:'IDs have been provided. This request is completed and the ticket is closed.'}</p></div>}
    {ticket.state==='Rejected'&&<div className="aw-query-note aw-rejected-note"><Icon name="close" size={16}/><p>This request was rejected. Later approval stages will not proceed.</p></div>}
  </section>;
}
