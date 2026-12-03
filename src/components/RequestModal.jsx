import {EgpAccessFields,egpTitle} from './EgpAccessFields.jsx';
import EmployeeDetails from './EmployeeDetails.jsx';
import { actionsByCode, requestSubmittedDate } from './databaseRequests.js';
import { validateNewUserRouting } from './newUserWorkflow.js';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icon.jsx';
import { captureSubmittedForm, restoreSubmittedForm } from './submittedForm.js';
import { transferPreviewDetails } from './transferPreview.js';
import BranchTransferFields from './BranchTransferFields.jsx';
import NewUserFields from './NewUserFields.jsx';
import BatchAccessFields from './BatchAccessFields.jsx';
import ManagedAdResetFields from './ManagedAdResetFields.jsx';
import ResetAccessFields from './ResetAccessFields.jsx';
import DeactivationFields from './DeactivationFields.jsx';
import SystemDeactivationFields from './SystemDeactivationFields.jsx';
import UpgradeAccessFields from './UpgradeAccessFields.jsx';
import EmailCreationFields from './EmailCreationFields.jsx';
import { isDeactivation, systemDeactivationSystems, deactivationScope } from './deactivationRequests.js';
import AutoForwardFields from './AutoForwardFields.jsx';
import MailingGroupFields from './MailingGroupFields.jsx';
import ExternalDeviceAccessFields from './ExternalDeviceAccessFields.jsx';
import { Button } from './UI.jsx';
import { canRequestIdDeletion, canRequestBranchTransfer } from './requestPermissions.js';
import { validateTransferAccess, validateBatchAccess } from './accessValidation.js';
import { validateUpgradeRequest } from './upgradePermissions.js';
import bankLogo from '../images-removebg-preview.png';

import {adResetForOthers,requiresBusinessJustification} from './resetPolicy.js';
import {driveOptionsForType,isDriveAccess,driveSystemForType} from './drivePolicy.js';
const requestTypes = ['New ID creation (on behalf)',egpTitle,'System ID creation (self-request)','Employee ID deactivation','System ID deactivation','ID reset / unlock','ID upgrade','Email creation','Mailing group change','Auto-forward change','IDrive access','N Drive access','External device email access'];

