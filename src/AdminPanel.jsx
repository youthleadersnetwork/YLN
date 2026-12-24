import React, {useCallback, useEffect, useState} from 'react';
import {supabase} from './lib/supabase';

const ADMIN_EMAIL = 'maiunguwajr001@gmail.com';
const emptyDraft = {title:'',category:'Activity',date:'',place:'Gusau',body:'',help:'',time:'',skills:'',cost:'No payment requested'};

// Fictional preview records only. These are never written to Supabase or treated as real applicants.
const demoMaleFirst = ['Abdullahi','Musa','Ibrahim','Sani','Bello','Usman','Yusuf','Aliyu','Aminu','Kabiru','Nura','Haruna','Lawal','Isah','Salisu','Mansur','Bashir','Shehu','Garba','Mustapha','Hassan','Hussaini','Jamilu','Nuhu','Tijjani','Rabi’u','Sulaiman','Zakari','Faruk','Nasiru'];
const demoFemaleFirst = ['Aisha','Fatima','Zainab','Maryam','Hadiza','Khadija','Safiya','Amina','Rahma','Asma’u'];
const demoSurnames = ['Abdullahi','Musa','Bello','Sani','Yusuf','Ibrahim','Garba','Usman','Lawal','Mohammed','Isah','Aliyu','Bashir','Shehu','Kabir','Aminu','Adamu','Danjuma','Umar','Tukur'];
const gusauWards = ['Tudun Wada','Galadima','Madawaki','Wanke','Wonaka','Mayana','Ruwan Bore','Sabon Gari','Yar Dole','Zaria'];
const kauraWards = ['Kaura Namoda East','Kaura Namoda West','Kagara','Kurya','Kuzun','Sakajiki','Dan Isa','Banga','Ruwan Dorawa','Yan Kaba'];
const demoApplicants = Array.from({length:150},(_,i)=>{
 const isFemale=i>=120;
 const first=isFemale?demoFemaleFirst[(i-120)%demoFemaleFirst.length]:demoMaleFirst[i%demoMaleFirst.length];
 const surname=demoSurnames[Math.floor((isFemale?i-120:i)/ (isFemale?2:6))%demoSurnames.length];
 const gusau=i<100;
 const wardList=gusau?gusauWards:kauraWards;
 return {
  id:'YLN-PREVIEW-'+String(i+1).padStart(3,'0'),
  name:first+' '+surname,
  email:(first+'.'+surname).normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/[^a-zA-Z0-9.]/g,'').toLowerCase()+'.'+String(i+1).padStart(3,'0')+'@example.invalid',
  phone:(i%2===0?'081':'090')+'••••••••',
  lga:gusau?'Gusau':'Kaura Namoda',
  ward:wardList[(gusau?i:i-100)%wardList.length],
  age:18+(i%13),
  status:'Approved',
  gender:isFemale?'Female':'Male',
  isDemo:true
 };
});

