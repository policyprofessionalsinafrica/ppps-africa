'use client';
import {useActionState,useEffect,useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {saveEventAction,setEventStatusAction,updateProgrammeAction,programmeDocAction,updateOfferingAction,setOfferingStatusAction,categoryAction,reviewerAction,roundAction,teamAction,contentAction,galleryAction,orderAction,cohortAction,bookingAction,conferenceConfigAction,trainingAction,refundAction,nominationAction,createProgrammeAction,createOfferingAction,agencyAction,promoAction,type SaveResult} from './manage-actions';
import type {ReviewerRow,RoundRow,TeamRow,ContentRow,GalleryRow,OrderRow,CohortRow,BookingRow,ConferenceConfig,TrainingResource,RefundRow,NominationRow,EventRecord,ProgrammeRecord,OfferingRecord,Category,Agency,PromoCode} from '../server/restored-types';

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
  <label>{lbl('Programme',true)}<input name="title" defaultValue={row.title} required/></label><label>{lbl('Pillar',true)}<input name="pillar" defaultValue={row.pillar} required/></label><label>{lbl('Eligibility',true)}<input name="eligibility" defaultValue={row.eligibility} required/></label><label>{lbl('Certificate title')}<input name="certificate_title" defaultValue={row.certificate_title??''}/></label><label>{lbl('Summary')}<textarea name="summary" rows={3} defaultValue={row.summary??''}/></label>
  <div className="ppsk-form-actions"><button className="ap-primary" disabled={pending}>Save Programme</button></div><Msg r={r}/></form>;
}
export function OfferingForm({row}:{row:OfferingRecord}){
 const [r,act,pending]=useActionState(updateOfferingAction,null);
 return <form action={act} className="ppsk-form"><input type="hidden" name="id" value={row.source_id}/>
  <label>{lbl('Starts',true)}<input name="starts_on" type="date" defaultValue={row.starts_on} required/></label><label>{lbl('Ends',true)}<input name="ends_on" type="date" defaultValue={row.ends_on} required/></label>
  <label>{lbl('Mode',true)}<input name="mode" defaultValue={row.mode} required/></label><label>{lbl('Venue')}<input name="venue" defaultValue={row.venue??''}/></label>
  <label>{lbl('Fee (USD)')}<input name="fee_usd" type="number" min={0} defaultValue={row.fee_usd??''}/></label><label>{lbl('Fee (KES)')}<input name="fee_kes" type="number" min={0} defaultValue={row.fee_kes??''}/></label><label>{lbl('Capacity (blank = unlimited)')}<input name="capacity" type="number" min={0} defaultValue={row.capacity??''}/></label><label>{lbl('Session days')}<input name="session_days" defaultValue={row.session_days??''}/></label>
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

export function NewProgramme({elearning=false}:{elearning?:boolean}){
 const [r,act,pending]=useActionState(createProgrammeAction,null);
 return <details><summary className="ap-primary ppsk-action">+ New Programme</summary><form action={act} className="ppsk-form">{elearning&&<input type="hidden" name="mode" value="e_learning"/>}<label>{lbl('Programme',true)}<input name="title" required/></label><label>{lbl('Pillar',true)}<input name="pillar" required/></label><label>{lbl('Eligibility')}<input name="eligibility" defaultValue="Open"/></label><div className="ppsk-form-actions"><button className="ap-primary" disabled={pending}>Create Programme</button></div><Msg r={r}/></form></details>;
}
export function NewOffering({titles}:{titles:string[]}){
 const [r,act,pending]=useActionState(createOfferingAction,null);
 return <details><summary className="ap-primary ppsk-action">+ New Offering</summary><form action={act} className="ppsk-form"><label>{lbl('Programme',true)}<select name="programme" required defaultValue=""><option value="" disabled>Select…</option>{titles.map(t=><option key={t}>{t}</option>)}</select></label><label>{lbl('Starts',true)}<input name="starts_on" type="date" required/></label><label>{lbl('Ends',true)}<input name="ends_on" type="date" required/></label><label>{lbl('Mode')}<input name="mode" defaultValue="Physical Training"/></label><div className="ppsk-form-actions"><button className="ap-primary" disabled={pending}>Create Offering</button></div><Msg r={r}/></form></details>;
}

export function TrainingLive({rows}:{rows:TrainingResource[]}){
 const router=useRouter();const [open,setOpen]=useState(false);const [editing,setEditing]=useState<string|null>(null);const [busy,start]=useTransition();
 const [r,act,pending]=useActionState(async(p:SaveResult|null,f:FormData)=>{const x=await trainingAction(p,f);if(x.ok){setOpen(false);router.refresh();}return x;},null);
 const [er,eact,epending]=useActionState(async(p:SaveResult|null,f:FormData)=>{const x=await trainingAction(p,f);if(x.ok){setEditing(null);router.refresh();}return x;},null);
 const del=(c:TrainingResource)=>{if(!window.confirm('Delete "'+c.name+'"?'))return;start(async()=>{const f=new FormData();f.set('op','delete');f.set('id',c.id);f.set('url',c.file_url);const x=await trainingAction(null,f);if(x.ok)router.refresh();else window.alert(x.message);});};
 const fd=(d:string)=>{const x=new Date(d+'T00:00:00Z');return String(x.getUTCDate()).padStart(2,'0')+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sept','Oct','Nov','Dec'][x.getUTCMonth()]+' '+x.getUTCFullYear();};
 return <div className="ppsk-page"><Link prefetch={false} className="ppsk-back" href="/admin/academy">← Academy</Link><header className="ppsk-head"><h2>Training Resources</h2><p className="ap-muted">Academy-wide downloadable documents. Label them as “Category: Title” to group them on the public page.</p></header>
  <button type="button" className="ap-primary ppsk-action" onClick={()=>setOpen(!open)}>+ Add Resource</button>
  {open&&<form action={act} className="ppsk-form"><input type="hidden" name="op" value="add"/><label>{lbl('File',true)}<input type="file" name="file" required/></label><label>{lbl('File name',true)}<input name="name" required/></label><label>{lbl('Category')}<input name="category"/></label><label>{lbl('Order')}<input name="order" type="number" defaultValue={0}/></label><div className="ppsk-form-actions"><button className="ap-primary" disabled={pending}>{pending?'Uploading…':'Upload'}</button></div><Msg r={r}/></form>}
  <div className="ap-invoice-table-wrap"><table className="ap-invoice-table"><thead><tr><th>FILE NAME</th><th>CATEGORY</th><th>ORDER</th><th>ADDED</th><th>ACTIONS</th></tr></thead><tbody>{rows.map(c=>editing===c.id?<tr key={c.id}><td colSpan={5}><form action={eact} className="ppsk-form"><input type="hidden" name="op" value="edit"/><input type="hidden" name="id" value={c.id}/><label>{lbl('File name')}<input name="name" defaultValue={c.name} required/></label><label>{lbl('Category')}<input name="category" defaultValue={c.category??''}/></label><label>{lbl('Order')}<input name="order" type="number" defaultValue={c.position}/></label><div className="ppsk-form-actions"><button className="ap-primary" disabled={epending}>Save</button><button type="button" className="ap-secondary" onClick={()=>setEditing(null)}>Cancel</button></div><Msg r={er}/></form></td></tr>:<tr key={c.id}><td>{c.name}</td><td>{c.category??'—'}</td><td>{c.position}</td><td>{fd(c.added_on)}</td><td><a className="ap-secondary" href={c.file_url} download>Download</a> <button type="button" className="ap-secondary" onClick={()=>setEditing(c.id)}>Edit</button> <button type="button" className="ap-secondary" disabled={busy} onClick={()=>del(c)}>Delete</button></td></tr>)}</tbody></table></div>{!rows.length&&<div className="ap-empty" role="status"><h3>No resources yet.</h3></div>}</div>;
}
function useDecide(fn:(id:string,to:string)=>Promise<SaveResult>){const router=useRouter();const [busy,start]=useTransition();return {busy,go:(id:string,to:string,ask:string)=>{if(!window.confirm(ask))return;start(async()=>{const x=await fn(id,to);if(x.ok)router.refresh();else window.alert(x.message);});}};}
const kes=(m:number)=>'KES '+(m/100).toLocaleString('en-KE');
export function RefundsLive({rows}:{rows:RefundRow[]}){
 const d=useDecide(refundAction);const [tab,setTab]=useState('All');const tabs=['All','Requested','Approved','Declined','Processed'];const n=(t:string)=>t==='All'?rows.length:rows.filter(x=>x.status===t.toLowerCase()).length;const shown=rows.filter(x=>tab==='All'||x.status===tab.toLowerCase());
 return <div className="ppsk-page"><header className="ppsk-head"><h2>Refunds</h2><p className="ap-muted">Review and process refund requests. Refunds are auto-created when a membership is rejected.</p></header>
  <section className="ppsk-group"><p className="ap-label">OVERVIEW</p><div className="ap-metrics">{[['Requested','Awaiting approval decision'],['Approved','Pending physical payment'],['Processed','Payment sent to member']].map(([t,c])=><div className="ap-metric" key={t}><span className="ap-label">{t}</span><strong className="ap-metric-number"><span className="ap-metric-value">{n(t)}</span></strong><span className="ap-muted">{c}</span></div>)}</div></section>
  <div className="ap-filters">{tabs.map(t=><button type="button" key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t.toUpperCase()} <span className="ppsk-count">{n(t)}</span></button>)}</div>
  <div className="ap-invoice-table-wrap"><table className="ap-invoice-table"><thead><tr><th>CATEGORY / REASON</th><th>AUTHORITY</th><th>AMOUNT</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{shown.map(x=><tr key={x.id}><td>{x.reason}</td><td>{x.authority}</td><td>{kes(x.amount_minor)}</td><td>{x.status.toUpperCase()}</td><td>{x.status==='requested'&&<><button type="button" className="ap-secondary" disabled={d.busy} onClick={()=>d.go(x.id,'approved','Approve this refund?')}>Approve</button> <button type="button" className="ap-secondary" disabled={d.busy} onClick={()=>d.go(x.id,'declined','Decline this refund?')}>Decline</button></>}{x.status==='approved'&&<button type="button" className="ap-secondary" disabled={d.busy} onClick={()=>d.go(x.id,'processed','Mark as paid out (processed)?')}>Mark processed</button>}</td></tr>)}</tbody></table></div><p className="ap-muted">SHOWING {shown.length} OF {rows.length} RECORDS — PAGE 1</p></div>;
}
export function NominationsLive({rows}:{rows:NominationRow[]}){
 const d=useDecide(nominationAction);const [tab,setTab]=useState('All');const tabs=[['All',''],['Submitted','submitted'],['Under Review','under_review'],['Awarded','awarded'],['Declined','declined']];const n=(v:string)=>v?rows.filter(x=>x.status===v).length:rows.length;const shown=rows.filter(x=>tab==='All'||x.status===tabs.find(t=>t[0]===tab)![1]);
 const fd=(s:string)=>{const x=new Date(s+'T00:00:00Z');return x.getUTCDate()+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sept','Oct','Nov','Dec'][x.getUTCMonth()]+' '+x.getUTCFullYear();};
 return <div className="ppsk-page"><header className="ppsk-head"><h2>Honorary Nominations</h2><p className="ap-muted">Review nominations submitted by members. Awarding promotes the nominee to Honorary tier with lifetime status.</p></header>
  <section className="ppsk-group"><p className="ap-label">OVERVIEW</p><div className="ap-metrics">{[['Submitted','Awaiting initial review','submitted'],['Under Review','Forwarded to committee','under_review'],['Awarded','Promoted to Honorary','awarded'],['Declined','Not approved','declined']].map(([t,c,v])=><div className="ap-metric" key={t}><span className="ap-label">{t}</span><strong className="ap-metric-number"><span className="ap-metric-value">{n(v)}</span></strong><span className="ap-muted">{c}</span></div>)}</div></section>
  <div className="ap-filters">{tabs.map(([t,v])=><button type="button" key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t.toUpperCase()} <span className="ppsk-count">{n(v)}</span></button>)}</div>
  <div className="ap-invoice-table-wrap"><table className="ap-invoice-table"><thead><tr><th>NOMINEE</th><th>NOMINATOR</th><th>STATUS</th><th>SUBMITTED</th><th>ACTIONS</th></tr></thead><tbody>{shown.map(x=><tr key={x.id}><td>{x.nominee}</td><td>{x.nominator}</td><td>{x.status.replace('_',' ').toUpperCase()}</td><td>{fd(x.submitted_on)}</td><td>{x.status==='submitted'&&<button type="button" className="ap-secondary" disabled={d.busy} onClick={()=>d.go(x.id,'under_review','Move to committee review?')}>Review</button>}{x.status==='under_review'&&<button type="button" className="ap-secondary" disabled={d.busy} onClick={()=>d.go(x.id,'awarded','Award honorary status to '+x.nominee+'?')}>Award</button>}{(x.status==='submitted'||x.status==='under_review')&&<> <button type="button" className="ap-secondary" disabled={d.busy} onClick={()=>d.go(x.id,'declined','Decline this nomination?')}>Decline</button></>}</td></tr>)}</tbody></table></div><p className="ap-muted">SHOWING {shown.length} OF {rows.length} RECORDS — PAGE 1</p></div>;
}

const dmy=(v:string)=>{const x=new Date(v+'T00:00:00Z');return x.getUTCDate()+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sept','Oct','Nov','Dec'][x.getUTCMonth()]+' '+x.getUTCFullYear();};
export function CohortsLive({rows}:{rows:CohortRow[]}){
 const router=useRouter();const [open,setOpen]=useState(false);const [busy,start]=useTransition();
 const [r,act,pending]=useActionState(async(p:SaveResult|null,f:FormData)=>{const x=await cohortAction(p,f);if(x.ok){setOpen(false);router.refresh();}return x;},null);
 const flip=(c:CohortRow)=>start(async()=>{const f=new FormData();f.set('op','status');f.set('id',c.id);f.set('to',c.status==='active'?'closed':'active');const x=await cohortAction(null,f);if(x.ok)router.refresh();else window.alert(x.message);});
 return <div className="ppsk-page"><header className="ppsk-head"><h2>Cohorts</h2><p className="ap-muted">Manage cohorts and link them to conference events.</p></header>
  <button type="button" className="ap-primary ppsk-action" onClick={()=>setOpen(!open)}>+ New Cohort</button>
  {open&&<form action={act} className="ppsk-form"><label>{lbl('Cohort name',true)}<input name="name" required/></label><label>{lbl('Slots per stage')}<input name="slots" type="number" min={0} defaultValue={3}/></label><div className="ppsk-form-actions"><button className="ap-primary" disabled={pending}>Create Cohort</button></div><Msg r={r}/></form>}
  <div className="ap-invoice-table-wrap"><table className="ap-invoice-table"><thead><tr><th>COHORT</th><th>CREATED</th><th>STATUS</th><th>STAGE</th><th>SLOTS</th><th></th></tr></thead><tbody>{rows.map(c=><tr key={c.id}><td>{c.name}</td><td>Created {dmy(c.created_on)}</td><td>{c.status.toUpperCase()}</td><td>{c.stage.toUpperCase()}</td><td>{c.slots_per_stage} /stage</td><td><button type="button" className="ap-secondary" disabled={busy} onClick={()=>flip(c)}>{c.status==='active'?'Close cohort':'Reopen cohort'}</button></td></tr>)}</tbody></table></div>{!rows.length&&<div className="ap-empty" role="status"><h3>No cohorts yet.</h3></div>}</div>;
}
export function BookingsLive({rows,titles}:{rows:BookingRow[];titles:string[]}){
 const router=useRouter();const [open,setOpen]=useState(false);
 const [r,act,pending]=useActionState(async(p:SaveResult|null,f:FormData)=>{const x=await bookingAction(p,f);if(x.ok){setOpen(false);router.refresh();}return x;},null);
 return <div className="ppsk-page"><Link prefetch={false} className="ppsk-back" href="/admin/academy">← Academy</Link><header className="ppsk-head"><h2>Institutional Bookings</h2><p className="ap-muted">Bulk seat purchases for organisations.</p></header>
  <button type="button" className="ap-primary ppsk-action" onClick={()=>setOpen(!open)}>+ New Booking</button>
  {open&&<form action={act} className="ppsk-form"><label>{lbl('Organisation',true)}<input name="organisation" required/></label><label>{lbl('Offering',true)}<select name="offering" required defaultValue=""><option value="" disabled>Select…</option>{titles.map(t=><option key={t}>{t}</option>)}</select></label><label>{lbl('Seats',true)}<input name="seats" type="number" min={1} required/></label><div className="ppsk-form-actions"><button className="ap-primary" disabled={pending}>Create Booking</button></div><Msg r={r}/></form>}
  <div className="ap-invoice-table-wrap"><table className="ap-invoice-table"><thead><tr><th>ORGANISATION</th><th>OFFERING</th><th>SEATS</th><th>CREATED</th></tr></thead><tbody>{rows.map(b=><tr key={b.id}><td>{b.organisation}</td><td>{b.offering_title}</td><td>{b.seats}</td><td>{dmy(b.created_on)}</td></tr>)}</tbody></table></div></div>;
}
const defaultConcept=`International Conference on Public Policy & Innovation (ICPPI 2027)
Transforming Governance through Innovation, Evidence, and Inclusive Policy Practice

The International Conference on Public Policy & Innovation (ICPPI 2027) is a premier global platform that brings together policymakers, government institutions, academia, researchers, innovators, development partners, private sector leaders, and emerging professionals to explore practical solutions for the future of governance.

Hosted in Nairobi, Kenya, the conference will foster meaningful dialogue, showcase innovative ideas, promote evidence-informed policymaking, and strengthen strategic partnerships that drive sustainable development across Africa and beyond.

Call for Papers: Researchers, practitioners, policymakers, innovators, and emerging scholars are invited to submit original research papers, policy papers, case studies, and implementation experiences aligned with the conference theme and sub-themes.

Abstract Deadline: TBA
Conference Dates: 17 - 21 May 2027`;
export function ConfigLive({cfg,events}:{cfg:ConferenceConfig;events:string[]}){
 const router=useRouter();
 const mk=()=>useActionState(async(p:SaveResult|null,f:FormData)=>{const x=await conferenceConfigAction(p,f);if(x.ok)router.refresh();return x;},null);
 const [r1,a1,p1]=mk(),[r2,a2,p2]=mk(),[r3,a3,p3]=mk(),[r4,a4,p4]=mk();
 return <div className="ppsk-page"><header className="ppsk-head"><h2>Configuration</h2><p className="ap-muted">Global settings for this conference cycle. Changes take effect immediately.</p></header>
  <form action={a1} className="ppsk-form"><input type="hidden" name="section" value="identity"/>
   <label>{lbl('CONFERENCE NAME')}<input name="name" defaultValue={cfg.name}/></label><label>{lbl('THEME')}<input name="theme" defaultValue={cfg.theme}/></label><label>{lbl('VENUE')}<input name="venue" defaultValue={cfg.venue}/></label>
   <label>{lbl('START DATE')}<input name="start" type="date" defaultValue={cfg.start}/></label><label>{lbl('END DATE')}<input name="end" type="date" defaultValue={cfg.end}/></label>
   <div className="ppsk-form-actions"><button className="ap-primary" disabled={p1}>Save Identity</button></div><Msg r={r1}/></form>
  <form action={a2} className="ppsk-form"><input type="hidden" name="section" value="content"/><p className="ap-label">CONCEPT NOTE</p><p className="ap-muted">Displayed summary on the public conference page.</p>
   <textarea name="concept" rows={16} defaultValue={cfg.concept??defaultConcept}/><div className="ppsk-form-actions"><button className="ap-primary" disabled={p2}>Save Content</button></div><Msg r={r2}/></form>
  <form action={a3} className="ppsk-form"><input type="hidden" name="section" value="submissions"/><p className="ap-label">SUBMISSIONS</p><p className="ap-muted">Controls the public submission window and fee requirements.</p>
   <label>{lbl('OPENS AT')}<input name="opens_at" type="datetime-local" defaultValue={cfg.opens_at}/><small className="ap-muted">Schedules the toggle below to auto-open at this date — only takes effect if the toggle is currently off.</small></label>
   <label className="ppsk-check"><input type="checkbox" name="accept" defaultChecked={cfg.accept}/> Accept submissions</label><small className="ap-muted">This is the live gate — the API blocks or allows submissions based on this toggle alone.</small>
   <label>{lbl('SUBMISSION DEADLINE')}<input name="deadline" type="datetime-local" defaultValue={cfg.deadline}/><small className="ap-muted">Leave blank to show &quot;TBA&quot; on the landing page.</small></label>
   <p className="ap-label">REQUIRE REVIEW FEE</p><label>{lbl('KES')}<input name="fee_kes" defaultValue={cfg.fee_kes}/></label><label>{lbl('USD')}<input name="fee_usd" defaultValue={cfg.fee_usd}/></label>
   <div className="ppsk-form-actions"><button className="ap-primary" disabled={p3}>Save Submissions</button></div><Msg r={r3}/></form>
  <form action={a4} className="ppsk-form"><input type="hidden" name="section" value="review"/><p className="ap-label">REVIEW ROUNDS &amp; EVENT</p><p className="ap-muted">Set at the start of the review cycle. Rarely changed.</p>
   <label>{lbl('REVIEWERS PER ROUND')}<input name="reviewers" type="number" min={1} max={20} defaultValue={cfg.reviewers}/></label>
   <label>{lbl('LINKED EVENT')}<select name="linked_event" defaultValue={cfg.linked_event}><option value="">— No linked event —</option>{events.map((e,i)=><option key={i}>{e}</option>)}</select></label>
   <div className="ppsk-form-actions"><button className="ap-primary" disabled={p4}>Save Review &amp; Event</button></div><Msg r={r4}/></form></div>;
}

const cfg:Record<string,{title:string;eyebrow:string;intro?:string;add:string;empty:string;warn?:string}>={
 news:{title:'News Articles',eyebrow:'EDITORIAL · CONTENT',intro:'Articles published to the public news page.',add:'New Article',empty:'NO ARTICLES YET — Write your first article to get started.'},
 journal:{title:'Journal Issues',eyebrow:'EDITORIAL',add:'+ New Issue',empty:'NO ISSUES YET — Create the first issue. Issues start as drafts. Add articles, then publish when ready.'},
 campaigns:{title:'Campaigns',eyebrow:'EDITORIAL · CONTENT',intro:'Time-sensitive communications — events, workshops, announcements — sent directly to members.',add:'New Campaign',empty:'NO CAMPAIGNS YET — Create your first campaign to get started.',warn:'Publishing makes the campaign visible on the public site. This screen does not send email to members.'}};
export function ContentLive({kind,rows}:{kind:'news'|'journal'|'campaigns';rows:ContentRow[]}){
 const c=cfg[kind];const router=useRouter();const [open,setOpen]=useState(false);const [editing,setEditing]=useState<string|null>(null);const [busy,start]=useTransition();
 const [r,act,pending]=useActionState(async(p:SaveResult|null,f:FormData)=>{const x=await contentAction(p,f);if(x.ok){setOpen(false);setEditing(null);router.refresh();}return x;},null);
 const run=(op:string,id:string,ask?:string)=>{if(ask&&!window.confirm(ask))return;start(async()=>{const f=new FormData();f.set('kind',kind);f.set('op',op);f.set('id',id);const x=await contentAction(null,f);if(x.ok)router.refresh();else window.alert(x.message);});};
 const form=(row?:ContentRow)=><form action={act} className="ppsk-form"><input type="hidden" name="kind" value={kind}/><input type="hidden" name="op" value={row?'edit':'add'}/>{row&&<input type="hidden" name="id" value={row.id}/>}<label>{lbl('Title',true)}<input name="title" defaultValue={row?.title} required/></label><label>{lbl('Content')}<textarea name="body" rows={8} defaultValue={row?.body}/></label><div className="ppsk-form-actions"><button className="ap-primary" disabled={pending}>{row?'Save':'Save as draft'}</button>{row&&<button type="button" className="ap-secondary" onClick={()=>setEditing(null)}>Cancel</button>}</div><Msg r={r}/></form>;
 return <div className="ppsk-page"><header className="ppsk-head"><p className="ap-label">{c.eyebrow}</p><h2>{c.title}</h2>{c.intro&&<p className="ap-muted">{c.intro}</p>}</header>
  {c.warn&&<div className="ppsk-warning" role="note"><strong>NOTE</strong><p>{c.warn}</p></div>}
  <button type="button" className="ap-primary ppsk-action" onClick={()=>setOpen(!open)}>{c.add}</button>{open&&form()}
  {rows.length?<div className="ap-invoice-table-wrap"><table className="ap-invoice-table"><thead><tr><th>TITLE</th><th>STATUS</th><th>CREATED</th><th>ACTIONS</th></tr></thead><tbody>{rows.map(x=>editing===x.id?<tr key={x.id}><td colSpan={4}>{form(x)}</td></tr>:<tr key={x.id}><td><strong>{x.title}</strong></td><td>{x.status.toUpperCase()}</td><td>{dmy(x.created_at.slice(0,10))}</td><td><button type="button" className="ap-secondary" onClick={()=>setEditing(x.id)}>Edit</button> {x.status==='draft'?<button type="button" className="ap-secondary" disabled={busy} onClick={()=>run('publish',x.id,'Publish "'+x.title+'"?')}>Publish</button>:<button type="button" className="ap-secondary" disabled={busy} onClick={()=>run('unpublish',x.id)}>Unpublish</button>} <button type="button" className="ap-secondary" disabled={busy} onClick={()=>run('delete',x.id,'Delete "'+x.title+'"?')}>Delete</button></td></tr>)}</tbody></table></div>:<div className="ap-empty" role="status"><h3>{c.empty.split(' — ')[0]}</h3><p>{c.empty.split(' — ')[1]}</p></div>}</div>;
}
export function GalleryLive({rows}:{rows:GalleryRow[]}){
 const router=useRouter();const [open,setOpen]=useState(false);const [tab,setTab]=useState('All');const [busy,start]=useTransition();
 const [r,act,pending]=useActionState(async(p:SaveResult|null,f:FormData)=>{const x=await galleryAction(p,f);if(x.ok){setOpen(false);router.refresh();}return x;},null);
 const shown=rows.filter(x=>tab==='All'||x.category===tab.toLowerCase());
 return <div className="ppsk-page"><header className="ppsk-head"><p className="ap-label">EDITORIAL</p><h2>Gallery</h2></header>
  <div className="ap-filters">{['All','Events','Partnerships','Programs'].map(t=><button type="button" key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t.toUpperCase()}</button>)}</div>
  <button type="button" className="ap-primary ppsk-action" onClick={()=>setOpen(!open)}>+ Upload Photo</button>
  {open&&<form action={act} className="ppsk-form"><label>{lbl('Photo',true)}<input type="file" name="file" accept="image/jpeg,image/png,image/webp" required/></label><label>{lbl('Caption')}<input name="caption"/></label><label>{lbl('Category',true)}<select name="category" defaultValue="events"><option value="events">Events</option><option value="partnerships">Partnerships</option><option value="programs">Programs</option></select></label><div className="ppsk-form-actions"><button className="ap-primary" disabled={pending}>{pending?'Uploading…':'Upload'}</button></div><Msg r={r}/></form>}
  {shown.length?<div className="ap-quick-grid">{shown.map(g=><figure key={g.id} className="ap-module-card"><img src={g.image_url} alt={g.caption||'Gallery photo'} style={{maxWidth:'100%',height:160,objectFit:'cover'}}/><figcaption>{g.caption||'—'} <small className="ap-muted">{g.category}</small><br/><button type="button" className="ap-secondary" disabled={busy} onClick={()=>{if(!window.confirm('Delete this photo?'))return;start(async()=>{const f=new FormData();f.set('op','delete');f.set('id',g.id);f.set('url',g.image_url);const x=await galleryAction(null,f);if(x.ok)router.refresh();else window.alert(x.message);});}}>Delete</button></figcaption></figure>)}</div>:<div className="ap-empty" role="status"><h3>NO PHOTOS</h3><p>No gallery photos uploaded yet.</p></div>}</div>;
}
export function OrdersLive({rows,events}:{rows:OrderRow[];events:string[]}){
 const router=useRouter();const [open,setOpen]=useState(false);const [tab,setTab]=useState('All');const [busy,start]=useTransition();
 const [r,act,pending]=useActionState(async(p:SaveResult|null,f:FormData)=>{const x=await orderAction(p,f);if(x.ok){setOpen(false);router.refresh();}return x;},null);
 const n=(t:string)=>t==='All'?rows.length:rows.filter(x=>x.status===t.toLowerCase()).length;const shown=rows.filter(x=>tab==='All'||x.status===tab.toLowerCase());
 return <div className="ppsk-page"><header className="ppsk-head"><p className="ap-label">EVENTS · REGISTRATIONS</p><h2>Institutional Orders</h2><p className="ap-muted">Group registrations for organisations. One invoice per order — settled offline.</p></header>
  <button type="button" className="ap-primary ppsk-action" onClick={()=>setOpen(!open)}>+ New Order</button>
  {open&&<form action={act} className="ppsk-form"><label>{lbl('Organisation',true)}<input name="organisation" required/></label><label>{lbl('Event',true)}<select name="event" required defaultValue=""><option value="" disabled>Select…</option>{events.map((e,i)=><option key={i}>{e}</option>)}</select></label><label>{lbl('Seats',true)}<input name="seats" type="number" min={1} required/></label><div className="ppsk-form-actions"><button className="ap-primary" disabled={pending}>Create Order</button></div><Msg r={r}/></form>}
  <div className="ap-filters">{['All','Unpaid','Paid'].map(t=><button type="button" key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t.toUpperCase()} ({n(t)})</button>)}</div>
  {shown.length?<div className="ap-invoice-table-wrap"><table className="ap-invoice-table"><thead><tr><th>ORGANISATION</th><th>EVENT</th><th>SEATS</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{shown.map(o=><tr key={o.id}><td>{o.organisation}</td><td>{o.event_title}</td><td>{o.seats}</td><td>{o.status.toUpperCase()}</td><td>{o.status==='unpaid'&&<button type="button" className="ap-secondary" disabled={busy} onClick={()=>{if(!window.confirm('Mark this order as paid? This records settlement only; it does not issue an invoice.'))return;start(async()=>{const f=new FormData();f.set('op','pay');f.set('id',o.id);const x=await orderAction(null,f);if(x.ok)router.refresh();else window.alert(x.message);});}}>Mark paid</button>}</td></tr>)}</tbody></table></div>:<div className="ap-empty" role="status"><h3>No institutional orders yet.</h3></div>}
  <p className="ap-muted">{shown.length} of {rows.length} orders — page 1</p></div>;
}

