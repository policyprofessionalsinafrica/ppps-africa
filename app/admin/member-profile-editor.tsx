'use client';
import {useState,type FormEvent,type ReactNode} from 'react';
import {useRouter} from 'next/navigation';
import type {MemberRecord,MemberProfile} from '../server/restored-types';
import {needsPlanSelection} from '../server/membership-plan';
type Key=Exclude<keyof MemberProfile,'member_id'|'supporting_documents'|'id_number_hint'|'conference_reference'>;
type FieldDef={key:Key;label:string;kind?:'date'|'tel'|'long'|'select';options?:string[];hint?:string};
const groups:{title:string;icon:string;adminOnly?:boolean;fields:FieldDef[]}[]=[
 {title:'Personal information',icon:'person',fields:[{key:'gender',label:'Gender',kind:'select',options:['Male','Female','Other / Prefer not to say']},{key:'date_of_birth',label:'Date of birth',kind:'date'},{key:'phone',label:'Phone',kind:'tel'},{key:'id_type',label:'ID type',kind:'select',options:['National ID','Passport','Other']}]},
 {title:'Location & background',icon:'geo-alt',fields:[{key:'country',label:'Country'},{key:'county_region',label:'County / region'},{key:'brief_profile',label:'Brief profile',kind:'long'}]},
 {title:'Professional details',icon:'briefcase',fields:[{key:'organisation',label:'Organisation'},{key:'position',label:'Position'},{key:'sector',label:'Sector'},{key:'years_experience',label:'Years of experience'},{key:'expertise',label:'Areas of expertise',kind:'long',hint:'One area per line.'},{key:'motivation',label:'Motivation for joining',kind:'long'}]},
 {title:'Membership dates',icon:'calendar3',adminOnly:true,fields:[{key:'applied_on',label:'Applied on',kind:'date'},{key:'active_from',label:'Active from',kind:'date'},{key:'expires_on',label:'Expires on',kind:'date'}]}
];
export function MemberProfileEditor({member,profile,self=false,hero}:{member:MemberRecord;profile:MemberProfile|null;self?:boolean;hero?:ReactNode}){
 const router=useRouter();const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const choosePlan=self&&needsPlanSelection(member);
 const visible=groups.filter(g=>!self||!g.adminOnly);
 async function save(e:FormEvent<HTMLFormElement>){e.preventDefault();const fd=new FormData(e.currentTarget);const values:Record<string,unknown>={};for(const g of visible)for(const {key} of g.fields){const value=String(fd.get(key)??'').trim();values[key]=key==='expertise'?value.split('\n').map(x=>x.trim()).filter(Boolean):value||null;}
 if(!window.confirm('Save the edited profile for this member?'))return;
 setBusy(true);setMessage('');try{const r=await fetch(self?'/api/account/profile':'/api/admin/members/manage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'edit',member:member.source_record_id,name:fd.get('full_name'),profile:values})});const d=await r.json();if(!r.ok||!d.ok)throw Error(d.error||'Save failed');setOpen(false);setMessage('Profile saved.');router.refresh();}catch(e){setMessage(e instanceof Error?e.message:'Save failed');}finally{setBusy(false);}
 }
 async function archive(){if(!window.confirm('Delete this profile? It will be archived and can only be restored by an administrator. Financial and document records will be retained.'))return;setBusy(true);setMessage('');try{const r=await fetch(self?'/api/account/profile':'/api/admin/members/manage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'archive',ids:[member.source_record_id],confirmation:'ARCHIVE'})});const d=await r.json();if(!r.ok||!d.ok)throw Error(d.error||'Unable to delete profile');setOpen(false);setMessage('Profile archived.');if(!self)router.push('/admin/members');router.refresh();}catch(e){setMessage(e instanceof Error?e.message:'Unable to delete profile');}finally{setBusy(false);}}
 const actions=member.archived_at?<p className="ap-muted">Archived member. Restore from the directory before editing.</p>:<div className="ap-pe-actions">
  {choosePlan?<a className="ap-pe-btn" href="/plans"><i className="bi bi-pencil-square" aria-hidden="true"/> Edit profile</a>:self?<a className="ap-pe-btn" href="/register?edit=1"><i className="bi bi-pencil-square" aria-hidden="true"/> Edit profile</a>:<button type="button" className={'ap-pe-btn'+(open?'':' ap-pe-btn-primary')} disabled={busy} aria-expanded={open} onClick={()=>{setOpen(!open);setMessage('')}}><i className={'bi bi-'+(open?'x-lg':'pencil-square')} aria-hidden="true"/> {open?'Close editor':'Edit profile'}</button>}
  <button type="button" className="ap-pe-btn ap-pe-btn-danger" disabled={busy} onClick={archive}><i className="bi bi-trash3" aria-hidden="true"/> Delete profile</button>
 </div>;
 const status=<>{choosePlan&&<p className="ap-muted">Choose your membership plan before editing your profile.</p>}{message&&<p className="ap-pe-message" role="status">{message}</p>}</>;
 const form=open&&!choosePlan&&!member.archived_at&&<form className="ap-pe-form" onSubmit={save}>
  <div className="ap-pe-intro"><i className="bi bi-info-circle" aria-hidden="true"/><p>Account email, membership number, payments and documents are not changed here.</p></div>
  <fieldset className="ap-pe-group"><legend><i className="bi bi-person-badge" aria-hidden="true"/> Name</legend><div className="ap-pe-grid"><label className="ap-pe-field ap-pe-wide"><span>Full name</span><input name="full_name" required maxLength={200} defaultValue={member.full_name} autoComplete="off"/></label></div></fieldset>
  {visible.map(g=><fieldset key={g.title} className="ap-pe-group"><legend><i className={'bi bi-'+g.icon} aria-hidden="true"/> {g.title}</legend><div className="ap-pe-grid">{g.fields.map(f=>{const value=profile?.[f.key];const initial=Array.isArray(value)?value.join('\n'):(value as string|null|undefined)??'';
   return <label key={f.key} className={'ap-pe-field'+(f.kind==='long'?' ap-pe-wide':'')}><span>{f.label}</span>
    {f.kind==='long'?<textarea name={f.key} rows={f.key==='expertise'?4:5} maxLength={10000} defaultValue={initial}/>
    :f.kind==='select'?<select name={f.key} defaultValue={initial}><option value="">Not set</option>{[...f.options!,...(initial&&!f.options!.includes(initial)?[initial]:[])].map(o=><option key={o}>{o}</option>)}</select>
    :<input name={f.key} type={f.kind==='date'?'date':f.kind==='tel'?'tel':'text'} maxLength={500} defaultValue={initial}/>}
    {f.hint&&<small>{f.hint}</small>}</label>;})}</div></fieldset>)}
  <div className="ap-pe-footer"><button type="button" className="ap-pe-btn" disabled={busy} onClick={()=>setOpen(false)}>Cancel</button><button type="submit" className="ap-pe-btn ap-pe-btn-primary" disabled={busy}><i className="bi bi-check2" aria-hidden="true"/> {busy?'Saving…':'Save changes'}</button></div>
 </form>;
 if(hero)return <><section className="ap-pe-hero">{hero}<div className="ap-pe-hero-actions">{actions}</div></section>{status}{form&&<section className="ap-profile-card ap-pe-card"><h3>Edit profile</h3>{form}</section>}</>;
 if(self)return <section className="ap-pe-self"><div><strong>Keep your profile up to date</strong><p>Update your details at any time. Deleting archives your profile; invoices and documents are kept.</p></div>{actions}{status}</section>;
 return <section className="ap-profile-card ap-pe-card"><div className="ap-panel-heading"><h3>Manage profile</h3>{actions}</div>{status}{form}</section>;
}
