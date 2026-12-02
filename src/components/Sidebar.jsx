import {isAdminRoleDesignation} from './designations.js';
import {requestTypeLabel} from './requestTitle.js';
import React from 'react';
import Icon from './Icon.jsx';
import ProfileSignatureModal from './ProfileSignatureModal.jsx';
import { useState } from 'react';
import bankLogo from '../images-removebg-preview.png';
import uidmsLogo from '../uidms-logo.png';

export default function Sidebar({ pendingApprovalCount=0, active, onNavigate, open, onClose, items = [], profile, onLogout, onSaveSignature, onSaveProfile, onUpdateAccess, catalog }) {
  const [signatureOpen,setSignatureOpen]=useState(false);
  const designation=profile?.designation?.trim();
  const adminRoleDesignation=isAdminRoleDesignation(designation);
  const profilePosition=[adminRoleDesignation?null:designation,profile?.department].filter(Boolean).join(' | ');
  const groups = [{ label: 'WORKSPACE', items: items.slice(0, 4) }, { label: 'MANAGEMENT', items: items.slice(4) }].filter(group => group.items.length);
  const iconFor = label => ({Overview:'grid',Notices:'bell','My requests':'inbox',Approvals:'check','Create a request':'plus','User directory':'users',Reports:'filter','Audit trail':'search','Acting appointments':'clock','Approver assignments':'userPlus','Workflow studio':'branch','Admin settings':'settings','Joiners & transfers':'users'})[label] || 'grid';
  return <><button className={`sidebar-scrim ${open ? 'visible' : ''}`} onClick={onClose} aria-label="Close navigation"/><aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
    <div className="sidebar-branding">
     <div className="sidebar-expanded-branding">
      <img className="sidebar-bank-logo" src={bankLogo} alt="Commercial Bank of Ceylon"/>
      <div className="brand">
        <span className="sidebar-uidms-logo" aria-hidden="true"><img src={uidmsLogo} alt=""/></span>
        <div className="sidebar-brand-copy"><strong><span>UIDMS</span></strong><small>User ID Management system</small></div>
        <button className="icon-button sidebar-close" onClick={onClose} aria-label="Close navigation"><Icon name="close"/></button>
      </div>
     </div>
     <div className="sidebar-compact-branding">
      <img className="sidebar-collapsed-logo" src="/commercial-bank.png" alt="Commercial Bank of Ceylon"/>
      <span className="sidebar-uidms-logo" role="img" aria-label="UIDMS"><img src={uidmsLogo} alt=""/></span>
     </div>
    </div>
    <nav id="workspace-navigation" aria-label="Workspace navigation">{groups.map(group => <div className="nav-group" key={group.label}><p className="nav-label">{group.label}</p>{group.items.map(label => <button key={label} aria-current={active===label?'page':undefined} className={`nav-item ${active === label ? 'active' : ''}`} title={label==='User directory'?'User/Request Directory':requestTypeLabel(label)} onClick={() => { onNavigate(label); onClose(); }}><Icon name={iconFor(label)}/><span>{label==='User directory'?'User/Request Directory':requestTypeLabel(label)}</span>{label==='Approvals'&&pendingApprovalCount>0&&<span className="nav-count nav-pending-count" aria-label={`${pendingApprovalCount} requests awaiting your approval`}>{pendingApprovalCount}</span>}</button>)}</div>)}</nav>
    <div className="sidebar-bottom"><div className="profile-row"><div className="avatar avatar-navy">{(profile?.name||'RA').split(' ').map(x=>x[0]).join('').slice(0,2)}</div><span><strong>{profile?.name||'Rahim Ahmed'}</strong><small className="sidebar-profile-role">{profile?.role||'User'}</small>{profilePosition&&<small title={profilePosition}>{profilePosition}</small>}</span><button className="icon-button" onClick={()=>setSignatureOpen(true)} aria-label="Edit profile" title="Edit profile"><Icon name="edit"/></button></div><button className="sidebar-logout-button logout-door-button" onClick={onLogout} aria-label="Sign out" title="Sign out"><Icon name="exitDoor" size={19}/><span>Sign Out</span></button>{signatureOpen&&<ProfileSignatureModal onUpdateAccess={()=>{setSignatureOpen(false);onClose?.();onUpdateAccess();}} catalog={catalog} onSaveProfile={onSaveProfile?async changes=>{await onSaveProfile(changes);setSignatureOpen(false);}:undefined} databaseBacked={Boolean(onSaveSignature||onSaveProfile)} profile={profile} onClose={()=>setSignatureOpen(false)} onSave={async signature=>{await onSaveSignature?.(signature);setSignatureOpen(false);}}/>}</div>
  </aside></>;
}
