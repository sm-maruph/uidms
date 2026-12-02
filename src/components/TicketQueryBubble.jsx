import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import Icon from './Icon.jsx';
import {Button} from './UI.jsx';
import {queriesForUser} from './queryInbox.js';
import '../floating-query-chat.css';
import '../ticket-query-bubble.css';

const time=new Intl.DateTimeFormat('en-BD',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Dhaka'});

export default function TicketQueryBubble({ticket,profile,onReply,onRead,autoOpen=false}){
 const [open,setOpen]=useState(autoOpen),[message,setMessage]=useState('');
 const [busy,setBusy]=useState(false),[replyError,setReplyError]=useState(''),[readError,setReadError]=useState('');
 const [readAttempt,setReadAttempt]=useState(0);
 const trigger=useRef(null),closeButton=useRef(null),history=useRef(null);
 const read=useRef(onRead);
 read.current=onRead;
 const pending=queriesForUser([ticket],profile?.employeeId).find(entry=>entry.pending);
 const queries=ticket.queryHistory??[];
 const messages=queries.flatMap((query,index)=>[
  {key:query.id||index,kind:'Query',by:query.by,employeeId:query.employeeId,to:query.targetNames?.join(', '),at:query.at,text:query.message},
  ...(query.responses||[]).map((reply,replyIndex)=>({key:`${query.id||index}:reply:${replyIndex}`,kind:'Reply',by:reply.responseBy,employeeId:reply.employeeId,to:query.by,at:reply.responseAt,text:reply.response})),
 ]).sort((a,b)=>String(a.at||'').localeCompare(String(b.at||'')));
 const hasMessages=messages.length>0;
 const ready=ticket.queryHistory!==undefined;
 useEffect(()=>{if(autoOpen)setOpen(true);},[autoOpen]);
 useEffect(()=>{if(open)closeButton.current?.focus();},[open]);
 useEffect(()=>{if(open&&history.current)history.current.scrollTop=history.current.scrollHeight;},[open,messages.length]);
 useEffect(()=>{
  if(!open||!hasMessages||!ticket.version)return;
  let current=true;
  setReadError('');
  read.current(ticket).catch(()=>{if(current)setReadError('Could not mark the conversation as read.');});
  return ()=>{current=false;};
 },[open,hasMessages,ticket.version,readAttempt]);

 const close=()=>{setOpen(false);trigger.current?.focus();};
 const send=async event=>{
  event.preventDefault();
  if(busy||!pending||!message.trim())return;
  setBusy(true);setReplyError('');
  try{
   await onReply(pending.index,message.trim());
   setMessage('');
  }catch(error){setReplyError(error.message);}
  finally{setBusy(false);}
 };

 return createPortal(<div className="floating-query-chat ticket-conversation" onKeyDown={event=>{if(event.key==='Escape'&&open){event.stopPropagation();close();}}}>
  {open&&<section className="floating-query-panel ticket-conversation-panel" role="dialog" aria-labelledby="ticket-conversation-title">
   <header><div><small>{ticket.id}</small><h3 id="ticket-conversation-title">Request conversation</h3></div><button ref={closeButton} type="button" className="icon-button" aria-label="Close conversation" onClick={close}><Icon name="close"/></button></header>
   <div className="ticket-conversation-history" ref={history} tabIndex={0} aria-label="Conversation messages">
    {hasMessages?<ol>{messages.map(entry=><li key={entry.key} className={entry.employeeId&&entry.employeeId===profile?.employeeId?'ticket-conversation-own':undefined}>
     <div className="ticket-message-meta"><strong>{entry.by||'UIDMS'} <span>{entry.kind}</span></strong>{entry.at&&<time dateTime={entry.at}>{time.format(new Date(entry.at))}</time>}</div>
     {entry.to&&<small>To {entry.to}</small>}<p>{entry.text}</p>
    </li>)}</ol>:<p className="empty-state">{ready?'No queries or replies for this request.':'Loading conversation…'}</p>}
   </div>
   {readError&&<p className="ticket-conversation-error" role="alert">{readError} <button type="button" onClick={()=>setReadAttempt(value=>value+1)}>Retry</button></p>}
   {pending&&<form className="ticket-conversation-reply" onSubmit={send}>
    <label className="field-label">Reply to {pending.query.by||'reviewer'}<textarea rows={3} maxLength={4000} value={message} onChange={event=>setMessage(event.target.value)} required/></label>
    {replyError&&<p className="form-error" role="alert">{replyError}</p>}
    <Button type="submit" icon="mail" disabled={busy||!message.trim()}>{busy?'Sending…':'Send reply'}</Button>
   </form>}
  </section>}
  <div className="floating-query-launcher"><button ref={trigger} type="button" className="floating-query-trigger" aria-label={pending?'Request conversation, reply needed':'Request conversation'} title="Request conversation" aria-haspopup="dialog" aria-expanded={open} onClick={()=>open?close():setOpen(true)}><Icon name="chat" size={23}/>{pending&&!open&&<b aria-hidden="true">!</b>}</button></div>
 </div>,document.querySelector('.app-shell')||document.body);
}
