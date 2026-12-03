import EmployeeDetails from './EmployeeDetails.jsx';
import React from 'react';

export default function AutoForwardFields({profile,value,destination,onChange,readOnly,submitted}){
 const from=submitted?value?.forwardFrom||value?.profileEmail||'':value?.forwardFrom||'';
 const to=submitted?value?.forwardTo||'':destination;
 const accountEmail=submitted?value?.profileEmail||profile?.email:destination;
 return <div className="auto-forward-fields">
  <section className="auto-forward-section"><div className="auto-forward-section-heading"><h3>Requester Information</h3><p>These details are filled from your profile.</p></div><EmployeeDetails profile={{...profile,email:accountEmail}} showDesignation/></section>
  <section className="auto-forward-section">
   <div className="auto-forward-section-heading"><h3>Forwarding Details</h3></div>
   {!submitted&&!to&&<p role="status">A saved email address is required to request auto-forwarding.</p>}
   <label className="auto-forward-destination">From email{readOnly?<input type="email" value={from} readOnly/>:<span className="auto-forward-address"><input type="text" value={from} onChange={event=>onChange({forwardFrom:event.target.value})} placeholder="name.surname" maxLength={64} required/><strong>@combankbd.com</strong></span>}</label>
   <label className="auto-forward-destination">To email<input type="email" value={to||''} readOnly placeholder="No email on file"/></label>
  </section>
 </div>;
}
