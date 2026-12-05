'use client';
import {useActionState,useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {saveEventAction,setEventStatusAction,updateProgrammeAction,updateOfferingAction,categoryAction,createProgrammeAction,createOfferingAction,agencyAction,promoAction,type SaveResult} from './manage-actions';
import type {EventRecord,ProgrammeRecord,OfferingRecord,Category,Agency,PromoCode} from '../server/restored-types';

function Msg({r}:{r:SaveResult|null}){return r?<p role={r.ok?'status':'alert'} className={r.ok?'ap-muted':'ap-error'}>{r.message}</p>:null;}
const lbl=(t:string,req=false)=><span className="ap-label">{t}{req?' *':''}</span>;

export function EventStatusButtons({event}:{event:EventRecord}){
 const router=useRouter();const [pending,start]=useTransition();const [msg,setMsg]=useState('');
 function go(status:string,confirmText?:string){if(confirmText&&!window.confirm(confirmText))return;start(async()=>{const r=await setEventStatusAction(event.source_id,status);setMsg(r.ok?'':r.message);if(r.ok)router.refresh();});}
 return <>{(event.status==='draft'||event.status==='closed')&&<button type="button" className="ap-secondary" disabled={pending} onClick={()=>go('published')}>{event.status==='closed'?'Reopen':'Publish'}</button>}
  {event.status==='published'&&<button type="button" className="ap-secondary" disabled={pending} onClick={()=>go('closed','Close registrations for "'+event.title+'"?')}>Close</button>}
  {event.status!=='cancelled'&&<button type="button" className="ap-secondary" disabled={pending} onClick={()=>go('cancelled','Cancel "'+event.title+'"? It will be marked cancelled.')}>Cancel</button>}{msg&&<small role="alert">{msg}</small>}</>;
}
export function EventForm({event}:{event?:EventRecord}){
 const [r,act,pending]=useActionState(saveEventAction,null);
 return <form action={act} className="ppsk-form">{event&&<input type="hidden" name="id" value={event.source_id}/>}
  <label>{lbl('Title',true)}<input name="title" defaultValue={event?.title} required/></label>
  <label>{lbl('Start date & time',true)}<input name="starts_at" type="datetime-local" defaultValue={event?.starts_at??''} required/></label>
  <label>{lbl('End date & time',true)}<input name="ends_at" type="datetime-local" defaultValue={event?.ends_at??''} required/></label>
  <label>{lbl('Venue')}<input name="venue" defaultValue={event?.venue}/></label>
  <label>{lbl('Description')}<textarea name="description" rows={5} defaultValue={event?.description??''}/></label>
  {!event&&<label>{lbl('Pricing',true)}<select name="pricing" required defaultValue=""><option value="" disabled>Select…</option><option>Free Event</option><option>Paid Event</option></select><small className="ap-muted">You must explicitly set the pricing model before publishing.</small></label>}
  <label>{lbl('Event capacity')}<input name="capacity" inputMode="numeric" defaultValue={event?.capacity??''}/><small className="ap-muted">Registrations beyond this number go to the waitlist automatically.</small></label>
  <div className="ppsk-form-actions"><button type="submit" className="ap-primary" disabled={pending}>{event?'Save Event':'Create Event'}</button><Link prefetch={false} className="ap-secondary" href="/admin/events">Cancel</Link></div>
  {!event&&<p className="ap-muted">Events are created as Draft. Add ticket types on the next page, then publish when ready.</p>}<Msg r={r}/></form>;
}
export function ProgrammeForm({row}:{row:ProgrammeRecord}){
 const [r,act,pending]=useActionState(updateProgrammeAction,null);
 return <form action={act} className="ppsk-form"><input type="hidden" name="slug" value={row.slug}/>
  <label>{lbl('Programme',true)}<input name="title" defaultValue={row.title} required/></label><label>{lbl('Pillar',true)}<input name="pillar" defaultValue={row.pillar} required/></label><label>{lbl('Eligibility',true)}<input name="eligibility" defaultValue={row.eligibility} required/></label>
  <div className="ppsk-form-actions"><button className="ap-primary" disabled={pending}>Save Programme</button></div><Msg r={r}/></form>;
}
export function OfferingForm({row}:{row:OfferingRecord}){
 const [r,act,pending]=useActionState(updateOfferingAction,null);
 return <form action={act} className="ppsk-form"><input type="hidden" name="id" value={row.source_id}/>
  <label>{lbl('Starts',true)}<input name="starts_on" type="date" defaultValue={row.starts_on} required/></label><label>{lbl('Ends',true)}<input name="ends_on" type="date" defaultValue={row.ends_on} required/></label>
  <label>{lbl('Mode',true)}<input name="mode" defaultValue={row.mode} required/></label>
  <label>{lbl('Status',true)}<select name="status" defaultValue={row.status}>{['published','draft','closed','completed','cancelled'].map(s=><option key={s} value={s}>{s[0].toUpperCase()+s.slice(1)}</option>)}</select></label>
  <div className="ppsk-form-actions"><button className="ap-primary" disabled={pending}>Save Offering</button></div><Msg r={r}/></form>;
}
function Toggle({action,id,active,label}:{action:(s:SaveResult|null,f:FormData)=>Promise<SaveResult>;id:string;active:boolean;label:string}){
 const router=useRouter();const [pending,start]=useTransition();
 return <button type="button" className="ap-secondary" disabled={pending} onClick={()=>start(async()=>{const f=new FormData();f.set('op','toggle');f.set('id',id);f.set('to',active?'0':'1');const r=await action(null,f);if(r.ok)router.refresh();else window.alert(r.message);})}>{active?'Deactivate':'Activate'} {label}</button>;
}
export function CategoriesLive({rows}:{rows:Category[]}){
 const router=useRouter();const [name,setName]=useState('');const [r,act,pending]=useActionState(async(p:SaveResult|null,f:FormData)=>{const x=await categoryAction(p,f);if(x.ok){setName('');router.refresh();}return x;},null);
 const [editing,setEditing]=useState<string|null>(null);const [edit,setEdit]=useState('');const [busy,start]=useTransition();
 const run=(op:string,id:string,extra:Record<string,string>={})=>start(async()=>{const f=new FormData();f.set('op',op);f.set('id',id);Object.entries(extra).forEach(([k,v])=>f.set(k,v));const x=await categoryAction(null,f);if(x.ok){setEditing(null);router.refresh();}else window.alert(x.message);});
 return <div className="ppsk-page"><header className="ppsk-head"><h2>Submission Categories</h2><p className="ap-muted">Authors choose a category when submitting. Reviewers are matched to categories they qualify for.</p></header>
  <form action={act} className="ppsk-form"><p className="ap-label">NEW CATEGORY</p>
   <label>{lbl('NAME')}<input name="name" value={name} maxLength={50} onChange={e=>setName(e.target.value)} required/><small className="ap-muted">{name.length} / 50</small></label>
   <label>{lbl('SLUG')}<input readOnly value={name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')} placeholder="(auto-generated)"/></label>
   <label className="ppsk-check"><input type="checkbox" name="active" defaultChecked/> Active</label>
   <div className="ppsk-form-actions"><button type="submit" className="ap-primary" disabled={pending}>Add Category</button></div><Msg r={r}/></form>
  <div className="ap-invoice-table-wrap"><table className="ap-invoice-table"><thead><tr><th>NAME / SLUG</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{rows.map(c=><tr key={c.id}><td>{editing===c.id?<input value={edit} onChange={e=>setEdit(e.target.value)} aria-label="Category name"/>:<><strong>{c.name}</strong><br/><small className="ap-muted">{c.slug}</small></>}</td><td><span className={'ap-status '+(c.active?'ap-status-paid':'ap-status-void')}>{c.active?'Active':'Inactive'}</span></td>
   <td>{editing===c.id?<><button type="button" className="ap-primary" disabled={busy||!edit.trim()} onClick={()=>run('edit',c.id,{name:edit.trim()})}>Save</button> <button type="button" className="ap-secondary" onClick={()=>setEditing(null)}>Cancel</button></>:<><button type="button" className="ap-secondary" onClick={()=>{setEditing(c.id);setEdit(c.name);}}>Edit</button> <button type="button" className="ap-secondary" disabled={busy} onClick={()=>run('toggle',c.id,{to:c.active?'0':'1'})}>{c.active?'Deactivate':'Activate'}</button> <button type="button" className="ap-secondary" disabled={busy} onClick={()=>{if(window.confirm('Delete "'+c.name+'"?'))run('delete',c.id);}}>Delete</button></>}</td></tr>)}</tbody></table></div></div>;
}
export function AgenciesLive({rows}:{rows:Agency[]}){
 const router=useRouter();const [r,act,pending]=useActionState(async(p:SaveResult|null,f:FormData)=>{const x=await agencyAction(p,f);if(x.ok)router.refresh();return x;},null);
 return <div className="ppsk-page"><header className="ppsk-head"><p className="ap-label">EVENTS · MARKETING</p><h2>Agencies</h2><p className="ap-muted">Marketing agencies that generate promo and referral codes. Deactivate to prevent new codes from being issued.</p></header>
  <form action={act} className="ppsk-form" key={rows.length}><p className="ap-label">NEW AGENCY</p><label>{lbl('Name',true)}<input name="name" required/></label><label>{lbl('Contact email')}<input name="email" type="email"/></label><label>{lbl('Contact phone')}<input name="phone" type="tel"/></label><label className="ppsk-check"><input type="checkbox" name="active" defaultChecked/> Active</label>
   <div className="ppsk-form-actions"><button className="ap-primary" disabled={pending}>Add Agency</button></div><Msg r={r}/></form>
  {rows.length?<div className="ap-invoice-table-wrap"><table className="ap-invoice-table"><thead><tr><th>NAME</th><th>EMAIL</th><th>PHONE</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{rows.map(a=><tr key={a.id}><td>{a.name}</td><td>{a.contact_email??'—'}</td><td>{a.contact_phone??'—'}</td><td>{a.active?'Active':'Inactive'}</td><td><Toggle action={agencyAction} id={a.id} active={a.active} label=""/></td></tr>)}</tbody></table></div>:<div className="ap-empty" role="status"><h3>No agencies yet. Create one above.</h3></div>}
  <p className="ap-muted">{rows.length} agenc{rows.length===1?'y':'ies'} total</p></div>;
}
export function PromoCodesLive({rows,agencies}:{rows:PromoCode[];agencies:Agency[]}){
 const router=useRouter();const [filter,setFilter]=useState('');const active=agencies.filter(a=>a.active);
 const [r,act,pending]=useActionState(async(p:SaveResult|null,f:FormData)=>{const x=await promoAction(p,f);if(x.ok)router.refresh();return x;},null);
 const shown=rows.filter(c=>!filter||c.agency_id===filter);
 return <div className="ppsk-page"><header className="ppsk-head"><p className="ap-label">EVENTS · MARKETING</p><h2>Promo Codes</h2><p className="ap-muted">Attribution codes tied to agencies. Codes are stored uppercase and matched case-insensitively at registration.</p></header>
  <form action={act} className="ppsk-form" key={rows.length}><p className="ap-label">NEW PROMO CODE</p><label>{lbl('Agency',true)}<select name="agency" required defaultValue=""><option value="" disabled>Select agency…</option>{active.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
   <label>{lbl('Code',true)}<input name="code" required style={{textTransform:'uppercase'}}/></label><label>{lbl('Valid from',true)}<input name="from" type="date" required/></label><label>{lbl('Valid until',true)}<input name="until" type="date" required/></label><label className="ppsk-check"><input type="checkbox" name="active" defaultChecked/> Active</label>
   <div className="ppsk-form-actions"><button className="ap-primary" disabled={pending||!active.length}>Add Code</button></div><Msg r={r}/></form>
  <label className="ppsk-select">{lbl('Filter by agency')}<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="">All agencies</option>{agencies.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label><p className="ap-muted">{shown.length} codes</p>
  {shown.length?<div className="ap-invoice-table-wrap"><table className="ap-invoice-table"><thead><tr><th>CODE</th><th>AGENCY</th><th>VALID</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{shown.map(c=><tr key={c.id}><td><strong>{c.code}</strong></td><td>{agencies.find(a=>a.id===c.agency_id)?.name??'—'}</td><td>{c.valid_from} → {c.valid_until}</td><td>{c.active?'Active':'Inactive'}</td><td><Toggle action={promoAction} id={c.id} active={c.active} label=""/></td></tr>)}</tbody></table></div>:<div className="ap-empty" role="status"><h3>No promo codes yet. Create one above.</h3></div>}
  {!active.length&&<p className="ap-muted">No active agencies found — create an agency first before adding promo codes.</p>}</div>;
}

export function NewProgramme(){
 const [r,act,pending]=useActionState(createProgrammeAction,null);
 return <details><summary className="ap-primary ppsk-action">+ New Programme</summary><form action={act} className="ppsk-form"><label>{lbl('Programme',true)}<input name="title" required/></label><label>{lbl('Pillar',true)}<input name="pillar" required/></label><label>{lbl('Eligibility')}<input name="eligibility" defaultValue="Open"/></label><div className="ppsk-form-actions"><button className="ap-primary" disabled={pending}>Create Programme</button></div><Msg r={r}/></form></details>;
}
export function NewOffering({titles}:{titles:string[]}){
 const [r,act,pending]=useActionState(createOfferingAction,null);
 return <details><summary className="ap-primary ppsk-action">+ New Offering</summary><form action={act} className="ppsk-form"><label>{lbl('Programme',true)}<select name="programme" required defaultValue=""><option value="" disabled>Select…</option>{titles.map(t=><option key={t}>{t}</option>)}</select></label><label>{lbl('Starts',true)}<input name="starts_on" type="date" required/></label><label>{lbl('Ends',true)}<input name="ends_on" type="date" required/></label><label>{lbl('Mode')}<input name="mode" defaultValue="Physical Training"/></label><div className="ppsk-form-actions"><button className="ap-primary" disabled={pending}>Create Offering</button></div><Msg r={r}/></form></details>;
}