export default function RequestModal({ onClose, onSubmit, profile, catalog, users=[], branches=[], departments=[], mailingGroups=[], initialType='New ID creation (on behalf)', initialDrive=null, ticket=null, printOnOpen=false, embedded=false, editable=false }) {
  const actor=profile;
  const branchTransferAllowed=canRequestBranchTransfer(profile);
  ticket = restoreSubmittedForm(ticket);
  const readOnly = Boolean(ticket) && !editable;
  users = !editable && ticket?.submittedForm?.context?.users || users;
  const savedMailingGroups=!editable&&ticket?.submittedForm?.context?.mailingGroups;
  if(savedMailingGroups)mailingGroups=[...savedMailingGroups,...mailingGroups.filter(group=>!savedMailingGroups.some(saved=>saved.address===group.address))];
  if (ticket) {
    const snapshot = ticket.requesterProfile || {};
    const branch = snapshot.branch||profile?.branch||ticket.branch;
    const recordedBranch = [snapshot.branch,profile?.branch,ticket.branch].find(value=>value==='Head Office BD');
    profile = {
      ...profile, ...snapshot,
      name:snapshot.name||ticket.name||profile?.name,
      employeeId:snapshot.employeeId||ticket.requesterId||profile?.employeeId,
      designation:snapshot.designation||ticket.requesterDesignation||profile?.designation,
      branch:branch==='Head Office'&&recordedBranch?recordedBranch:branch,
      department:snapshot.department||profile?.department||ticket.department,
      signature:ticket.signature||snapshot.signature,
    };
  }
  const availableRequestTypes = requestTypes.filter(value => (value !== 'Branch transfer' || branchTransferAllowed) && (value !== 'Employee ID deactivation' || canRequestIdDeletion(profile?.department,profile)));
  const submittedType = ticket?.submittedForm?.data?.type || actionsByCode[ticket?.typeCode] || ticket?.action;
  const managedAdReset=Boolean(ticket?.resetDetails?.onBehalf||initialType===adResetForOthers);
  const [type] = useState((submittedType === 'New ID creation' ? 'System ID creation (self-request)' : submittedType) || (initialType===adResetForOthers?'ID reset / unlock':availableRequestTypes.includes(initialType) ? initialType : availableRequestTypes[0]));
  const [stage, setStage] = useState(readOnly ? 'signed' : 'edit');
  const [acknowledged, setAcknowledged] = useState(false);
  const [system, setSystem] = useState(ticket?.system || 'ICBS');
  const [justification, setJustification] = useState(ticket?.justification || '');
  const [transfer, setTransfer] = useState((ticket?.transferDetails ? transferPreviewDetails(ticket.transferDetails) : null) || (submittedType === 'New ID creation' && ticket.system ? {people:[{fullName:profile?.name||ticket.name,designation:profile?.designation||'',employeeId:ticket.requesterId||'',systemId:profile?.userId||ticket.requesterId||'',department:profile?.department||'',branch:ticket.branch||''}],newAccessSystems:{[ticket.system]:true},newAccess:{[ticket.system]:[ticket.role]},newAccessExtra:{[ticket.system]:{justification:ticket.justification}}} : {transferRequestType:'Existing ID Update'}));
  const [newUser, setNewUser] = useState(ticket?.newUserDetails || {});
  const [batch, setBatch] = useState(ticket?.batchDetails || {});
  const [selectedDrive]=useState(ticket?.batchDetails?.people?.[0]?.systems?.find(entry=>['IDrive','S Drive','N Drive'].includes(entry.system))?.system||initialDrive||'');
  const [drivePath,setDrivePath]=useState(ticket?.batchDetails?.people?.[0]?.systems?.find(entry=>['IDrive','S Drive'].includes(entry.system))?.drivePath||'');
  const [driveName, setDriveName] = useState(ticket?.batchDetails?.people?.[0]?.systems?.find(entry=>['N Drive','IDrive','S Drive'].includes(entry.system))?.driveName || '');
  const [reset, setReset] = useState(managedAdReset?{...ticket?.resetDetails,onBehalf:true,systems:['AD ID']}:{
    name:profile?.name||'',employeeId:profile?.employeeId||'',
    userId:profile?.systemId||profile?.userId||profile?.employeeId||'',
    email:profile?.email||'',...ticket?.resetDetails,
    designation:ticket?.resetDetails?.designation||profile?.designation,
    department:ticket?.resetDetails?.department||profile?.department,
    branch:ticket?.resetDetails?.branch==='Head Office'&&profile?.branch==='Head Office BD'&&
      (!ticket.resetDetails.employeeId||ticket.resetDetails.employeeId===profile.employeeId)
      ?profile.branch:ticket?.resetDetails?.branch||profile?.branch,
    systems:ticket?.resetDetails?.systems?.length?ticket.resetDetails.systems:
      [...new Set(ticket?.sqlItems?.length?ticket.sqlItems.map(item=>item.system):ticket?.system?.split(/,\s*/)||[])],
  });
  const [deactivation, setDeactivation] = useState(ticket?.deactivationDetails || {systems:[]});
  const [upgrade, setUpgrade] = useState(ticket?.upgradeDetails || {systems:[],roles:{}});
  const [emailCreation, setEmailCreation] = useState(ticket?.emailCreationDetails || {username:''});
  const [autoForward, setAutoForward] = useState({forwardFrom:ticket?.autoForwardDetails?.forwardFrom?.replace(/@combankbd\.com$/i,'')||''});
  const [mailingGroup, setMailingGroup] = useState(ticket?.mailingGroupDetails || {action:'',groupAddresses:[]});
  const [externalDevice, setExternalDevice] = useState(ticket?.externalDeviceDetails || {deviceModel:'',deviceNumber:'',serialNumber:''});
  const egpRequest=type===egpTitle;
  const [egp,setEgp]=useState(ticket?.egpDetails||{mode:'self',operation:'',role:'',nationalId:'',dateOfBirth:'',mobile:'',email:profile?.email||'',instructions:''});
  const [error, setError] = useState('');
  const formRef = useRef(null);
  const blockedFieldRef = useRef(null);
  const dismissError = () => {
    setError('');
    requestAnimationFrame(()=>{
      const field=blockedFieldRef.current;
      if (field?.isConnected) {
        for (let parent=field.parentElement;parent;parent=parent.parentElement) if(parent.tagName==='DETAILS') parent.open=true;
        field.focus();
      } else formRef.current?.querySelector('button[type=submit]')?.focus();
      blockedFieldRef.current=null;
    });
  };
  const previewRef = useRef(null);
  useEffect(() => { if (previewRef.current) previewRef.current.inert = stage !== 'edit'; }, [stage]);
  const officialForm = type === 'Branch transfer' || type === 'System ID creation (self-request)';
  const formTitle = managedAdReset?adResetForOthers:{'ID reset / unlock':'Unlock / Reset','ID upgrade':'ID Role Upgrade','Email creation':'Email Creation','Auto-forward change':'Email Auto-forwarding','Mailing group change':'Mailing Group Inclusion / Exclusion','New ID creation (on behalf)':'New AD request','Employee ID deactivation':'Employee ID Deactivation','System ID deactivation':'System ID Deactivation','IDrive access':selectedDrive==='S Drive'?'S Drive Access':'I Drive Access','N Drive access':'N Drive Access','External device email access':'External Device Email Access'}[type] || type;
  const signature = readOnly ? ticket.signature : profile?.signature;
  useEffect(() => {
    if (!readOnly || embedded) return;
    document.body.classList.add('approval-form-open');
    const timer = printOnOpen ? setTimeout(() => window.print(), 300) : null;
    return () => { clearTimeout(timer); document.body.classList.remove('approval-form-open'); };
  }, [readOnly, printOnOpen, embedded]);
  const forwardingEmail=actor?.email?.trim()||'';
  const forwardingSource=autoForward.forwardFrom.trim()?autoForward.forwardFrom.trim()+'@combankbd.com':'';
  const forwardingBlocked=type==='Auto-forward change'&&!readOnly&&!forwardingEmail;
  const existingEmail = type==='Email creation'&&!readOnly ? profile?.email?.trim()||'' : '';
  const driveAccess = isDriveAccess(type);
  const driveSystem = driveSystemForType(type,selectedDrive);
  const selfDrive = driveAccess && !readOnly;
  const requestedBatch = selfDrive ? {people:[{name:profile?.name||'',employeeId:profile?.employeeId||'',systemId:profile?.systemId||profile?.userId||profile?.employeeId||'',designation:profile?.designation||'',department:profile?.department||'',branch:profile?.branch||'',email:profile?.email||'',systems:[{system:driveSystem,role:'',driveName:driveName.trim(),...(type==='IDrive access'?{drivePath:drivePath.trim()}:{})}]}]} : batch;
  const requestData = { requesterProfile: profile, type, ...(egpRequest?{egpDetails:{...egp,mode:'self',employee:{name:profile?.name,employeeId:profile?.employeeId,branch:profile?.branch,department:profile?.department,designation:profile?.designation}}}:{}), system:egpRequest?egpTitle:driveAccess?driveSystem:system, justification, signature, transferDetails: officialForm ? {...transfer,people:transfer.people?.length?transfer.people:type==='System ID creation (self-request)'?[{fullName:profile?.name||'',designation:profile?.designation||'',employeeId:profile?.employeeId||'',systemId:profile?.systemId||profile?.userId||profile?.employeeId||'',department:profile?.department||'',branch:profile?.branch||'',email:profile?.email||''}]:[]} : null, newUserDetails: type === 'New ID creation (on behalf)' ? newUser : null, emailCreationDetails:type==='Email creation'?{...emailCreation,email:`${emailCreation.username}@combankbd.com`,name:profile?.name,designation:profile?.designation,employeeId:profile?.employeeId,department:profile?.department,branch:profile?.branch}:null, resetDetails: type === 'ID reset / unlock' ? reset : null, upgradeDetails:type==='ID upgrade'?{...upgrade,currentAccess:profile?.access?.systemRoles||{},currentEnabledSystems:profile?.access?.enabledSystems||[],currentOtherAccess:profile?.access?.otherAccess||[]}:null, externalDeviceDetails:type==='External device email access'?{...externalDevice,name:profile?.name,employeeId:profile?.employeeId||profile?.systemId,department:profile?.department,branch:profile?.branch,email:profile?.email}:null, deactivationDetails:isDeactivation(type)?{...deactivationScope(type,deactivation),designation:deactivation.designation||profile?.designation,email:deactivation.email||profile?.email,name:deactivation.name||profile?.name,employeeId:deactivation.employeeId||profile?.employeeId,userId:deactivation.userId||profile?.systemId||profile?.employeeId,department:deactivation.department||profile?.department,branch:deactivation.branch||profile?.branch}:null, autoForwardDetails:type==='Auto-forward change'?{forwardFrom:forwardingSource,forwardTo:forwardingEmail,profileEmail:forwardingEmail}:null, mailingGroupDetails:type==='Mailing group change'?{...mailingGroup,profileEmail:profile?.email,requesterName:profile?.name}:null, batchDetails: !egpRequest && !officialForm && type !== 'New ID creation (on behalf)' && type !== 'ID reset / unlock' && type!=='ID upgrade' && type!=='Email creation' && type!=='External device email access' && !isDeactivation(type) && type !== 'Auto-forward change' && type !== 'Mailing group change' ? requestedBatch : null };

  const payload = {...requestData,submittedForm:captureSubmittedForm(requestData,{
    users:users.filter(user=>user.employeeId===deactivation.employeeId||user.employeeId===profile?.employeeId),
    mailingGroups,
  })};

  const validateEgpEmployee = () => {
    if(!egp.systems?.length)return 'Select e-GP, A-Challan, or both.';
    const employee=requestData.egpDetails.employee;
    if(!employee)return 'Choose the employee this request is for.';
    if(!employee.branch||!employee.department||!employee.designation)return 'Branch, department, and designation are required in the employee profile.';
    if(!/^\d{10,17}$/.test(egp.nationalId.trim()))return 'Enter a National ID with 10 to 17 digits.';
    return '';
  };
  const validateSelectedAccess = () => egpRequest?validateEgpEmployee():driveAccess&&!driveName.trim() ? 'Enter the drive name to continue.' : type==='IDrive access'&&!drivePath.trim()?'Enter the drive path to continue.': officialForm ? validateTransferAccess(transfer,type==='System ID creation (self-request)'?catalog:undefined) : requestData.batchDetails ? validateBatchAccess(requestedBatch) : '';

  const handleSubmit = event => {
    event.preventDefault();
    if (readOnly || forwardingBlocked) return;
    if(type==='Auto-forward change'){
      const source=forwardingSource.toLowerCase();
      if(!/^[a-z0-9._%+-]+@combankbd\.com$/.test(source)){setError('Enter the source Commercial Bank email address.');return;}
      if(source===forwardingEmail.toLowerCase()){setError('The source must differ from your saved email address.');return;}
    }
    if (existingEmail) { setError('You already have an email address. Email creation is not available for your account.'); return; }
    if(type==='Branch transfer'&&!branchTransferAllowed){setError('Branch transfer requests are available only to IT and HR roles.');return;}
    const accessError = validateSelectedAccess();
    if (accessError) { setError(accessError); return; }
    if (type === 'ID upgrade') { const upgradeError = validateUpgradeRequest(upgrade, profile?.access); if (upgradeError) { setError(upgradeError); return; } }
    if (stage !== 'edit') return;
    if (type === 'Employee ID deactivation' && !canRequestIdDeletion(profile?.department,profile)) { setError('Employee ID deactivation requests are available only to HR and IT departments.'); return; }
    if (requiresBusinessJustification(type)&&!justification.trim()) { setError('Add a business justification to continue.'); return; }
    if (type === 'New ID creation (on behalf)') { const routingError=validateNewUserRouting(newUser); if(routingError){setError(routingError);return;} }
    if (type === 'New ID creation (on behalf)' && (newUser.people || []).some(person => !person.adId && !person.email)) { setError('Select AD ID, email, or both for every new user.'); return; }
    if (managedAdReset&&!reset.employeeId) {setError('Choose the employee whose AD account needs a reset or unlock.');return;}
    if (type === 'ID reset / unlock' && !reset.systems.length) { setError('Select at least one system to reset or unlock.'); return; }
    if (type === 'Mailing group change' && (!mailingGroup.action||!mailingGroup.groupAddresses?.length)) { setError('Choose an action and select at least one mailing group.'); return; }
    if (type === 'External device email access' && (!externalDevice.deviceModel.trim()||!externalDevice.deviceNumber.trim()||!externalDevice.serialNumber.trim())) { setError('Enter the device model, device number, and serial number.'); return; }
    if (type === 'System ID deactivation' && !(deactivation.systems||[]).length) { setError('Select at least one system ID to deactivate.'); return; }
    if (type === 'System ID deactivation') { const employee=users.find(user=>user.employeeId===(deactivation.employeeId||profile?.employeeId))||(!deactivation.employeeId||deactivation.employeeId===profile?.employeeId?profile:null); const allowed=systemDeactivationSystems; if (!employee || deactivation.systems.some(system=>!allowed.includes(system))) { setError('Select an employee and valid system IDs.'); return; } }
    const invalid = formRef.current?.querySelector(':invalid');
    if (invalid) {
      blockedFieldRef.current=invalid;
      const label=invalid.labels?.[0]?.textContent?.trim()||invalid.getAttribute('aria-label')||invalid.placeholder||'Required field';
      setError(`${label}: ${invalid.validationMessage}`);
      return;
    }
    setError('');
    setAcknowledged(false);
    setStage('preview');
  };

  const confirmSubmission = () => {
    if (!acknowledged || stage !== 'preview' || forwardingBlocked) return;
    if (existingEmail) { setError('You already have an email address. Email creation is not available for your account.'); setStage('edit'); return; }
    if(type==='Branch transfer'&&!branchTransferAllowed){setError('Branch transfer requests are available only to IT and HR roles.');setStage('edit');return;}
    const accessError = validateSelectedAccess();
    if (accessError) { setError(accessError); setStage('edit'); return; }
    if (type === 'ID upgrade') {
      const upgradeError = validateUpgradeRequest(upgrade, profile?.access);
      if (upgradeError) { setError(upgradeError); setStage('edit'); return; }
    }
    onSubmit({...payload, consent:{accepted:true, at:new Date().toISOString(), text:'I confirm the information is correct and consent to submitting this request with my saved electronic signature.'}});
  };

  const hasOwnRequesterCards = [egpTitle,'System ID creation (self-request)','ID reset / unlock','ID upgrade','Email creation','Auto-forward change','Mailing group change','External device email access'].includes(type);
  const hasStoredFields = Boolean(ticket && (ticket.submittedForm || [
    ticket.transferDetails,ticket.newUserDetails,ticket.batchDetails,ticket.resetDetails,
    ticket.upgradeDetails,ticket.emailCreationDetails,ticket.deactivationDetails,
    ticket.autoForwardDetails,ticket.mailingGroupDetails,ticket.externalDeviceDetails,ticket.egpDetails,
  ].some(Boolean)));
  const recordedItems = ticket?.sqlItems?.length?ticket.sqlItems:
    ticket?.system?[{system:ticket.system,role:ticket.role}]:[];
  const formContent = readOnly && !hasStoredFields && type!=='ID reset / unlock' ? <>
    <section className="requester-details-section"><h3>Requester Information</h3><EmployeeDetails profile={profile}/></section>
    <section className="requester-details-section"><h3>Requested access</h3>
      {recordedItems.length?<ul>{recordedItems.map((item,index)=><li key={item.id||index}>
        {[ticket.sqlPeople?.find(person=>person.id===item.personId)?.name,item.system,item.role,item.reason].filter(Boolean).join(' ? ')}
      </li>)}</ul>:<p>No systems recorded</p>}
    </section>
    {justification&&<section className="requester-details-section"><h3>Business justification / Remarks</h3><p>{justification}</p></section>}
  </> : <>
    {(!hasOwnRequesterCards||managedAdReset)&&<section className="requester-details-section"><h3>Requester Information</h3><EmployeeDetails profile={profile}/></section>}
    {egpRequest?<EgpAccessFields value={egp} onChange={setEgp} profile={profile} date={requestSubmittedDate(ticket||{createdAt:new Date()})} readOnly={readOnly||stage!=='edit'}/>:type === 'Branch transfer' || type === 'System ID creation (self-request)' ? <BranchTransferFields catalog={catalog} expandSections={stage!=='edit'} readOnly={readOnly} value={transfer} onChange={setTransfer} mode={type === 'Branch transfer' ? 'transfer' : 'self'} profile={{...profile,signature}}/> : type === 'New ID creation (on behalf)' ? <NewUserFields value={newUser} onChange={setNewUser} users={users} branches={branches} departments={departments}/> : type==='Email creation'?<EmailCreationFields existingEmail={existingEmail} profile={profile} value={emailCreation} onChange={setEmailCreation}/>:type==='Auto-forward change'?<AutoForwardFields profile={profile} value={readOnly?ticket.autoForwardDetails:stage!=='edit'?{forwardFrom:forwardingSource}:autoForward} destination={forwardingEmail} onChange={setAutoForward} readOnly={readOnly||stage!=='edit'} submitted={readOnly}/>:type==='Mailing group change'?<MailingGroupFields profile={profile} value={mailingGroup} onChange={setMailingGroup} mailingGroups={mailingGroups} readOnly={readOnly||stage!=='edit'}/>:type==='External device email access'?<ExternalDeviceAccessFields profile={profile} value={externalDevice} onChange={setExternalDevice}/>:type === 'ID reset / unlock' ? (managedAdReset?<ManagedAdResetFields value={reset} onChange={setReset} profile={actor} readOnly={readOnly||stage!=='edit'}/>:<ResetAccessFields value={reset} onChange={setReset} readOnly={readOnly}/>) : type === 'System ID deactivation' ? <SystemDeactivationFields value={deactivation} onChange={setDeactivation} profile={profile} users={users} readOnly={readOnly}/> : type === 'Employee ID deactivation' ? <DeactivationFields value={deactivation} onChange={setDeactivation} profile={profile}/> : type==='ID upgrade'?<UpgradeAccessFields value={upgrade} onChange={setUpgrade} profile={profile} readOnly={readOnly||stage!=='edit'}/>:driveAccess?<section className="requester-details-section"><h3>Requested access</h3><p>{driveOptionsForType(type).find(option=>option.system===driveSystem)?.label} access for {profile?.name||'the requester'}.</p><label className="field-label">Drive name<input className="drive-name-input" type="text" required maxLength={254} value={driveName} readOnly={readOnly||stage!=='edit'} onChange={event=>{setDriveName(event.target.value);setError('');}} placeholder="Enter the drive name"/></label>{type==='IDrive access'&&<label className="field-label">Drive path<input className="drive-name-input" type="text" required maxLength={500} value={drivePath} readOnly={readOnly||stage!=='edit'} onChange={event=>{setDrivePath(event.target.value);setError('');}} placeholder="Enter the network folder path"/></label>}</section>:<BatchAccessFields value={batch} onChange={setBatch}/>}
    {!officialForm&&stage==='signed'&&signature&&<div className="request-e-signature"><span>E-signed by {profile?.name||'User'}</span><img src={signature} alt={`Electronic signature of ${profile?.name||'user'}`}/></div>}
    {(requiresBusinessJustification(type)||readOnly&&justification)&&<label className="field-label print-business-justification">Business justification / Clarification / Remarks<textarea value={justification} onChange={event => {setJustification(event.target.value);setError('');}} placeholder="Explain the business need or provide clarification or remarks for this request." rows="3" required/></label>}
  </>;

  const formHeader = <header className="official-form-header request-official-header"><div className="official-form-brand"><div><strong>Commercial Bank of Ceylon PLC</strong><span>Bangladesh Operations</span></div><img src={bankLogo} alt="Commercial Bank of Ceylon"/></div><div className="official-form-heading"><div><h2>User ID Request Form - {formTitle}</h2><p>{egpRequest?'Complete the mandatory fields.':managedAdReset?'Choose an employee for AD unlock or reset. CITO approval is required.':requiresBusinessJustification(type)?'Complete all sections. Business justification is mandatory.':'Select the systems to reset or unlock. CITO approval is required.'}</p></div></div></header>;

  const modal = <div className={`modal-scrim request-form-scrim ${readOnly?'approval-form-scrim':''}`} onMouseDown={event => event.target === event.currentTarget && onClose()}><form ref={formRef} noValidate className={`request-modal transfer-modal ${readOnly?'approval-form-modal':''}`} role="dialog" aria-modal="true" aria-label={readOnly?'Preview Form':'Request form'} style={{position:'relative'}} onSubmit={handleSubmit}>
    {readOnly&&<div className="approval-form-toolbar"><strong>Preview Form - {ticket.id}</strong><div className="approval-form-toolbar-actions"><Button type="button" onClick={()=>window.print()}>Print</Button><button type="button" className="icon-button" onClick={onClose} aria-label="Close preview"><Icon name="close"/></button></div></div>}
    {!officialForm&&formHeader}
    {readOnly&&!ticket.submittedForm&&<section className="preview-ticket-record"><h3>Submitted request details</h3><dl>{[['Ticket',ticket.id],['Submitted by',profile?.name||ticket.name],['Employee ID',ticket.requesterId],['Department',profile?.department],['Branch',ticket.branch],['System',ticket.system],['Requested role',ticket.role],['Status',ticket.state]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value||'Not recorded'}</dd></div>)}</dl></section>}
    {!readOnly&&<button type="button" className="icon-button official-modal-close" style={{position:'absolute',top:12,right:12,zIndex:3}} onClick={onClose} aria-label="Close"><Icon name="close"/></button>}

    {stage==='preview'?createPortal(<div className="request-review-scrim"><section className="request-review-dialog" role="dialog" aria-modal="true" aria-labelledby="request-review-title"><header className="request-review-heading"><div><p className="eyebrow">FINAL CHECK</p><h2 id="request-review-title">Confirm request submission</h2><p>Review the full form below. Confirm your consent to submit this request with your electronic signature.</p></div><button type="button" className="icon-button" onClick={()=>{setStage('edit');setAcknowledged(false);}} aria-label="Close preview"><Icon name="close"/></button></header><div className="request-form-preview is-locked" tabIndex={0} role="region" aria-label="Scrollable form preview"><div ref={previewRef} aria-disabled="true">{!officialForm&&formHeader}{formContent}</div></div><footer className="request-review-footer"><label className="request-acknowledgement"><input type="checkbox" checked={acknowledged} onChange={event=>setAcknowledged(event.target.checked)}/><span>I confirm the information is correct and consent to submitting this request with my saved electronic signature.</span></label><div className="modal-actions"><Button type="button" variant="subtle" onClick={()=>{setStage('edit');setAcknowledged(false);}}>Cancel</Button><Button type="button" icon="check" disabled={!acknowledged} onClick={confirmSubmission}>{editable?'Confirm changes':'Confirm submission'}</Button></div></footer></section></div>, document.body):<div ref={previewRef} className={`request-form-preview ${stage==='signed'?'is-locked':''}`} aria-disabled={stage==='signed'}>{formContent}</div>}
    {error&&<p className="form-error" role="alert">{error}</p>}
    {stage==='edit'&&!existingEmail&&!forwardingBlocked&&<div className="request-flow-note"><Icon name="check" size={17}/><span>Submit request to review the full form and confirm your consent and signature.</span></div>}
    {!readOnly&&stage==='edit'&&<footer className="modal-actions request-sticky-actions"><Button type="button" variant="subtle" onClick={onClose}>Cancel</Button><Button type="submit" icon="arrow" disabled={Boolean(existingEmail)||forwardingBlocked}>{editable?'Save changes':'Submit request'}</Button></footer>}
  </form></div>;
  const missingJustification = error === 'Add a business justification to continue.';
  const validationPopup = error && !readOnly ? createPortal(<div className="validation-popup-scrim"><section className="validation-popup" role="alertdialog" aria-modal="true" aria-labelledby="validation-popup-title" aria-describedby="validation-popup-message" onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();dismissError();}if(event.key==='Tab'){const fields=[...event.currentTarget.querySelectorAll('textarea,button:not(:disabled)')];const first=fields[0];const last=fields.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}}}><span className="validation-popup-icon"><Icon name="idCard" size={25}/></span><p className="validation-popup-eyebrow">ACTION REQUIRED</p><h2 id="validation-popup-title">Please complete your request</h2><p id="validation-popup-message">{error}</p>{missingJustification&&<label className="validation-popup-field" htmlFor="validation-popup-justification">Business justification / Clarification / Remarks<textarea id="validation-popup-justification" autoFocus rows="4" value={justification} onChange={event=>setJustification(event.target.value)} placeholder="Explain the business need or provide clarification or remarks for this request."/></label>}<p className="validation-popup-help">{missingJustification?'Enter your justification here, then return to the form and submit again.':'Your request has not been submitted. Correct the item above, then submit again.'}</p><Button type="button" autoFocus={!missingJustification} disabled={missingJustification&&!justification.trim()} onClick={dismissError}>{missingJustification?'Save and return to form':'Back to form'}</Button></section></div>, document.body) : null;
  if(forwardingBlocked)return createPortal(<div className="validation-popup-scrim"><section className="validation-popup" role="alertdialog" aria-modal="true" aria-labelledby="auto-forward-email-title" aria-describedby="auto-forward-email-help" onKeyDown={event=>{if(event.key==='Escape')onClose();if(event.key==='Tab')event.preventDefault();}}>
   <span className="validation-popup-icon"><Icon name="mail" size={25}/></span>
   <h2 id="auto-forward-email-title">A saved email address is required to request auto-forwarding</h2>
   <p id="auto-forward-email-help">You don’t have an email address on record yet. If you already have one, add it in Edit Profile. Otherwise, submit an Email Creation request with a business justification first.</p>
   <Button type="button" autoFocus onClick={onClose}>Close</Button>
  </section></div>,document.body);
  if (embedded) return <section className="embedded-form-preview" aria-label="Submitted form details"><header className="submitted-form-details-heading"><p className="eyebrow">SUBMITTED REQUEST</p><h2>Form details</h2></header><div ref={previewRef} className="request-form-preview is-locked" aria-disabled="true">{!officialForm&&formHeader}{formContent}</div></section>;
  return <>{readOnly ? createPortal(modal, document.body) : modal}{validationPopup}</>;

}
