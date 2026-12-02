import React from 'react';
import EmployeeDetails from './EmployeeDetails.jsx';
import '../egp-access.css';

export const egpTitle='e-GP / A-Challan ID';
export const egpOperations={create:'Create New',update:'Update Existing',delete:'Delete'};
const requiredMark=<span className="egp-required" aria-hidden="true"> *</span>;

export function EgpAccessFields({value,onChange,profile,date,readOnly=false}){
 const employee=(readOnly&&value.employee)||profile;
 const update=(key,next)=>onChange({...value,[key]:next});
 const emailDomain='@combankbd.com';
 const emailName=value.email?.toLowerCase().endsWith(emailDomain)?value.email.slice(0,-emailDomain.length):'';
 const options=[
  ['User ID type','operation',Object.entries(egpOperations)],
  ['User role','role',[['Maker','Maker'],['Checker','Checker']]],
 ];
 const fields=[
  ['National ID','nationalId','text',30,'numeric','Enter your NID number'],
  ['Date of birth (as per NID)','dateOfBirth','date',10],
  ['Mobile number','mobile','tel',30,'tel','01XXXXXXXXX'],
  ['Official email','email','email',254,'email','name@combankbd.com'],
 ];
 return <div className="egp-form">
  <dl className="egp-routing"><div><dt>To</dt><dd>CITO / Deputy CEO &amp; COO</dd></div><div><dt>Request date</dt><dd>{date}</dd></div></dl>
  <section className="egp-panel">
   <h3>Employee information</h3>
   {readOnly&&value.mode==='on-behalf'&&<p className="egp-mode">Requested on behalf of this employee.</p>}
   {employee&&<EmployeeDetails profile={employee}/>}
  </section>
  <section className="egp-panel">
   <h3>Access requested</h3>
   {readOnly?<dl className="egp-value"><dt>System</dt><dd>{value.systems?.join(' / ')||'Not recorded'}</dd></dl>:
    <fieldset className="egp-choices"><legend>System{requiredMark}</legend><div className="egp-choice-row">
     {['e-GP','A-Challan'].map(system=><label key={system}><input type="checkbox" checked={Boolean(value.systems?.includes(system))}
      onChange={event=>update('systems',event.target.checked?[...(value.systems||[]),system]:(value.systems||[]).filter(item=>item!==system))}/>{system}</label>)}
    </div></fieldset>}
   <div className="egp-access-options">
    {options.map(([label,key,choices])=>readOnly?<dl className="egp-value" key={key}><dt>{label}</dt><dd>{choices.find(([id])=>id===value[key])?.[1]||'Not recorded'}</dd></dl>:
     <fieldset className="egp-choices" key={key}><legend>{label}{requiredMark}</legend><div className="egp-choice-row">
      {choices.map(([id,name])=><label key={id}><input type="radio" name={`egp-${key}`} required checked={value[key]===id} aria-label={`${label}: ${name}`} onChange={()=>update(key,id)}/>{name}</label>)}
     </div></fieldset>)}
   </div>
  </section>
  <section className="egp-panel">
   <h3>Identity and contact details</h3>
   <div className="egp-contact-grid">
    {fields.map(([label,key,type,maxLength,inputMode,placeholder])=>readOnly?<dl className="egp-value" key={key}><dt>{label}</dt><dd>{value[key]||'Not recorded'}</dd></dl>:
     <label className="field-label" key={key}><span>{label}{requiredMark}</span>{key==='email'?<span className="egp-email-field">
      <input required type="text" inputMode="email" pattern={String.raw`[^@\s]+`} maxLength={64} placeholder="name" value={emailName}
       onChange={event=>update('email',event.target.value.replace(/@combankbd\.com$/i,'')+emailDomain)}/>
      <span>{emailDomain}</span>
     </span>:<input required type={type} maxLength={maxLength} inputMode={inputMode} placeholder={placeholder} value={value[key]||''} onChange={event=>update(key,event.target.value)}/>}</label>)}
   </div>
   {(!readOnly||value.instructions)&&<label className="field-label egp-instructions">Special instructions <span>(optional)</span>
    {readOnly?<span className="egp-instruction-value">{value.instructions}</span>:<textarea value={value.instructions||''} rows={3} maxLength={2000} onChange={event=>update('instructions',event.target.value)}/>}
   </label>}
  </section>
 </div>;
}
