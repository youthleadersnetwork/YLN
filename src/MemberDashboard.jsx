import React, {useCallback, useEffect, useState} from 'react';
import {supabase} from './lib/supabase';
import NotificationCenter from './NotificationCenter';

export default function MemberDashboard(){
 const [session,setSession]=useState(null);
 const [email,setEmail]=useState('');
 const [password,setPassword]=useState('');
 const [member,setMember]=useState(null);
 const [announcements,setAnnouncements]=useState([]);
 const [checking,setChecking]=useState(true);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState('');

 const loadMember=useCallback(async current=>{
  if(!current?.user?.email){setMember(null);setAnnouncements([]);return;}
  setBusy(true);
  const [m,a]=await Promise.all([
   supabase.from('yln_members').select('id,name,email,phone,lga,ward,age,status,created_at').eq('email',current.user.email).order('created_at',{ascending:false}).limit(1).maybeSingle(),
   supabase.from('yln_announcements').select('*').eq('status','Published').order('date',{ascending:true})
  ]);
  if(m.error) setNotice('Your member record could not be loaded. Please contact YLN support. Details: '+m.error.message);
  else if(!m.data) setNotice('No membership application was found for this signed-in email. Please use the same email address you entered on your YLN membership application.');
  else {setMember(m.data);setNotice('');}
  if(a.error) setNotice(currentNotice=>currentNotice||'Published announcements could not be loaded.');
  else setAnnouncements(a.data||[]);
  setBusy(false);
 },[]);

 useEffect(()=>{
  let active=true;
  supabase.auth.getSession().then(({data})=>{
   if(!active)return;
   const current=data.session;
   setSession(current);
   setEmail(current?.user?.email||'');
   setChecking(false);
   if(current) loadMember(current);
  });
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,current)=>{
   if(!active)return;
   setSession(current);
   if(current) window.setTimeout(()=>loadMember(current),0);
   else {setMember(null);setAnnouncements([]);}
  });
  return ()=>{active=false;subscription.unsubscribe();};
 },[loadMember]);

 async function signInMember(e){
  e.preventDefault();setBusy(true);setNotice('');
  const cleanEmail=email.trim().toLowerCase();
  const {data,error}=await supabase.auth.signInWithPassword({email:cleanEmail,password});
  setBusy(false);
  if(error){setNotice('Member sign-in failed: '+error.message+'. If you have never created a password, contact YLN support to arrange your initial password.');return;}
  setSession(data.session);loadMember(data.session);
 }
 async function signOut(){await supabase.auth.signOut();setSession(null);setMember(null);setAnnouncements([]);setNotice('You have signed out.');}

 if(checking)return <section className="admin-login"><div className="form-card"><h2>Checking member access…</h2></div></section>;
 if(!session)return <section className="member-login">
  <div className="pagehero adminhero"><span className="eyebrow">PRIVATE MEMBER AREA</span><h1>Member dashboard</h1><p>Sign in with the same email address used for your YLN membership application. Your personal record is visible only to the matching signed-in email.</p></div>
  <form className="form-card admin-signin" onSubmit={signInMember}><h2>Member sign-in</h2><label>Membership email address<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Enter your registered email"/></label><label>Password<input required type="password" minLength="8" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password"/></label><button className="btn primary" disabled={busy}>{busy?'Signing in…':'Sign in to member dashboard →'}</button><small className="muted">Use the password you created during membership registration. Never share your password with anyone.</small>{notice&&<p className="admin-notice">{notice}</p>}</form>
 </section>;

 return <section className="member-workspace">
  <div className="pagehero adminhero"><div className="admin-heading"><div><span className="eyebrow">PRIVATE MEMBER AREA</span><h1>Welcome{member?.name?' back, '+member.name.split(' ')[0]:''}</h1><p>Signed in as {session.user.email}. View your membership information and YLN updates.</p></div><div className="yln-admin-actions"><NotificationCenter email={session.user.email}/><button className="admin-signout" onClick={signOut}>Sign out</button></div></div></div>
  {notice&&<div className="notice"><span>{notice}</span></div>}
  {busy&&<p className="muted">Loading your member information…</p>}
  <div className="form-card member-welcome"><span className="eyebrow dark">WELCOME TO THE YLN FAMILY</span><h2>A warm welcome to Youth Leaders Network!</h2><p>We are delighted to have you with us. You are not just a member of a group; you are part of a growing family of young people who believe in unity, leadership, empowerment, opportunity and a brighter future.</p><p>At YLN, every member matters. We believe that when young people come together, encourage one another and work with a common purpose, great things can happen.</p><h3>Grow, connect and make a difference</h3><ul><li>Stay informed about YLN programmes, activities and opportunities.</li><li>Connect with other young people and fellow members.</li><li>Share ideas, encourage one another and support community development.</li><li>Be considered for programmes and initiatives for which you are eligible.</li></ul><h3>Invite others to join our family</h3><p>Do you have friends, brothers, sisters, relatives, neighbours or other young people who share our hopes for a better future? Invite them to join the YLN community too. The more we grow together, the more we can learn, support one another and make a positive difference.</p><p><b>Together we are stronger. Together we can achieve more!</b></p><p><b>Youth Leaders Network (YLN)</b><br/><i>Empowering Youth, Building a Greater Tomorrow.</i></p></div>
  {member&&<div className="member-grid">
   <div className="form-card"><h2>My membership record</h2><div className="member-status"><small>Application status</small><b className={'status '+String(member.status||'Pending').toLowerCase()}>{member.status||'Pending'}</b></div>
    <div className="member-detail"><small>Membership reference</small><b>{member.id}</b></div>
    <div className="member-detail"><small>Full name</small><b>{member.name}</b></div>
    <div className="member-detail"><small>Email</small><b>{member.email}</b></div>
    <div className="member-detail"><small>Phone</small><b>{member.phone}</b></div>
    <div className="member-detail"><small>Location</small><b>{member.ward}, {member.lga}, Zamfara State</b></div>
    <div className="member-detail"><small>Age</small><b>{member.age}</b></div>
    <p className="muted">If any information is incorrect, use the website contact form to request a correction.</p>
   </div>
   <div className="form-card"><h2>About YLN</h2><p>Youth Leaders Network (YLN) brings young people together to develop leadership skills, support community service, share ideas and build cooperation across Zamfara State.</p><div className="member-detail"><small>Our motto</small><b>Empowering Youth, Building a Greater Tomorrow</b></div><div className="member-detail"><small>Our focus</small><b>Leadership · Unity · Service · Youth development</b></div><h3>Our Grand Patron</h3><p><b>HON. KABIRU LAWAL DARE</b><br/>Known as <b>JAGABAN MATASAN ZAMFARA</b>, serving as the Grand Patron of the Youth Leaders Network.</p></div>
  </div>}
  <div className="form-card member-statement"><h2>YLN leadership statement</h2><p>YLN leadership has stated its support for President <b>Bola Ahmed Tinubu</b> and Zamfara State Governor <b>Dauda Lawal Dare</b>. This statement records the organisation’s stated position. Members remain free to hold and express their own political views; participation in political activities is voluntary.</p></div>
  <div className="section-head"><div><span className="eyebrow dark">MEMBER NOTICEBOARD</span><h2>Announcements & activities</h2></div></div>
  <div className="announcement-grid">{announcements.length?announcements.map(a=><article className="announce" key={a.id}><div className="announce-top"><span className="tag">{a.category}</span><span className="date">{a.date}</span></div><h3>{a.title}</h3><p>{a.body}</p><div className="announce-meta"><span>{a.place}</span>{a.time&&<span>{a.time}</span>}</div><div className="cooperate"><b>How to participate</b><p>{a.help}</p><small>Costs: {a.cost||'Not specified'}</small></div></article>):<p className="muted">There are no published announcements at the moment.</p>}</div>
 </section>;
}
