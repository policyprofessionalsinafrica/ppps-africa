'use client';
import {useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import {label,type MemberRecord} from '../server/restored-types';

type Status='sending'|'sent'|'no_account'|'rate_limited'|'failed'|'not_found'|'no_email';
const statusText:Record<Status,string>={sending:'Sending…',sent:'Email sent',no_account:'No login account',rate_limited:'Rate limited — try later',failed:'Failed',not_found:'Member not found',no_email:'No valid email'};
const PAGE=50;
const validEmail=(s:string|null|undefined)=>Boolean(s&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim()));

// Admin page: pick one member or many, send each a one-time link to set a new password.
export function PasswordResetWorkspace({authenticated,members}:{authenticated:boolean;members:MemberRecord[]|null}){
 const [query,setQuery]=useState(''),[filter,setFilter]=useState<'All'|'Has login'|'No login'|'Active'>('All'),[page,setPage]=useState(1);
 const [selected,setSelected]=useState<Set<string>>(new Set()),[status,setStatus]=useState<Record<string,Status>>({}),[busy,setBusy]=useState(false),[progress,setProgress]=useState(''),[mode,setMode]=useState<'direct'|'standard'|null>(null),[batch,setBatch]=useState(10);
 useEffect(()=>{if(!authenticated)return;fetch('/api/admin/password-resets',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{if(d){setMode(d.mode);if(Number.isInteger(d.batch))setBatch(d.batch);}}).catch(()=>{});},[authenticated]);

 const rows=useMemo(()=>{
  const q=query.trim().toLowerCase();
  return (members??[]).filter(m=>{
   if(filter==='Has login'&&!m.owner_user_id)return false;
   if(filter==='No login'&&m.owner_user_id)return false;
   if(filter==='Active'&&m.legacy_status!=='active')return false;
   return !q||[m.full_name,m.email,m.membership_number??'',m.membership_tier??''].some(v=>v?.toLowerCase().includes(q));
  });
 },[members,query,filter]);
 const pages=Math.max(1,Math.ceil(rows.length/PAGE)),current=Math.min(page,pages),visible=rows.slice((current-1)*PAGE,current*PAGE);
 const sendable=(m:MemberRecord)=>validEmail(m.email);
 const allVisible=visible.filter(sendable).length>0&&visible.filter(sendable).every(m=>selected.has(m.source_record_id));
 const allMatching=rows.filter(sendable);

 function toggle(id:string){setSelected(s=>{const n=new Set(s);if(n.has(id))n.delete(id);else n.add(id);return n;});}
 function toggleVisible(){setSelected(s=>{const n=new Set(s);visible.filter(sendable).forEach(m=>allVisible?n.delete(m.source_record_id):n.add(m.source_record_id));return n;});}

 async function send(ids:string[]){
  if(!ids.length||busy)return;
  const names=(members??[]).filter(m=>ids.includes(m.source_record_id));
  const preview=names.slice(0,5).map(m=>'• '+m.full_name+' <'+m.email+'>').join('\n')+(names.length>5?'\n…and '+(names.length-5)+' more':'');
  if(!window.confirm('Send a password reset email to '+ids.length+' member'+(ids.length>1?'s':'')+'?\n\n'+preview+'\n\nEach member gets a one-time link to set a new password. Their current password keeps working until they change it.'))return;
  setBusy(true);setStatus(s=>{const n={...s};ids.forEach(id=>n[id]='sending');return n;});
  let done=0;
  try{
   for(let i=0;i<ids.length;i+=batch){
    const chunk=ids.slice(i,i+batch);setProgress('Sending '+Math.min(done+chunk.length,ids.length)+' of '+ids.length+'…');
    try{
     const r=await fetch('/api/admin/password-resets',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({members:chunk})});
     const d=await r.json().catch(()=>({}));
     if(!r.ok||!d.results){setStatus(s=>{const n={...s};chunk.forEach(id=>n[id]='failed');return n;});if(r.status===403){setProgress('Your admin session has expired. Sign in again.');return;}}
     else{setStatus(s=>({...s,...d.results}));if(d.mode)setMode(d.mode);}
    }catch{setStatus(s=>{const n={...s};chunk.forEach(id=>n[id]='failed');return n;});}
    done+=chunk.length;
   }
   setSelected(new Set());setProgress('Finished. Check the Status column for each member.');
  }finally{setBusy(false);}
 }

 if(!authenticated)return <section className="ap-panel"><p className="ap-cert-empty">Sign in as an authorized administrator to send password reset emails.</p></section>;
 if(members===null)return <section className="ap-panel"><p role="alert">Member records are unavailable. Refresh the page or sign in again.</p></section>;
 const counts=Object.values(status).reduce<Record<string,number>>((a,s)=>({...a,[s]:(a[s]??0)+1}),{});
 return <section className="ap-panel apr-panel">
  <div className="ap-panel-heading ap-workspace-heading"><div><h2>Send password reset emails</h2><p>Select members, then send. Each member receives a secure one-time link to <strong>/login/recover</strong>, where they choose a new password and are signed in.</p></div>
   <button type="button" className="ap-primary" disabled={busy||selected.size===0} onClick={()=>void send([...selected])}>{busy?'Sending…':'Send reset email'+(selected.size?' ('+selected.size+')':'')}</button></div>
  {mode==='standard'&&<p className="apr-note">Emails are sent through the standard Supabase recovery service, which limits how many can go out per hour. For large batches, set <code>SUPABASE_SERVICE_ROLE_KEY</code>, <code>RESEND_API_KEY</code> and <code>PPPS_RESEND_FROM</code> on the server so links are sent directly.</p>}
  <div className="ap-toolbar"><div className="ap-filters" aria-label="Filter members">{(['All','Active','Has login','No login'] as const).map(f=><button key={f} type="button" aria-pressed={filter===f} onClick={()=>{setFilter(f);setPage(1);}}>{f}</button>)}</div>
   <div className="ap-search"><label className="ap-visually-hidden" htmlFor="apr-search">Search members</label><input id="apr-search" type="search" placeholder="Search name, email, ID…" value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}}/>{query&&<button type="button" onClick={()=>setQuery('')}>Clear</button>}</div></div>
  <div className="apr-bar"><span>{rows.length} member{rows.length===1?'':'s'} · <strong>{selected.size}</strong> selected</span>
   <button type="button" className="ap-secondary" disabled={busy||allMatching.length===0} onClick={()=>setSelected(new Set(allMatching.map(m=>m.source_record_id)))}>Select all {allMatching.length} matching</button>
   <button type="button" className="ap-secondary" disabled={busy||selected.size===0} onClick={()=>setSelected(new Set())}>Clear selection</button>
   {progress&&<span className="apr-progress" role="status">{progress}</span>}
   {Object.keys(counts).length>0&&!busy&&<span className="apr-summary">{Object.entries(counts).map(([k,v])=><span key={k} className={'apr-chip apr-'+k}>{statusText[k as Status]}: {v}</span>)}</span>}</div>
  <div className="apr-table-wrap"><table className="apr-table"><thead><tr><th><input type="checkbox" aria-label="Select all on this page" checked={allVisible} disabled={busy} onChange={toggleVisible}/></th><th>Member</th><th>Email</th><th>Tier</th><th>Login</th><th>Status</th><th/></tr></thead>
   <tbody>{visible.length===0?<tr><td colSpan={7} className="apr-empty">No members match.</td></tr>:visible.map(m=>{const id=m.source_record_id,ok=sendable(m),st=status[id];return <tr key={id} className={selected.has(id)?'apr-selected':''}>
    <td><input type="checkbox" aria-label={'Select '+m.full_name} checked={selected.has(id)} disabled={!ok||busy} onChange={()=>toggle(id)}/></td>
    <td><Link href={'/admin/members/'+id}>{m.full_name}</Link><small>{m.membership_number??'—'}{m.archived_at?' · archived':''}</small></td>
    <td>{ok?m.email:<span className="apr-muted">{m.email||'No email'}</span>}</td>
    <td>{m.membership_tier??'—'}<small>{label(m.legacy_status)}</small></td>
    <td>{m.owner_user_id?<span className="apr-chip apr-sent">Linked</span>:<span className="apr-chip apr-muted-chip">Not linked</span>}</td>
    <td>{st?<span className={'apr-chip apr-'+st}>{statusText[st]}</span>:<span className="apr-muted">—</span>}</td>
    <td><button type="button" className="ap-secondary" disabled={!ok||busy} onClick={()=>void send([id])}>Send</button></td></tr>;})}</tbody></table></div>
  {pages>1&&<div className="apr-pager"><button type="button" className="ap-secondary" disabled={current<=1} onClick={()=>setPage(current-1)}>‹ Previous</button><span>Page {current} of {pages}</span><button type="button" className="ap-secondary" disabled={current>=pages} onClick={()=>setPage(current+1)}>Next ›</button></div>}
  <p className="ap-muted">“No login account” means the email has never been registered on the website; ask that member to register or invite them first. Members who did not request a reset can ignore the email — their password does not change unless they use the link.</p>
 </section>;
}
