import React,{useEffect,useRef,useState} from 'react';
import {api} from './SystemEmailWorkspace.jsx';
import {Button} from './UI.jsx';

export default function SystemAccessExport({systems=[],selected,onSelect,roster,search,requestFilters,template,periodFilters,disabled=false}){
 const [format,setFormat]=useState('csv');
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const request=useRef(null);
 useEffect(()=>()=>request.current?.abort(),[]);
 const download=async event=>{
  event.preventDefault();
  if(request.current||disabled)return;
  const controller=new AbortController();
  request.current=controller;
  setBusy(true);setError('');
  try{
   const params=new URLSearchParams();
   if(requestFilters||template){
    for(const [key,value] of Object.entries(requestFilters||periodFilters))if(value)params.set(key,value);
   }else if(roster&&search)params.set('search',search);
   else if(selected)params.set('systemId',selected);
   if(roster||requestFilters||template)params.set('format',format);
   const path=template?`/reports/access-templates/${template}/export`:requestFilters?'/reports/requests/export':roster?`/reports/access-rosters/${roster}/export`:`/reports/system-access.${format}`;
   const blob=await api(path+(params.size?'?'+params:''),{format:'blob',signal:controller.signal});
   if(controller.signal.aborted)return;
   const name=template?`${template}-${Object.values(periodFilters).filter(Boolean).join('-')}`:requestFilters?'requests':roster||'access-'+(systems.find(system=>system.Id===selected)?.Name||'all-systems');
   const url=URL.createObjectURL(blob);
   const link=document.createElement('a');
   link.href=url;
   link.download=`uidms-${name.toLowerCase().replace(/[^a-z0-9]+/g,'-')}.${format}`;
   link.click();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(err){if(!controller.signal.aborted)setError(err.message);}
  finally{request.current=null;if(!controller.signal.aborted)setBusy(false);}
 };
 return <form className={`report-system-export${requestFilters||roster||template?' report-format-only':''}`} onSubmit={download}>
  {!roster&&!requestFilters&&!template&&<label>System<select value={selected} disabled={busy} onChange={event=>onSelect(event.target.value)}>
   <option value="">All systems</option>
   {systems.map(system=><option value={system.Id} key={system.Id}>{system.Name}</option>)}
  </select></label>}
  <label>Format<select value={format} disabled={busy} onChange={event=>setFormat(event.target.value)}><option value="csv">CSV</option><option value="xlsx">Excel (.xlsx)</option><option value="pdf">PDF</option></select></label>
  <Button type="submit" variant="subtle" icon="arrow" disabled={busy||disabled}>{busy?'Preparing...':'Download'}</Button>
  {error&&<p role="alert">{error}</p>}
 </form>;
}
