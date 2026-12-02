import {isAdminRoleDesignation} from './designations.js';
import React, { useEffect, useState } from 'react';
import {createPortal} from 'react-dom';
import Icon from './Icon.jsx';
import { Button } from './UI.jsx';
import { mockSignature } from './signature.js';
import {api} from './SystemEmailWorkspace.jsx';
import {profileUpdatePayload} from './profileEditing.js';
export default function ProfileSignatureModal({ profile, onClose, onSave, onSaveProfile, onUpdateAccess, catalog, databaseBacked=false }) {
  const [signature, setSignature] = useState(profile?.signature || (databaseBacked?'':mockSignature));
  const [error, setError] = useState('');
  const [busy,setBusy]=useState(false);
  const [loaded,setLoaded]=useState(!onSaveProfile);
  const [designationId,setDesignationId]=useState(profile?.designationId||'');
  const [email,setEmail]=useState(profile?.email||'');
  const [initialEmail,setInitialEmail]=useState(profile?.email||'');
  const [emailDomains,setEmailDomains]=useState(['combankbd.com']);
  const [version,setVersion]=useState(profile?.version||'');
  const [loadAttempt,setLoadAttempt]=useState(0);
  useEffect(()=>{
    if(!onSaveProfile)return;
    const controller=new AbortController();setLoaded(false);setError('');
    api('/profile',{signal:controller.signal}).then(result=>{
      if(controller.signal.aborted)return;
      setDesignationId(result.user.designationId||'');setVersion(result.user.version);
      setEmail(result.user.email||'');setInitialEmail(result.user.email||'');setEmailDomains(result.notificationEmailDomains||['combankbd.com']);
      setLoaded(true);
    }).catch(error=>{if(!controller.signal.aborted)setError(error.message);});
    return()=>controller.abort();
  },[profile?.id,loadAttempt]);
  const upload = event => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (databaseBacked&&(file.type!=='image/png'||file.size>262144)) {setError('Choose a PNG signature image no larger than 256 KB.');return;}
    if (!file.type.startsWith('image/')) { setError('Choose an image file for your signature.'); return; }
    const reader = new FileReader();
    reader.onload = () => { setSignature(String(reader.result)); setError(''); };
    reader.onerror = () => setError('Could not read this image. Please try another file.');
    reader.readAsDataURL(file);
  };
  const save=async event=>{
    event.preventDefault();if(busy||!loaded)return;
    setBusy(true);setError('');
    try{
      if(onSaveProfile)await onSaveProfile(profileUpdatePayload({designationId,version,email,initialEmail,signature,initialSignature:profile?.signature||''}));
      else await onSave(signature);
    }catch(error){setError(error.message);}finally{setBusy(false);}
  };
  const modal=<div className="modal-scrim profile-signature-scrim" onMouseDown={event => !busy&&event.target === event.currentTarget && onClose()}><form className={`profile-signature-modal ${onSaveProfile?'profile-editor-modal':''}`} role="dialog" aria-modal="true" aria-labelledby="signature-title" onSubmit={save}>
    <button type="button" className="icon-button profile-signature-close" disabled={busy} onClick={onClose} aria-label="Close"><Icon name="close"/></button>
    <p className="eyebrow">PROFILE</p><h2 id="signature-title">{onSaveProfile?'Edit profile':'Your e-signature'}</h2>
    {onSaveProfile&&<>
      <div className="profile-editor-identity"><strong>{profile.name}</strong><span>{profile.employeeId} · {profile.role}</span></div>
      {!loaded&&!error&&<p role="status">Loading your profile…</p>}
      {!loaded&&error&&<Button type="button" variant="subtle" onClick={()=>setLoadAttempt(value=>value+1)}>Reload profile</Button>}
      <fieldset className="profile-editor-fields" disabled={!loaded||busy}>
        <label className="field-label">Company email for notifications<input type="email" autoComplete="email" maxLength={254} value={email} placeholder={`your.name@${emailDomains[0]||'combankbd.com'}`} onChange={event=>setEmail(event.target.value)} aria-describedby="profile-email-help"/></label>
        <p id="profile-email-help" className="profile-email-help">UIDMS will send request, approval and query notifications to this company email address.</p>
        <label className="field-label">Designation<select value={designationId} onChange={event=>setDesignationId(event.target.value)}><option value="">Not specified</option>{designationId&&!isAdminRoleDesignation(profile.designation)&&!(catalog?.organizations||[]).some(row=>row.Id===designationId&&row.Kind==='designation')&&<option value={designationId}>{profile.designation||'Recorded designation'}</option>}{(catalog?.organizations||[]).filter(row=>row.Kind==='designation'&&!isAdminRoleDesignation(row.Name)).map(row=><option key={row.Id} value={row.Id}>{row.Name}</option>)}</select></label>
        {onUpdateAccess&&<section className="profile-editor-access">
          <h3>Previously enrolled access</h3>
          <Button type="button" icon="edit" onClick={onUpdateAccess}>Update your already enrolled access</Button>
        </section>}
      </fieldset>
      <h3 className="profile-editor-signature-title">E-signature</h3>
    </>}
    {signature&&<div className="signature-preview"><img src={signature} alt="Signature preview"/></div>}
    <label className="field-label">Upload signature image<input type="file" disabled={busy||!loaded} accept={databaseBacked?'image/png':'image/*'} onChange={upload}/></label>
    {!databaseBacked&&<button type="button" className="login-setup" onClick={() => {setSignature(mockSignature);setError('');}}>Use mock e-signature</button>}
    {error&&<p role="alert" className="form-error">{error}</p>}
    <div className="modal-actions"><Button type="button" disabled={busy} variant="subtle" onClick={onClose}>Cancel</Button><Button type="submit" disabled={busy||!loaded||(!onSaveProfile&&!signature)}>{busy?'Saving…':'Save to profile'}</Button></div>
  </form></div>;
  return typeof document==='undefined'?modal:createPortal(modal,document.body);
}
