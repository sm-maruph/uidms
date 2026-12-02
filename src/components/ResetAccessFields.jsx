import EmployeeDetails from './EmployeeDetails.jsx';
import React from 'react';
import { formResetSystems } from './requestCatalog.js';

export default function ResetAccessFields({value,onChange,readOnly=false}) {
  const selected=value.systems||[];
  if(readOnly) return <div className="reset-access-fields">
    <h3>Requester Information</h3>
    <EmployeeDetails profile={value}/>
    <h3>Systems requested for unlock / reset</h3>
    {selected.length?<ul>{selected.map(system=><li key={system}>{system}</li>)}</ul>:<p>No systems recorded</p>}
  </div>;
  const toggle=system=>onChange({...value,systems:selected.includes(system)?selected.filter(item=>item!==system):[...selected,system]});
  return <div className="reset-access-fields"><p>Select the systems that need a reset or unlock. No role change is included in this request.</p><EmployeeDetails profile={value}/><div className="other-access-checks">{formResetSystems.map(system=><label key={system}><input type="checkbox" checked={selected.includes(system)} onChange={()=>toggle(system)}/>{system}</label>)}</div></div>;
}
