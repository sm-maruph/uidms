import React,{useEffect,useState} from 'react';
import {api} from './SystemEmailWorkspace.jsx';

const roles=['Branch manager','Department head','IT','CITO','COO'];

export default function ActingResponsibilitySearch({onSelect,disabled,revision}){
 const [role,setRole]=useState(''),[search,setSearch]=useState(''),[page,setPage]=useState(1);
 const [results,setResults]=useState(null),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();
  setResults(null);setError('');
  const timer=setTimeout(()=>{
   const params=new URLSearchParams({page:String(page),search:search.trim(),...(role?{role}:{})});
   api('/acting-options?'+params,{signal:controller.signal})
    .then(result=>{if(!controller.signal.aborted)setResults(result);})
    .catch(err=>{if(!controller.signal.aborted)setError(err.message);});
  },search.trim()?250:0);
  return()=>{clearTimeout(timer);controller.abort();};
 },[role,search,page,retry,revision]);
 return <div className="acting-responsibility">
  <div className="acting-search-filters">
   <label>Search responsibilities<input type="search" maxLength={120} placeholder="Name, System ID, branch or department" value={search} onChange={event=>{setResults(null);setSearch(event.target.value);setPage(1);}}/></label>
   <label>Role<select value={role} onChange={event=>{setResults(null);setRole(event.target.value);setPage(1);}}><option value="">All roles</option>{roles.map(role=><option key={role}>{role}</option>)}</select></label>
  </div>
  {error?<div className="acting-search-status"><p role="alert">{error}</p><button type="button" className="button button-subtle" onClick={()=>setRetry(value=>value+1)}>Retry search</button></div>:!results?<p className="acting-help" role="status">Searching responsibilities…</p>:<>
   {results.items.length?<ul className="acting-options">{results.items.map(item=><li key={`${item.PrincipalId}:${item.Role}:${item.ScopeId||''}`}><button type="button" disabled={disabled} onClick={()=>onSelect(item)}><strong>{item.PrincipalName} <small>{item.EmployeeId}</small></strong><span>{item.ScopeId?`${item.Role} · ${item.Name}`:item.Role}</span></button></li>)}</ul>:<p className="acting-help" role="status">No responsibilities match this search.</p>}
   {(page>1||results.hasMore)&&<nav className="acting-options-pagination" aria-label="Responsibilities pages">
    <button type="button" className="button button-subtle" disabled={page===1} onClick={()=>{setResults(null);setPage(value=>value-1);}}>Previous</button>
    <span>Page {page}</span>
    <button type="button" className="button button-subtle" disabled={!results.hasMore} onClick={()=>{setResults(null);setPage(value=>value+1);}}>Next</button>
   </nav>}
  </>}
 </div>;
}