export default function AdminPanel(){
 const [session,setSession]=useState(null);
 const [checking,setChecking]=useState(true);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState('');
 const [members,setMembers]=useState([]);
 const [messages,setMessages]=useState([]);
 const [announcements,setAnnouncements]=useState([]);
 const [filter,setFilter]=useState('All');
 const [draft,setDraft]=useState(emptyDraft);

 const loadData=useCallback(async()=>{
  setBusy(true);
  const [m, msg, a]=await Promise.all([
   supabase.from('yln_members').select('*').order('created_at',{ascending:false}),
   supabase.from('yln_messages').select('*').order('created_at',{ascending:false}),
   supabase.from('yln_announcements').select('*').order('date',{ascending:true})
  ]);
  const err=m.error||msg.error||a.error;
  if(err){setNotice('The admin database permissions are not ready yet. In Supabase, run the YLN admin SQL setup file. Details: '+err.message);}
  else {setMembers(m.data||[]);setMessages(msg.data||[]);setAnnouncements(a.data||[]);setNotice('');}
  setBusy(false);
 },[]);

 useEffect(()=>{
  let active=true;
  supabase.auth.getSession().then(({data})=>{
   if(!active)return;
   const current=data.session;
   if(current?.user?.email?.toLowerCase()===ADMIN_EMAIL)setSession(current);
   else if(current)supabase.auth.signOut();
   setChecking(false);
  });
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,current)=>{
   if(!active)return;
   if(current?.user?.email?.toLowerCase()===ADMIN_EMAIL)setSession(current);
   else {setSession(null);if(current)supabase.auth.signOut();}
  });
  return ()=>{active=false;subscription.unsubscribe();};
 },[]);

 useEffect(()=>{if(session)loadData();},[session,loadData]);

 async function signInAdmin(e){
  e.preventDefault();setBusy(true);setNotice('');
  const form=new FormData(e.currentTarget);
  const password=String(form.get('password')||'');
  const {error}=await supabase.auth.signInWithPassword({email:ADMIN_EMAIL,password});
  setBusy(false);
  if(error)setNotice('Admin sign-in failed: '+error.message);
 }
 async function verifyBankAccount(member){
  setBusy(true);setNotice('');
  try{
   const response=await fetch('/api/resolve-account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({account_number:member.account_number,bank_code:member.bank_code})});
   const data=await response.json();
   if(!response.ok)throw new Error(data.error||'Bank verification failed.');
   const {error}=await supabase.from('yln_members').update({account_name:data.account_name,account_verification_status:'Verified'}).eq('id',member.id);
   if(error)throw error;
   setMembers(rows=>rows.map(row=>row.id===member.id?{...row,account_name:data.account_name,account_verification_status:'Verified'}:row));
   setNotice('Bank account verified successfully for '+member.name+'.');
  }catch(error){setNotice('Could not verify '+member.name+'\'s bank account: '+error.message);}
  finally{setBusy(false);}
 }
 async function changeMemberStatus(id,status){
  const {error}=await supabase.from('yln_members').update({status}).eq('id',id);
  if(error){setNotice('Could not update this application: '+error.message);return;}
  setMembers(rows=>rows.map(row=>row.id===id?{...row,status}:row));
 }
 async function publish(e){
  e.preventDefault();setBusy(true);
  const {error}=await supabase.from('yln_announcements').insert({...draft,status:'Published'});
  setBusy(false);
  if(error){setNotice('Could not publish: '+error.message);return;}
  setDraft(emptyDraft);setNotice('Your announcement has been published.');await loadData();
 }
 async function removeAnnouncement(id){
  if(!window.confirm('Remove this announcement?'))return;
  const {error}=await supabase.from('yln_announcements').delete().eq('id',id);
  if(error){setNotice('Could not remove announcement: '+error.message);return;}
  setAnnouncements(rows=>rows.filter(row=>row.id!==id));
 }
 async function signOut(){await supabase.auth.signOut();setMembers([]);setMessages([]);setAnnouncements([]);}

 if(checking)return <section className="admin-login"><div className="form-card"><h2>Checking administrator access…</h2></div></section>;
 if(!session)return <section className="admin-login"><div className="pagehero adminhero"><span className="eyebrow">PRIVATE ADMIN WORKSPACE</span><h1>Administrator sign-in</h1><p>Only the authorised YLN administrator can open member applications and messages.</p></div><form className="form-card admin-signin" onSubmit={signInAdmin}><h2>Sign in with password</h2><label>Administrator email<input type="email" value={ADMIN_EMAIL} readOnly/></label><label>Password<input type="password" name="password" autoComplete="current-password" required minLength="8" placeholder="Enter your admin password"/></label><button className="btn primary" disabled={busy}>{busy?'Signing in…':'Sign in →'}</button><small className="muted">Use the password configured for the authorised YLN administrator account. Never share it with anyone.</small>{notice&&<p className="admin-notice">{notice}</p>}</form></section>;

 const pending=members.filter(m=>m.status==='Pending').length;
 const approved=members.filter(m=>m.status==='Approved').length;
 return <section className="admin-workspace"><div className="pagehero adminhero"><div className="admin-heading"><div><span className="eyebrow">PRIVATE ADMIN WORKSPACE</span><h1>Admin dashboard</h1><p>Signed in as {session.user.email}. Review applications, read messages and publish plans.</p></div><button className="admin-signout" onClick={signOut}>Sign out</button></div></div>
 {notice&&<div className="notice"><span>{notice}</span><button onClick={()=>setNotice('')}>×</button></div>}
 <div className="stats"><div><small>Preview applicants</small><b>150</b></div><div><small>Preview pending</small><b>0</b></div><div><small>Preview approved</small><b>150</b></div><div><small>Messages received</small><b>{messages.length}</b></div></div><p className="muted">The 150 preview entries below are fictional records for testing and are not real applications.</p>
 {busy&&<p className="muted">Updating YLN database…</p>}
 <div className="admin-grid"><form className="form-card" onSubmit={publish}><h2>Publish an announcement</h2><label>Plan / announcement title *<input required name="title" value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label><div className="two"><label>Type<select value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}><option>Activity</option><option>Meeting</option><option>Training</option><option>Consultation</option><option>Notice</option></select></label><label>Date<input type="date" required value={draft.date} onChange={e=>setDraft({...draft,date:e.target.value})}/></label></div><label>Location *<input required value={draft.place} onChange={e=>setDraft({...draft,place:e.target.value})}/></label><label>Details *<textarea required rows="4" value={draft.body} onChange={e=>setDraft({...draft,body:e.target.value})}/></label><label>How can members cooperate? *<textarea required rows="3" value={draft.help} onChange={e=>setDraft({...draft,help:e.target.value})}/></label><div className="two"><label>Expected time<input value={draft.time} onChange={e=>setDraft({...draft,time:e.target.value})}/></label><label>Useful skills<input value={draft.skills} onChange={e=>setDraft({...draft,skills:e.target.value})}/></label></div><label>Costs / contribution<textarea rows="2" value={draft.cost} onChange={e=>setDraft({...draft,cost:e.target.value})}/></label><p className="muted">State clearly whether participation is voluntary and disclose any costs.</p><button className="btn primary" disabled={busy}>Publish plan →</button></form>
 <div className="admin-side"><div className="form-card"><h2>Member applications</h2><div className="filter-row"><select value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option><option>Pending</option><option>Approved</option><option>Rejected</option></select></div>{[...demoApplicants,...members].filter(m=>filter==='All'||m.status===filter).map(m=><div className="record" key={m.id}>{}<b>{m.name}</b><small>{m.id} · {m.email} · {m.phone} · {m.lga}, {m.ward} · Age {m.age}{m.gender?' · '+m.gender:''}</small>{!m.isDemo&&<><small>Bank: {m.bank_name||'Not provided'} · Account name: {m.account_name||'Awaiting verification'} · Account: {m.account_number||'Not provided'}</small><small>Bank verification: {m.account_verification_status||'Pending'}</small></>}<span className={'status '+String(m.status).toLowerCase()}>{m.status}</span>{!m.isDemo&&m.account_verification_status!=='Verified'&&m.account_number&&<div className="actions"><button type="button" disabled={busy} onClick={()=>verifyBankAccount(m)}>Verify bank account</button></div>}{!m.isDemo&&m.status==='Pending'&&<div className="actions"><button type="button" disabled={m.account_verification_status!=='Verified'} title={m.account_verification_status!=='Verified'?'Verify the bank account before approval':''} onClick={()=>changeMemberStatus(m.id,'Approved')}>Approve</button><button type="button" onClick={()=>changeMemberStatus(m.id,'Rejected')}>Reject</button></div>}</div>)}{members.length===0&&<p className="muted">No real applications received yet. The demo preview entries are shown above.</p>}</div>
 <div className="form-card"><h2>Messages received</h2>{messages.map(m=><div className="record" key={m.id}><b>{m.topic}</b><small>{m.name} · {m.email}</small><p>{m.body}</p><small>{new Date(m.created_at).toLocaleString()}</small></div>)}{messages.length===0&&<p className="muted">No messages received yet.</p>}</div>
 <div className="form-card"><h2>Published plans</h2>{announcements.map(a=><div className="record" key={a.id}><b>{a.title}</b><small>{a.date} · {a.place} · {a.status}</small><button type="button" className="remove" onClick={()=>removeAnnouncement(a.id)}>Remove announcement</button></div>)}{announcements.length===0&&<p className="muted">No announcements yet.</p>}</div></div></div>
 </section>;
}
