import React, {useEffect, useState} from 'react';
import {supabase} from './lib/supabase';

export default function NotificationCenter({email}) {
 const [items,setItems]=useState([]);
 const [open,setOpen]=useState(false);
 const [loading,setLoading]=useState(false);
 const unread=items.filter(item=>!item.is_read).length;

 useEffect(()=>{
  if(!email)return;
  let active=true;
  async function load(){
   setLoading(true);
   const {data,error}=await supabase.from('yln_notifications')
    .select('id,title,message,type,is_read,created_at')
    .order('created_at',{ascending:false}).limit(30);
   if(active&&!error)setItems(data||[]);
   if(active)setLoading(false);
  }
  load();
  const channel=supabase.channel('yln-notifications-'+email.toLowerCase())
   .on('postgres_changes',{event:'*',schema:'public',table:'yln_notifications'},payload=>{
    if(!active)return;
    if(payload.eventType==='INSERT'){
     const row=payload.new;
     if(row.recipient_email?.toLowerCase()===email.toLowerCase()){
      setItems(current=>[row,...current].slice(0,30));
     }
    } else if(payload.eventType==='UPDATE'){
     setItems(current=>current.map(item=>item.id===payload.new.id?{...item,...payload.new}:item));
    }
   }).subscribe();
  return ()=>{active=false;supabase.removeChannel(channel);};
 },[email]);

 async function markRead(id){
  const {error}=await supabase.from('yln_notifications').update({is_read:true}).eq('id',id);
  if(!error)setItems(current=>current.map(item=>item.id===id?{...item,is_read:true}:item));
 }
 async function markAllRead(){
  const ids=items.filter(item=>!item.is_read).map(item=>item.id);
  if(!ids.length)return;
  const {error}=await supabase.from('yln_notifications').update({is_read:true}).in('id',ids);
  if(!error)setItems(current=>current.map(item=>({...item,is_read:true})));
 }

 return <div className="yln-notification-wrap">
  <button type="button" className="yln-notification-bell" aria-label={unread+' unread notifications'} onClick={()=>setOpen(value=>!value)}>
   <span aria-hidden="true">♢</span>{unread>0&&<i>{unread>99?'99+':unread}</i>}
  </button>
  {open&&<div className="yln-notification-panel">
   <div className="yln-notification-heading"><b>Notifications</b><button type="button" onClick={markAllRead} disabled={!unread}>Mark all read</button></div>
   {loading&&<p className="muted">Loading notifications…</p>}
   {!loading&&items.length===0&&<p className="muted">You have no notifications yet.</p>}
   {items.map(item=><button type="button" key={item.id} className={'yln-notification-item '+(item.is_read?'read':'unread')} onClick={()=>markRead(item.id)}>
    <b>{item.title}</b><span>{item.message}</span><small>{new Date(item.created_at).toLocaleString()}</small>
   </button>)}
  </div>}
 </div>;
}
