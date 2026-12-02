import React, {useEffect,useState} from 'react';
import EmployeeDetails from './EmployeeDetails.jsx';
import {Button} from './UI.jsx';
import {api} from './SystemEmailWorkspace.jsx';
import {managesResetEmployee} from './resetPolicy.js';
import '../managed-ad-reset.css';

export default function ManagedAdResetFields({value,onChange,profile,readOnly=false}){
 const [search,setSearch]=useState('');
 const [lookup,setLookup]=useState({term:''});
 const [employees,setEmployees]=useState([]);
 const [loading,setLoading]=useState(!readOnly);
 const [error,setError]=useState('');
 const employeeId=profile?.employeeId;
 const scopes=JSON.stringify(profile?.managedScopes||[]);
 useEffect(()=>{
  if(readOnly)return;
  const controller=new AbortController();
  setLoading(true);setError('');setEmployees([]);
  api('/users?pageSize=100&search='+encodeURIComponent(lookup.term),{signal:controller.signal}).then(({items})=>{
   if(!controller.signal.aborted)setEmployees(items.filter(employee=>managesResetEmployee({employeeId,managedScopes:JSON.parse(scopes)},employee)));
  }).catch(error=>{if(!controller.signal.aborted)setError(error.message);})
    .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
  return ()=>controller.abort();
 },[employeeId,scopes,readOnly,lookup]);
 const choose=employee=>{
  const target=employee?{employeeId:employee.employeeId,name:employee.name,branch:employee.branch,department:employee.department,email:employee.email||''}:{};
  onChange({...target,onBehalf:true,systems:['AD ID']});
 };
 const startSearch=()=>{
  const term=search.trim();
  if(term&&!loading)setLookup({term});
 };
 const clearSearch=()=>{
  setSearch('');
  setLookup({term:''});
 };
 return <section className="managed-ad-reset">
  <header><h3>Employee to reset or unlock</h3><span>AD ID</span></header>
  {!readOnly&&<>
   <div className="managed-ad-search">
    <label className="field-label">Search by employee ID or name<input type="search" value={search} maxLength={100}
      placeholder="Enter employee ID or name" onChange={event=>setSearch(event.target.value)}
      onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();startSearch();}}}/></label>
    <Button type="button" icon="search" disabled={!search.trim()||loading} onClick={startSearch}>Search</Button>
    {lookup.term&&<Button type="button" variant="subtle" onClick={clearSearch}>Clear search</Button>}
   </div>
   {lookup.term?<div className="managed-ad-matches">
    <h4>Results for &ldquo;{lookup.term}&rdquo;</h4>
    {!!employees.length&&<ul>{employees.map(employee=><li key={employee.id}>
     <button type="button" className="managed-ad-match" aria-pressed={value.employeeId===employee.employeeId} onClick={()=>choose(employee)}>
      <strong>{employee.name}</strong><span>{[employee.employeeId,employee.branch,employee.department].filter(Boolean).join(' / ')}</span>
      <b>{value.employeeId===employee.employeeId?'Selected':'Select'}</b>
     </button>
    </li>)}</ul>}
   </div>:<label className="field-label managed-ad-picker">Or choose an enrolled employee
    <select value={value.employeeId||''} disabled={loading} onChange={event=>choose(employees.find(item=>item.employeeId===event.target.value))}>
     <option value="">{loading?'Loading employees...':'Choose an employee'}</option>
     {value.employeeId&&!employees.some(employee=>employee.employeeId===value.employeeId)&&<option value={value.employeeId}>{value.name} ({value.employeeId})</option>}
     {employees.map(employee=><option key={employee.id} value={employee.employeeId}>{employee.name} ({employee.employeeId})</option>)}
    </select>
   </label>}
   {loading&&<p role="status">Loading employees...</p>}
   {error&&<p className="form-error" role="alert">{error}</p>}
   {!loading&&!error&&!employees.length&&<p role="status">{lookup.term?'No matching employees in your managed branch or department.':'No enrolled employees in your managed branch or department.'}</p>}
  </>}
  {value.employeeId&&<div className="managed-ad-selection"><h4>{readOnly?'Selected employee':'Employee selected for AD reset'}</h4><EmployeeDetails profile={value} showDesignation={Boolean(value.designation)}/></div>}
 </section>;
}
