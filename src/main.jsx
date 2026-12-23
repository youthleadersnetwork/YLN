import React, {useMemo, useState} from 'react';
import {createRoot} from 'react-dom/client';
import './style.css';
import { supabase } from './lib/supabase';
import AdminPanel from './AdminPanel';
import MemberDashboard from './MemberDashboard';

const initialAnnouncements = [
  {id:1,title:'Community leadership meet-up',category:'Meeting',date:'2027-01-15',place:'Gusau',body:'An open session to discuss leadership, community service and the organisation’s next steps.',help:'Volunteers to help with registration and welcoming guests.',time:'2 hours',skills:'Organisation and communication',cost:'No payment requested',status:'Published'},
  {id:2,title:'Member ideas and feedback',category:'Consultation',date:'2027-01-22',place:'Online',body:'Share suggestions for useful youth-development activities and improvements to the network.',help:'Share ideas or complete the feedback form.',time:'15 minutes',skills:'Ideas and feedback',cost:'No payment requested',status:'Published'}
];
function App(){
 const [tab,setTab]=useState(()=>{const requested=new URLSearchParams(window.location.search).get('tab');return ['admin','member'].includes(requested)?requested:'home';});
 const [members,setMembers]=useState([]);
 const [messages,setMessages]=useState([]);
 const [announcements,setAnnouncements]=useState(initialAnnouncements);
 const [serverLoading,setServerLoading]=useState(true);
 const [notice,setNotice]=useState('');
 const [filter,setFilter]=useState('All');
 const [adminMode,setAdminMode]=useState(false);
 const [reg,setReg]=useState({name:'',email:'',phone:'',lga:'Gusau',ward:'',age:'',bank_code:'',bank_name:'',account_number:'',account_name:'',password:'',consent:false});
 const [banks,setBanks]=useState([]);
 const [bankLoading,setBankLoading]=useState(false);
 const [accountLoading,setAccountLoading]=useState(false);
 const [accountVerified,setAccountVerified]=useState(false);
 const [accountResolved,setAccountResolved]=useState(false);
 const [accountLookupDeferred,setAccountLookupDeferred]=useState(false);
 const [msg,setMsg]=useState({name:'',email:'',topic:'General enquiry',body:''});
 const [draft,setDraft]=useState({title:'',category:'Activity',date:'',place:'Gusau',body:'',help:'',time:'',skills:'',cost:'No payment requested'});
 const [showAdmin,setShowAdmin]=useState(false);
 const lgas=['Anka','Bakura','Birnin Magaji','Bukkuyum','Bungudu','Gummi','Gusau','Kaura Namoda','Maradun','Maru','Shinkafi','Talata Mafara','Tsafe','Zurmi'];
 React.useEffect(()=>{
  let active=true;
  fetch('/api/banks').then(r=>r.json()).then(data=>{if(active&&Array.isArray(data.banks))setBanks(data.banks);}).catch(()=>{});
  return ()=>{active=false;};
 },[]);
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
 const updateReg=e=>{setReg({...reg,[e.target.name]:e.target.type==='checkbox'?e.target.checked:e.target.value});if(['bank_code','account_number'].includes(e.target.name)){setAccountVerified(false);setAccountResolved(false);setAccountLookupDeferred(false);setReg(v=>({...v,[e.target.name]:e.target.value,account_name:''}));}};
 async function verifyAccount(){
  if(!/^\d{10}$/.test(reg.account_number)||!reg.bank_code){setNotice('Select your bank and enter a valid 10-digit account number first.');return;}
  setAccountLoading(true);setNotice('');setAccountVerified(false);setAccountResolved(false);setAccountLookupDeferred(false);
  try{const response=await fetch('/api/resolve-account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({account_number:reg.account_number,bank_code:reg.bank_code})});const data=await response.json();if(!response.ok){const error=new Error(data.error||'Could not verify this account.');error.code=data.code;error.status=response.status;throw error;}setReg(v=>({...v,account_name:data.account_name}));setAccountResolved(true);setNotice('Account name retrieved. Please confirm it is correct.');}
  catch(error){if(error.code==='BANK_LOOKUP_LIMIT'||error.status===502||error.status===503||error instanceof TypeError){setAccountLookupDeferred(true);setNotice('The bank verification service is temporarily unavailable. You can still submit your application; your bank details will remain Pending until YLN verifies them.');}else{setNotice(error.message);}}
  finally{setAccountLoading(false);}
 }
 const updateMsg=e=>setMsg({...msg,[e.target.name]:e.target.value});
 const updateDraft=e=>setDraft({...draft,[e.target.name]:e.target.value});
 const visible=useMemo(()=>announcements.filter(a=>a.status==='Published'),[announcements]);
 async function register(e){
  e.preventDefault();
  if(Number(reg.age)<18){setNotice('Membership applications are for adults aged 18 and above.');return;}
  const bankVerified=accountResolved&&accountVerified&&Boolean(reg.account_name);
  if(!reg.bank_code||!/^[0-9]{10}$/.test(reg.account_number)){setNotice('Please select your bank and enter a valid 10-digit account number.');return;}
  if(reg.password.length<8){setNotice('Please create a password with at least 8 characters.');return;}
  const cleanEmail=reg.email.trim().toLowerCase();
  const {error:signupError}=await supabase.auth.signUp({email:cleanEmail,password:reg.password});
  if(signupError){setNotice('Could not create your member login: '+signupError.message+'. If you already have an account, contact YLN support.');return;}
  const id='YLN-'+new Date().getFullYear()+'-'+Math.random().toString(36).slice(2,10).toUpperCase();
  const {error}=await supabase.from('yln_members').insert({id,name:reg.name,email:cleanEmail,phone:reg.phone,lga:reg.lga,ward:reg.ward,age:Number(reg.age),bank_name:reg.bank_name,bank_code:reg.bank_code,account_number:reg.account_number,account_name:bankVerified?reg.account_name:null,account_verification_status:bankVerified?'Verified':'Pending',consent:reg.consent,status:'Pending'});
  if(error){setNotice('Could not submit to Supabase: '+error.message);return;}
  setNotice('Your application has been submitted to the YLN server. Reference: '+id+'. It is pending review.');setReg({name:'',email:'',phone:'',lga:'Gusau',ward:'',age:'',bank_code:'',bank_name:'',account_number:'',account_name:'',password:'',consent:false});setAccountVerified(false);setAccountResolved(false);setAccountLookupDeferred(false);
 }
 async function sendMessage(e){
  e.preventDefault();
  const {error}=await supabase.from('yln_messages').insert({name:msg.name,email:msg.email,topic:msg.topic,body:msg.body,status:'New'});
  if(error){setNotice('Could not send your message to Supabase: '+error.message);return;}
  setNotice('Your message has been sent to the YLN server.');setMsg({name:'',email:'',topic:'General enquiry',body:''});
 }
 return <div className="app">
  <header className="topbar"><a className="brand" href="#" onClick={e=>{e.preventDefault();setTab('home')}}><span className="brandmark">YLN</span><span><b>YOUTH LEADERS NETWORK</b><small>ZAMFARA STATE · NIGERIA</small></span></a><button className="mobile-menu" onClick={()=>setShowAdmin(!showAdmin)}>☰</button><nav className={showAdmin?'open':''}>{[['home','Home'],['announcements','Plans & updates'],['register','Join YLN'],['contact','Send information'],['member','Member dashboard'],['admin','Admin']].map(([id,label])=><button key={id} className={tab===id?'navactive':''} onClick={()=>{setTab(id);setNotice('');setShowAdmin(false)}}>{label}</button>)}</nav></header>
  <main>
   {serverLoading&&<div className="notice"><span>Connecting to YLN Supabase database…</span></div>}
   {notice&&<div className="notice"><span>{notice}</span><button onClick={()=>setNotice('')}>×</button></div>}
   {tab==='home'&&<><section className="hero"><div className="hero-copy"><span className="eyebrow">YOUTH LEADERS NETWORK · GUSAU</span><h1>Ideas into action.<br/><em>Leaders into impact.</em></h1><p>A platform for youth leadership, community service, learning and constructive participation across Zamfara State.</p><div className="hero-actions"><button className="btn light" onClick={()=>setTab('register')}>Apply for membership <span>→</span></button><button className="btn ghost" onClick={()=>setTab('announcements')}>Explore plans</button></div></div><div className="hero-art"><div className="orbit orbit1"></div><div className="orbit orbit2"></div><div className="hero-card"><span className="card-icon">✦</span><b>BUILDING LEADERS</b><small>Empowering youth. Serving communities.</small><div className="mini-bars"><i></i><i></i><i></i><i></i><i></i></div></div><span className="floating f1">UNITY</span><span className="floating f2">SERVICE</span></div></section>
   <section className="intro"><div><span className="eyebrow dark">WHO WE ARE</span><h2>Young people. Shared purpose.</h2></div><p>YLN brings members together to exchange ideas, develop practical leadership skills and contribute to positive community initiatives. Participation in activities and support requests is voluntary.</p></section>
   <section className="feature-grid"><article><span>01</span><h3>Leadership</h3><p>Learning, mentorship and practical skills for responsible leadership.</p></article><article><span>02</span><h3>Community</h3><p>Local projects shaped by community needs and member ideas.</p></article><article><span>03</span><h3>Connection</h3><p>A respectful network for collaboration and sharing opportunities.</p></article></section>
   <section className="section-head"><div><span className="eyebrow dark">WHAT'S HAPPENING</span><h2>Latest plans & updates</h2></div><button className="textbtn" onClick={()=>setTab('announcements')}>View all →</button></section><div className="announcement-grid">{visible.slice(0,2).map(a=><Announcement key={a.id} a={a}/>)}</div></>}
   {tab==='announcements'&&<><section className="pagehero"><span className="eyebrow">MEMBER INFORMATION</span><h1>Plans & announcements</h1><p>Read activity plans, dates and ways to contribute. Cooperation requests are voluntary and should be clear about time and any costs.</p></section><div className="announcement-grid">{visible.length?visible.map(a=><Announcement key={a.id} a={a}/>):<p>No announcements have been published yet.</p>}</div></>}
   {tab==='register'&&<section className="form-layout"><div className="form-aside"><span className="eyebrow">BECOME PART OF YLN</span><h1>Start your<br/><em>membership journey.</em></h1><p>Complete the form to submit an application. An administrator will review it before membership is confirmed.</p><div className="aside-note"><b>Membership is for adults 18+</b><small>Only provide information requested on this form. Your application is not public.</small></div></div><form className="form-card" onSubmit={register}><h2>Membership application</h2><p className="muted">Fields marked * are required.</p><label>Full name *<input required maxLength="120" value={reg.name} name="name" onChange={updateReg}/></label><div className="two"><label>Email address *<input required type="email" name="email" value={reg.email} onChange={updateReg}/></label><label>Phone number *<input required type="tel" name="phone" value={reg.phone} onChange={updateReg}/></label></div><div className="two"><label>Local Government Area *<select name="lga" value={reg.lga} onChange={updateReg}>{lgas.map(x=><option key={x}>{x}</option>)}</select></label><label>Ward *<input required name="ward" value={reg.ward} onChange={updateReg}/></label></div><label>Age *<input required type="number" min="18" max="100" name="age" value={reg.age} onChange={updateReg} placeholder="You must be 18 or older"/></label><label>Create password *<input required type="password" minLength="8" autoComplete="new-password" name="password" value={reg.password} onChange={updateReg} placeholder="At least 8 characters"/><small className="muted">You will use this password to sign in to your member dashboard.</small></label><label>Bank name *<select required name="bank_code" value={reg.bank_code} onChange={e=>{const bank=banks.find(b=>b.code===e.target.value);setReg(v=>({...v,bank_code:e.target.value,bank_name:bank?.name||'',account_name:''}));setAccountVerified(false);setAccountResolved(false);setAccountLookupDeferred(false);}}><option value="">Select your bank</option>{banks.map(bank=><option key={bank.code} value={bank.code}>{bank.name}</option>)}</select></label><label>Account number *<input required type="text" inputMode="numeric" autoComplete="off" name="account_number" value={reg.account_number} onChange={e=>{setReg(v=>({...v,account_number:e.target.value.replace(/\D/g,'').slice(0,10),account_name:''}));setAccountVerified(false);setAccountResolved(false);setAccountLookupDeferred(false);}} pattern="[0-9]{10}" minLength="10" maxLength="10" placeholder="10-digit account number" title="Enter exactly 10 digits"/></label><button type="button" className="btn primary" onClick={verifyAccount} disabled={accountLoading||bankLoading||banks.length===0}>{accountLoading?'Checking account…':'Verify account name'}</button>{reg.account_name&&<div className="notice"><span>Account holder: <b>{reg.account_name}</b>{accountVerified?' — Confirm this is your name.':''}</span></div>}{accountResolved&&reg.account_name&&<label className="consent"><input type="checkbox" checked={accountVerified} onChange={e=>setAccountVerified(e.target.checked)}/> I confirm this is my correct account name.</label>}{accountLookupDeferred&&<div className="notice"><span>Bank verification is temporarily at its daily limit. You may submit now; your account will remain pending verification until an administrator checks it.</span></div>}<p className="muted">Your bank details are private and collected for YLN administration. Do not enter your PIN, password or OTP.</p><label className="consent"><input required type="checkbox" name="consent" checked={reg.consent} onChange={updateReg}/> I confirm that I am at least 18 years old and agree to the membership rules and privacy notice.</label><button className="btn primary">Submit application →</button><small className="muted">Your application is submitted securely to the YLN Supabase database.</small></form></section>}
   {tab==='contact'&&<section className="form-layout"><div className="form-aside"><span className="eyebrow">YOUR VOICE MATTERS</span><h1>Send us your<br/><em>information.</em></h1><p>Members and visitors can send questions, suggestions, corrections or requests for information to the organisation team.</p><div className="aside-note"><b>Be clear and respectful</b><small>Do not include passwords, bank details, identity numbers or other sensitive personal information.</small></div></div><form className="form-card" onSubmit={sendMessage}><h2>Contact & information form</h2><label>Your name *<input required name="name" value={msg.name} onChange={updateMsg}/></label><label>Email address *<input required type="email" name="email" value={msg.email} onChange={updateMsg}/></label><label>What is this about?<select name="topic" value={msg.topic} onChange={updateMsg}><option>General enquiry</option><option>Suggestion or feedback</option><option>Activity question</option><option>Correction to my details</option><option>Volunteer interest</option><option>Other</option></select></label><label>Message *<textarea required rows="6" maxLength="2000" name="body" value={msg.body} onChange={updateMsg} placeholder="Write your message here..."/></label><button className="btn primary">Send information →</button><small className="muted">Your message is submitted to the YLN Supabase database.</small></form></section>}
   {tab==='member'&&<MemberDashboard/>}
   {tab==='admin'&&<AdminPanel/>}
  </main>
  <footer><div className="footerbrand">YLN</div><div><b>YOUTH LEADERS NETWORK</b><p>Building Leaders, Empowering Youth, Shaping the Future.</p></div><small>Gusau, Zamfara State · Nigeria</small><small className="footer-credit">Powered by <b>Abash</b></small></footer>
 </div>
}
function Announcement({a}){return <article className="announce"><div className="announce-top"><span className="tag">{a.category}</span><span className="date">{a.date}</span></div><h3>{a.title}</h3><p>{a.body}</p><div className="announce-meta"><span>⌖ {a.place}</span>{a.time&&<span>◷ {a.time}</span>}</div><div className="cooperate"><b>Ways to cooperate</b><p>{a.help}</p>{a.skills&&<small>Useful skills: {a.skills}</small>}<small>Costs: {a.cost||'Not specified'}</small></div></article>}
createRoot(document.getElementById('root')).render(<App/>);
