import EmployeeDetails from './EmployeeDetails.jsx';
import React, { useState } from 'react';

export default function MailingGroupFields({profile,value,onChange,mailingGroups=[],readOnly=false}){
  const requester=<section className="auto-forward-section"><div className="auto-forward-section-heading"><h3>Requester Information</h3></div><EmployeeDetails profile={profile} showDesignation/></section>;
  if(readOnly){
    const action={Inclusion:'Add to mailing groups',Exclusion:'Remove from mailing groups'}[value.action];
    const addresses=value.groupAddresses||[];
    return <div className="mailing-group-fields">{requester}
      <section className="auto-forward-section">
        <div className="auto-forward-section-heading"><h3>Mailing Group Request</h3></div>
        <dl className="mailing-group-summary">
          <dt>Request action</dt><dd>{action||'No action recorded'}</dd>
          <dt>Selected groups ({addresses.length})</dt>
          <dd>{addresses.length?<ul>{addresses.map(address=>{
            const name=value.groupNames?.[address]||mailingGroups.find(group=>group.address.toLowerCase()===address.toLowerCase())?.name;
            return <li key={address}>{name&&name!==address&&<><strong>{name}</strong> · </>}{address}</li>;
          })}</ul>:'No groups recorded'}</dd>
        </dl>
      </section>
    </div>;
  }
  return <MailingGroupEditor requester={requester} profile={profile} value={value} onChange={onChange} mailingGroups={mailingGroups}/>;
}

function MailingGroupEditor({requester,profile,value,onChange,mailingGroups}){
  const [search,setSearch]=useState('');
  const [category,setCategory]=useState('All');
  const [groupName,setGroupName]=useState('All');
  const currentGroups=mailingGroups.filter(group=>(group.members||[]).includes(profile?.employeeId));
  const choices=value.action==='Exclusion'?currentGroups:mailingGroups;
  const categories=['Branch','Department'].filter(kind=>choices.some(group=>group.category===kind));
  const activeCategory=categories.includes(category)?category:'All';
  const displayName=group=>group.name||group.address.split('/')[0].trim();
  const byCategory=choices.filter(group=>activeCategory==='All'||group.category===activeCategory);
  const availableNames=[...new Set(byCategory.map(displayName))].sort();
  const normalize=value=>value.trim().toLowerCase().replace(/^#+\s*/,'');
  const term=normalize(search);
  const filteredChoices=byCategory.filter(group=>
    (groupName==='All'||displayName(group)===groupName)&&
    [displayName(group),group.address].some(value=>normalize(value).includes(term)));
  const selected=value.groupAddresses||[];
  const toggle=address=>{
    const groupAddresses=selected.includes(address)?selected.filter(item=>item!==address):[...selected,address];
    const groupNames=Object.fromEntries(groupAddresses.flatMap(email=>{
      const name=mailingGroups.find(group=>group.address===email)?.name||value.groupNames?.[email];
      return name?[[email,name]]:[];
    }));
    onChange({...value,groupAddresses,groupNames});
  };
  return <div className="mailing-group-fields">
    {requester}
    <section className="auto-forward-section"><div className="auto-forward-section-heading"><h3>Mailing Group Request</h3><p>Select one or more groups for the requested change.</p></div><fieldset className="mailing-group-action"><legend>Request action</legend><label><input type="radio" name="mailing-group-action" value="Inclusion" checked={value.action==='Inclusion'} onChange={()=>{onChange({...value,action:'Inclusion',groupAddresses:[]});setGroupName('All');}} required/> Add me to mailing group(s)</label><label><input type="radio" name="mailing-group-action" value="Exclusion" checked={value.action==='Exclusion'} onChange={()=>{onChange({...value,action:'Exclusion',groupAddresses:[]});setGroupName('All');}}/> Remove me from current group(s)</label></fieldset>{value.action&&<><div className="mailing-group-filters"><label>Search groups<input type="search" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search group name or email"/></label>{categories.length>0&&<label>Filter by<select value={activeCategory} onChange={event=>{setCategory(event.target.value);setGroupName('All');}}><option>All</option>{categories.map(kind=><option key={kind}>{kind}</option>)}</select></label>}<label>{activeCategory==='All'?'Group name':activeCategory}<select value={groupName} onChange={event=>setGroupName(event.target.value)}><option>All</option>{availableNames.map(name=><option key={name}>{name}</option>)}</select></label></div><p className="mailing-group-count">Showing {filteredChoices.length} of {choices.length} groups</p><section className="mailing-group-selected" aria-live="polite"><strong>Selected groups ({selected.length})</strong>{selected.length?<div>{selected.map(address=><button type="button" key={address} onClick={()=>toggle(address)} aria-label={`Remove ${address}`}>{address}<span aria-hidden="true"> ×</span></button>)}</div>:<small>No groups selected</small>}</section><div className="mailing-group-options" role="group" aria-label={value.action==='Exclusion'?'Current mailing groups':'Available mailing groups'}>{filteredChoices.map(group=><label key={group.address}><input type="checkbox" checked={selected.includes(group.address)} onChange={()=>toggle(group.address)}/><span>{group.name&&group.name!==group.address?<><strong>{group.name}</strong> · </>:null}{group.address}</span>{value.action==='Exclusion'&&<small>Current membership</small>}</label>)}{!filteredChoices.length&&<p>{choices.length?'No groups match these filters.':value.action==='Exclusion'?'You are not currently listed in any mailing groups.':'No mailing groups are configured yet. Contact an administrator.'}</p>}</div></>}</section>
  </div>;
}