export function ReviewersLive({kind,rows}:{kind:'reviewer'|'judge';rows:ReviewerRow[]}){
 const router=useRouter();const [open,setOpen]=useState(false);const [tab,setTab]=useState('Pending');const [busy,start]=useTransition();
 const mine=rows.filter(x=>x.kind===kind);const tabs=['Pending','Approved','Rejected','All'];const n=(t:string)=>t==='All'?mine.length:mine.filter(x=>x.status===t.toLowerCase()).length;const shown=mine.filter(x=>tab==='All'||x.status===tab.toLowerCase());
 const [r,act,pending]=useActionState(async(p:SaveResult|null,f:FormData)=>{const x=await reviewerAction(p,f);if(x.ok){setOpen(false);router.refresh();}return x;},null);
 const set=(id:string,to:string)=>start(async()=>{const f=new FormData();f.set('op','set');f.set('id',id);f.set('to',to);const x=await reviewerAction(null,f);if(x.ok)router.refresh();else window.alert(x.message);});
 const j=kind==='judge';
 return <div className="ppsk-page"><header className="ppsk-head"><h2>{j?'Judge Applications':'Reviewer Applications'}</h2><p className="ap-muted">{j?'Approve judges before they can be assigned to evaluate innovations.':'Approve reviewers before they can be assigned to submissions.'}</p></header>
  <div className="ap-filters">{tabs.map(t=><button type="button" key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t.toUpperCase()} <span className="ppsk-count">{n(t)}</span></button>)}</div>
  <button type="button" className="ap-secondary" onClick={()=>setOpen(!open)}>+ Add {j?'judge':'reviewer'}</button>
  {open&&<form action={act} className="ppsk-form"><input type="hidden" name="kind" value={kind}/><label>{lbl('Name',true)}<input name="name" required/></label><label>{lbl('Email',true)}<input name="email" type="email" required/></label><label className="ppsk-check"><input type="checkbox" name="approved"/> Approve immediately</label><div className="ppsk-form-actions"><button className="ap-primary" disabled={pending}>Add</button></div><Msg r={r}/></form>}
  {shown.length?<div className="ap-invoice-table-wrap"><table className="ap-invoice-table"><thead><tr><th>NAME</th><th>EMAIL</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{shown.map(x=><tr key={x.id}><td><strong>{x.name}</strong>{x.profile?.affiliation&&<><br/><small>{x.profile.affiliation}</small></>}{x.profile?.focus&&<><br/><small>{x.profile.focus}</small></>}{x.profile?.categories?.length?<><br/><small className="ap-muted">{x.profile.categories.join(' · ')}</small></>:null}{x.profile?.role&&<><br/><small>{x.profile.role}</small></>}{x.profile?.cv_url&&<><br/><a href={x.profile.cv_url} target="_blank" rel="noopener noreferrer">View CV / Profile →</a></>}{x.profile?.years!==undefined&&<><br/><small>{x.profile.years} yrs exp.</small></>}{x.profile?.max_per_round!==undefined&&<><br/><small>Max {x.profile.max_per_round}/round</small></>}</td><td>{x.email}</td><td>{x.status.toUpperCase()}</td><td>{x.status!=='approved'&&<button type="button" className="ap-secondary" disabled={busy} onClick={()=>set(x.id,'approved')}>Approve</button>} {x.status!=='rejected'&&<button type="button" className="ap-secondary" disabled={busy} onClick={()=>{if(window.confirm('Reject '+x.name+'?'))set(x.id,'rejected');}}>Reject</button>}</td></tr>)}</tbody></table></div>:<div className="ap-empty" role="status"><h3>No {tab.toLowerCase()==='all'?'':tab.toLowerCase()+' '}applications.</h3></div>}</div>;
}
export function RoundsLive({rows,reviewers}:{rows:RoundRow[];reviewers:ReviewerRow[]}){
 const router=useRouter();const [open,setOpen]=useState(false);const [busy,start]=useTransition();
 const [r,act,pending]=useActionState(async(p:SaveResult|null,f:FormData)=>{const x=await roundAction(p,f);if(x.ok){setOpen(false);router.refresh();}return x;},null);
 const approved=reviewers.filter(x=>x.kind==='reviewer'&&x.status==='approved');
 const out=(id:string,to:string)=>{const notes=window.prompt('Notes for the author (optional)')??'';start(async()=>{const f=new FormData();f.set('op','outcome');f.set('id',id);f.set('to',to);f.set('notes',notes);const x=await roundAction(null,f);if(x.ok)router.refresh();else window.alert(x.message);});};
 return <div className="ppsk-page"><header className="ppsk-head"><h2>Review Rounds</h2><p className="ap-muted">All review rounds across all submissions. Go to a submission to open new rounds, assign reviewers, or record outcomes.</p></header>
  <button type="button" className="ap-primary ppsk-action" onClick={()=>setOpen(!open)}>Open Round</button>
  {open&&<form action={act} className="ppsk-form"><input type="hidden" name="slug" value="b3cb33d2-6844-4565-a36a-b207827ac4c8"/><input type="hidden" name="title" value="public policy today"/><label>{lbl('Submission')}<select disabled><option>public policy today</option></select></label><label>{lbl('Reviewer')}<select name="reviewer" defaultValue=""><option value="">Unassigned</option>{approved.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><div className="ppsk-form-actions"><button className="ap-primary" disabled={pending}>Open Round</button></div><Msg r={r}/></form>}
  {rows.length?<div className="ap-invoice-table-wrap"><table className="ap-invoice-table"><thead><tr><th>SUBMISSION</th><th>ROUND</th><th>REVIEWER</th><th>OUTCOME</th><th>ACTIONS</th></tr></thead><tbody>{rows.map(x=><tr key={x.id}><td>{x.submission_title}</td><td>{x.round_no}</td><td>{reviewers.find(v=>v.id===x.reviewer_id)?.name??'Unassigned'}</td><td>{x.outcome.toUpperCase()}{x.notes?<><br/><small className="ap-muted">{x.notes}</small></>:null}</td><td>{x.outcome==='open'&&['advance','revise','reject'].map(o=><button type="button" key={o} className="ap-secondary" disabled={busy} onClick={()=>out(x.id,o)}>{o[0].toUpperCase()+o.slice(1)}</button>)}</td></tr>)}</tbody></table></div>:<div className="ap-empty" role="status"><h3>No review rounds yet. Open the first round from a submission detail page.</h3></div>}
  <Link prefetch={false} className="ap-secondary" href="/admin/conference/submissions">Go to Submissions →</Link></div>;
}
export function TeamLive({rows}:{rows:TeamRow[]}){
 const router=useRouter();const [busy,start]=useTransition();
 const [r,act,pending]=useActionState(async(p:SaveResult|null,f:FormData)=>{const x=await teamAction(p,f);if(x.ok)router.refresh();return x;},null);
 return <div className="ppsk-page"><header className="ppsk-head"><p className="ap-label">EDITORIAL · ADMINISTRATION</p><h2>Team Management</h2><p className="ap-muted">Grant or revoke editorial dashboard access for PPPSK members.</p></header>
  <form action={act} className="ppsk-form" key={rows.length}><p className="ap-label">ADD MEMBER</p><label>{lbl('Email',true)}<input name="email" type="email" required/></label><div className="ppsk-form-actions"><button className="ap-primary" disabled={pending}>Add</button></div><Msg r={r}/></form>
  <p className="ap-label">CURRENT EDITORIAL TEAM</p>{rows.length?<ul className="ppsk-rows">{rows.map(x=><li key={x.id}><span>{x.email}</span><button type="button" className="ap-secondary" disabled={busy} onClick={()=>{if(!window.confirm('Remove '+x.email+'?'))return;start(async()=>{const f=new FormData();f.set('op','remove');f.set('id',x.id);const y=await teamAction(null,f);if(y.ok)router.refresh();});}}>Remove</button></li>)}</ul>:<div className="ap-empty" role="status"><h3>No editorial team members yet.</h3></div>}
  <p className="ap-muted">This list records who should have editorial access. It does not yet change what these people can open.</p></div>;
}

export function ProgrammeDocs({slug,docs}:{slug:string;docs:(string|{name:string;url?:string})[]}){
 const router=useRouter();const [r,act,pending]=useActionState(programmeDocAction,null);const [open,setOpen]=useState(false);const [rr,rem,rp]=useActionState(programmeDocAction,null);
 useEffect(()=>{if(r?.ok||rr?.ok){setOpen(false);router.refresh();}},[r,rr,router]);
 const list=docs.map(d=>typeof d==='string'?{name:d}:d);
 return <div><div className="ppsk-row-between"><h3>Documents</h3><button type="button" className="ap-secondary" onClick={()=>setOpen(!open)}>{open?'Cancel':'Upload Document'}</button></div>
  {open&&<form action={act} className="ppsk-form"><input type="hidden" name="slug" value={slug}/><input type="hidden" name="op" value="upload"/><label>{lbl('Title')}<input name="name" maxLength={250}/></label><label>{lbl('File',true)}<input name="file" type="file" required/></label><div className="ppsk-form-actions"><button className="ap-primary" disabled={pending}>Upload</button></div><Msg r={r}/></form>}
  {list.length?<ul className="ppsk-doc-list">{list.map((d,i)=><li key={i}><span>FILE</span> <strong>{d.name}</strong> {d.url?<a href={d.url} target="_blank" rel="noreferrer">Download</a>:<span className="ap-muted">No file attached</span>} <form action={rem} style={{display:'inline'}}><input type="hidden" name="slug" value={slug}/><input type="hidden" name="op" value="remove"/><input type="hidden" name="index" value={i}/><button className="ap-danger" disabled={rp}>Remove</button></form></li>)}</ul>:<p className="ap-muted">No documents uploaded yet.</p>}<Msg r={rr}/></div>;
}

export function OfferingStatus({id,status}:{id:string;status:string}){
 const router=useRouter();const [v,setV]=useState(status);const [msg,setMsg]=useState('');const [p,start]=useTransition();
 return <span><select aria-label="Change status" value={v} disabled={p} onChange={e=>{const n=e.target.value;setV(n);start(async()=>{const r=await setOfferingStatusAction(id,n);setMsg(r.message??'');if(r.ok)router.refresh();});}}>{['draft','published','closed','completed','cancelled'].map(s=><option key={s} value={s}>{s[0].toUpperCase()+s.slice(1)}</option>)}</select> {msg&&<span className="ap-muted">{msg}</span>}</span>;
}
