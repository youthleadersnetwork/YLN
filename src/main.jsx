import React, {useMemo, useState} from 'react';
import {createRoot} from 'react-dom/client';
import './style.css';
import { supabase } from './lib/supabase';

const initialAnnouncements = [
  {id:1,title:'Community leadership meet-up',category:'Meeting',date:'2027-01-15',place:'Gusau',body:'An open session to discuss leadership, community service and the organisation’s next steps.',help:'Volunteers to help with registration and welcoming guests.',time:'2 hours',skills:'Organisation and communication',cost:'No payment requested',status:'Published'},
  {id:2,title:'Member ideas and feedback',category:'Consultation',date:'2027-01-22',place:'Online',body:'Share suggestions for useful youth-development activities and improvements to the network.',help:'Share ideas or complete the feedback form.',time:'15 minutes',skills:'Ideas and feedback',cost:'No payment requested',status:'Published'}
];
function App(){
 const [tab,setTab]=useState('home');
 const [members,setMembers]=useState([]);
 const [messages,setMessages]=useState([]);
 const [announcements,setAnnouncements]=useState(initialAnnouncements);
 const [serverLoading,setServerLoading]=useState(true);
 const [notice,setNotice]=useState('');
 const [filter,setFilter]=useState('All');
 const [adminMode,setAdminMode]=useState(false);
 const [reg,setReg]=useState({name:'',email:'',phone:'',lga:'Gusau',ward:'',age:'',consent:false});
 const [msg,setMsg]=useState({name:'',email:'',topic:'General enquiry',body:''});
 const [draft,setDraft]=useState({title:'',category:'Activity',date:'',place:'Gusau',body:'',help:'',time:'',skills:'',cost:'No payment requested'});
 const [showAdmin,setShowAdmin]=useState(false);
 const lgas=['Anka','Bakura','Birnin Magaji','Bukkuyum','Bungudu','Gummi','Gusau','Kaura Namoda','Maradun','Maru','Shinkafi','Talata Mafara','Tsafe','Zurmi'];
 // Public data is loaded from Supabase. Member and message submissions are sent directly to the database.
 React.useEffect(()=>{
  let active=true;
  (async()=>{
   const {data,error}=await supabase.from('yln_announcements').select('*').eq('status','Published').order('date',{ascending:true});
   if(!active)return;
   if(!error && data) setAnnouncements(data);
   else if(error) setNotice('Supabase is configured, but announcements could not be loaded. Check the YLN SQL setup and table permissions.');
   setServerLoading(false);
  })();
  return ()=>{active=false;};
 },[]);
 const updateReg=e=>setReg({...reg,[e.target.name]:e.target.type==='checkbox'?e.target.checked:e.target.value});
 const updateMsg=e=>setMsg({...msg,[e.target.name]:e.target.value});
 const updateDraft=e=>setDraft({...draft,[e.target.name]:e.target.value});
 const pending=members.filter(m=>m.status==='Pending').length;
 const approved=members.filter(m=>m.status==='Approved').length;
 const visible=useMemo(()=>announcements.filter(a=>a.status==='Published'),[announcements]);
 async function register(e){
  e.preventDefault();
  if(Number(reg.age)<18){setNotice('Membership applications are for adults aged 18 and above.');return;}
  const id='YLN-'+new Date().getFullYear()+'-'+Math.random().toString(36).slice(2,10).toUpperCase();
  const {error}=await supabase.from('yln_members').insert({id,name:reg.name,email:reg.email,phone:reg.phone,lga:reg.lga,ward:reg.ward,age:Number(reg.age),consent:reg.consent,status:'Pending'});
  if(error){setNotice('Could not submit to Supabase: '+error.message);return;}
  setNotice('Your application has been submitted to the YLN server. Reference: '+id+'. It is pending review.');setReg({name:'',email:'',phone:'',lga:'Gusau',ward:'',age:'',consent:false});
 }
 async function sendMessage(e){
  e.preventDefault();
  const {error}=await supabase.from('yln_messages').insert({name:msg.name,email:msg.email,topic:msg.topic,body:msg.body,status:'New'});
  if(error){setNotice('Could not send your message to Supabase: '+error.message);return;}
  setNotice('Your message has been sent to the YLN server.');setMsg({name:'',email:'',topic:'General enquiry',body:''});
 }
 function publish(e){
  e.preventDefault();setNotice('Admin publishing is not enabled yet. Secure administrator sign-in and database permissions must be configured before admin actions can write to Supabase.');return;
 }
 function setMemberStatus(id,status){setNotice('Member review requires secure administrator sign-in, which is not configured yet.');}
 function removeAnnouncement(id){setNotice('Removing announcements requires secure administrator sign-in, which is not configured yet.');}
 return <div className="app">
  <header className="topbar"><a className="brand" href="#" onClick={e=>{e.preventDefault();setTab('home')}}><span className="brandmark">YLN</span><span><b>YOUTH LEADERS NETWORK</b><small>ZAMFARA STATE · NIGERIA</small></span></a><button className="mobile-menu" onClick={()=>setShowAdmin(!showAdmin)}>☰</button><nav className={showAdmin?'open':''}>{[['home','Home'],['announcements','Plans & updates'],['register','Join YLN'],['contact','Send information'],['admin','Admin']].map(([id,label])=><button key={id} className={tab===id?'navactive':''} onClick={()=>{setTab(id);setNotice('');setShowAdmin(false)}}>{label}</button>)}</nav></header>
  <main>
   {serverLoading&&<div className="notice"><span>Connecting to YLN Supabase database…</span></div>}
   {notice&&<div className="notice"><span>{notice}</span><button onClick={()=>setNotice('')}>×</button></div>}
   {tab==='home'&&<><section className="hero"><div className="hero-copy"><span className="eyebrow">YOUTH LEADERS NETWORK · GUSAU</span><h1>Ideas into action.<br/><em>Leaders into impact.</em></h1><p>A platform for youth leadership, community service, learning and constructive participation across Zamfara State.</p><div className="hero-actions"><button className="btn light" onClick={()=>setTab('register')}>Apply for membership <span>→</span></button><button className="btn ghost" onClick={()=>setTab('announcements')}>Explore plans</button></div></div><div className="hero-art"><div className="orbit orbit1"></div><div className="orbit orbit2"></div><div className="hero-card"><span className="card-icon">✦</span><b>BUILDING LEADERS</b><small>Empowering youth. Serving communities.</small><div className="mini-bars"><i></i><i></i><i></i><i></i><i></i></div></div><span className="floating f1">UNITY</span><span className="floating f2">SERVICE</span></div></section>
   <section className="intro"><div><span className="eyebrow dark">WHO WE ARE</span><h2>Young people. Shared purpose.</h2></div><p>YLN brings members together to exchange ideas, develop practical leadership skills and contribute to positive community initiatives. Participation in activities and support requests is voluntary.</p></section>
   <section className="feature-grid"><article><span>01</span><h3>Leadership</h3><p>Learning, mentorship and practical skills for responsible leadership.</p></article><article><span>02</span><h3>Community</h3><p>Local projects shaped by community needs and member ideas.</p></article><article><span>03</span><h3>Connection</h3><p>A respectful network for collaboration and sharing opportunities.</p></article></section>
   <section className="section-head"><div><span className="eyebrow dark">WHAT'S HAPPENING</span><h2>Latest plans & updates</h2></div><button className="textbtn" onClick={()=>setTab('announcements')}>View all →</button></section><div className="announcement-grid">{visible.slice(0,2).map(a=><Announcement key={a.id} a={a}/>)}</div></>}
   {tab==='announcements'&&<><section className="pagehero"><span className="eyebrow">MEMBER INFORMATION</span><h1>Plans & announcements</h1><p>Read activity plans, dates and ways to contribute. Cooperation requests are voluntary and should be clear about time and any costs.</p></section><div className="announcement-grid">{visible.length?visible.map(a=><Announcement key={a.id} a={a}/>):<p>No announcements have been published yet.</p>}</div></>}
   {tab==='register'&&<section className="form-layout"><div className="form-aside"><span className="eyebrow">BECOME PART OF YLN</span><h1>Start your<br/><em>membership journey.</em></h1><p>Complete the form to submit an application. An administrator will review it before membership is confirmed.</p><div className="aside-note"><b>Membership is for adults 18+</b><small>Only provide information requested on this form. Your application is not public.</small></div></div><form className="form-card" onSubmit={register}><h2>Membership application</h2><p className="muted">Fields marked * are required.</p><label>Full name *<input required maxLength="120" value={reg.name} name="name" onChange={updateReg}/></label><div className="two"><label>Email address *<input required type="email" name="email" value={reg.email} onChange={updateReg}/></label><label>Phone number *<input required type="tel" name="phone" value={reg.phone} onChange={updateReg}/></label></div><div className="two"><label>Local Government Area *<select name="lga" value={reg.lga} onChange={updateReg}>{lgas.map(x=><option key={x}>{x}</option>)}</select></label><label>Ward *<input required name="ward" value={reg.ward} onChange={updateReg}/></label></div><label>Age *<input required type="number" min="18" max="100" name="age" value={reg.age} onChange={updateReg} placeholder="You must be 18 or older"/></label><label className="consent"><input required type="checkbox" name="consent" checked={reg.consent} onChange={updateReg}/> I confirm that I am at least 18 years old and agree to the membership rules and privacy notice.</label><button className="btn primary">Submit application →</button><small className="muted">Your application is submitted securely to the YLN Supabase database.</small></form></section>}
   {tab==='contact'&&<section className="form-layout"><div className="form-aside"><span className="eyebrow">YOUR VOICE MATTERS</span><h1>Send us your<br/><em>information.</em></h1><p>Members and visitors can send questions, suggestions, corrections or requests for information to the organisation team.</p><div className="aside-note"><b>Be clear and respectful</b><small>Do not include passwords, bank details, identity numbers or other sensitive personal information.</small></div></div><form className="form-card" onSubmit={sendMessage}><h2>Contact & information form</h2><label>Your name *<input required name="name" value={msg.name} onChange={updateMsg}/></label><label>Email address *<input required type="email" name="email" value={msg.email} onChange={updateMsg}/></label><label>What is this about?<select name="topic" value={msg.topic} onChange={updateMsg}><option>General enquiry</option><option>Suggestion or feedback</option><option>Activity question</option><option>Correction to my details</option><option>Volunteer interest</option><option>Other</option></select></label><label>Message *<textarea required rows="6" maxLength="2000" name="body" value={msg.body} onChange={updateMsg} placeholder="Write your message here..."/></label><button className="btn primary">Send information →</button><small className="muted">Your message is submitted to the YLN Supabase database.</small></form></section>}
   {tab==='admin'&&<section><div className="pagehero adminhero"><span className="eyebrow">ADMIN WORKSPACE · SIGN-IN SETUP REQUIRED</span><h1>Admin dashboard</h1><p>Review applications, read member messages and publish clear activity plans.</p><div className="demo-warning">Administrator sign-in is not yet connected. Member review, message viewing and publishing are disabled until secure admin authentication and database policies are configured.</div></div><div className="stats"><div><small>Total applications</small><b>{members.length}</b></div><div><small>Pending review</small><b>{pending}</b></div><div><small>Approved</small><b>{approved}</b></div><div><small>Messages received</small><b>{messages.length}</b></div></div><div className="admin-grid"><form className="form-card" onSubmit={publish}><h2>Publish an announcement</h2><label>Plan / announcement title *<input required name="title" value={draft.title} onChange={updateDraft}/></label><div className="two"><label>Type<select name="category" value={draft.category} onChange={updateDraft}><option>Activity</option><option>Meeting</option><option>Training</option><option>Consultation</option><option>Notice</option></select></label><label>Date<input type="date" required name="date" value={draft.date} onChange={updateDraft}/></label></div><label>Location *<input required name="place" value={draft.place} onChange={updateDraft}/></label><label>Details *<textarea required rows="4" name="body" value={draft.body} onChange={updateDraft}/></label><label>How can members cooperate? *<textarea required rows="3" name="help" value={draft.help} onChange={updateDraft} placeholder="e.g. volunteer at registration desk or share activity ideas"/></label><div className="two"><label>Expected time<input name="time" value={draft.time} onChange={updateDraft} placeholder="e.g. 2 hours"/></label><label>Useful skills<input name="skills" value={draft.skills} onChange={updateDraft} placeholder="e.g. organisation"/></label></div><label>Costs / contribution<textarea rows="2" name="cost" value={draft.cost} onChange={updateDraft}/></label><p className="muted">State clearly whether participation is voluntary and disclose any costs. Do not imply compulsory payments or guaranteed benefits.</p><button className="btn primary">Publish plan →</button></form><div className="admin-side"><div className="form-card"><h2>Member applications</h2><div className="filter-row"><select value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option><option>Pending</option><option>Approved</option><option>Rejected</option></select></div>{members.filter(m=>filter==='All'||m.status===filter).map(m=><div className="record" key={m.id}><b>{m.name}</b><small>{m.id} · {m.lga}</small><span className={'status '+m.status.toLowerCase()}>{m.status}</span>{m.status==='Pending'&&<div className="actions"><button onClick={()=>setMemberStatus(m.id,'Approved')}>Approve</button><button onClick={()=>setMemberStatus(m.id,'Rejected')}>Reject</button></div>}</div>)}{members.length===0&&<p className="muted">No demo applications yet.</p>}</div><div className="form-card"><h2>Messages received</h2>{messages.map(m=><div className="record" key={m.id}><b>{m.topic}</b><small>{m.name} · {m.email}</small><p>{m.body}</p></div>)}{messages.length===0&&<p className="muted">No messages yet.</p>}</div><div className="form-card"><h2>Published plans</h2>{announcements.map(a=><div className="record" key={a.id}><b>{a.title}</b><small>{a.date} · {a.place}</small><button className="remove" onClick={()=>removeAnnouncement(a.id)}>Remove from demo</button></div>)}</div></div></div></section>}
  </main>
  <footer><div className="footerbrand">YLN</div><div><b>YOUTH LEADERS NETWORK</b><p>Building Leaders, Empowering Youth, Shaping the Future.</p></div><small>Gusau, Zamfara State · Nigeria</small></footer>
 </div>
}
function Announcement({a}){return <article className="announce"><div className="announce-top"><span className="tag">{a.category}</span><span className="date">{a.date}</span></div><h3>{a.title}</h3><p>{a.body}</p><div className="announce-meta"><span>⌖ {a.place}</span>{a.time&&<span>◷ {a.time}</span>}</div><div className="cooperate"><b>Ways to cooperate</b><p>{a.help}</p>{a.skills&&<small>Useful skills: {a.skills}</small>}<small>Costs: {a.cost||'Not specified'}</small></div></article>}
createRoot(document.getElementById('root')).render(<App/>);
