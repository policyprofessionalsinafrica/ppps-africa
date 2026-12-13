'use client';
import {useRouter} from 'next/navigation';
import {useState,type FormEvent} from 'react';
import type {Category,PolicyExpertProfile} from '../server/restored-types';

type Initial=Partial<PolicyExpertProfile>&{expertise?:string[];consent?:boolean};
const words=(s:string)=>s.trim().split(/\s+/).filter(Boolean).length;
const statusLabel:Record<string,string>={draft:'Draft',pending_review:'Awaiting administrator review',changes_requested:'Changes requested',approved:'Published in the directory',rejected:'Not approved',suspended:'Temporarily hidden',removed:'Withdrawn'};
export function PolicyExpertForm({categories,profile,eligible=true}:{categories:Category[];profile:Initial|null;eligible?:boolean}){
 const router=useRouter();const [editing,setEditing]=useState(!profile||profile.status==='draft'||profile.status==='changes_requested'||profile.status==='rejected');const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
 const [expertise,setExpertise]=useState<string[]>(profile?.expertise??[]);const [bio,setBio]=useState(profile?.biography??'');
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const payload={
  professional_designation:f.get('designation'),organisation:f.get('organisation'),sector:f.get('sector'),academic_qualifications:f.get('qualifications'),expertise,professional_experience:f.get('experience'),biography:bio,country:f.get('country'),professional_email:f.get('email'),professional_contact:f.get('contact'),linkedin_url:f.get('linkedin'),photo_url:f.get('photo'),show_email:f.get('show_email')==='on',show_contact:f.get('show_contact')==='on',consent:f.get('consent')==='on'
 };
 setBusy(true);setMessage('');try{const r=await fetch('/api/account/policy-expert',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'submit',profile:payload})});const d=await r.json();if(!r.ok||!d.ok)throw Error(d.error||'Could not save profile');setEditing(false);setMessage('Profile submitted for PPPSK review. It will appear publicly after approval.');router.refresh();}catch(e){setMessage(e instanceof Error?e.message:'Could not save your profile');}finally{setBusy(false);}}
 async function withdraw(){if(!window.confirm('Withdraw consent and remove your profile from public search?'))return;setBusy(true);setMessage('');try{const r=await fetch('/api/account/policy-expert',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'withdraw'})});const d=await r.json();if(!r.ok||!d.ok)throw Error(d.error||'Could not withdraw profile');setEditing(false);setMessage('Your consent was withdrawn. Your profile is no longer public.');router.refresh();}catch(e){setMessage(e instanceof Error?e.message:'Could not withdraw profile');}finally{setBusy(false);}}
 const check=(v:string)=>setExpertise(x=>x.includes(v)?x.filter(y=>y!==v):[...x,v]);
 if(!eligible)return <section className="px-member-panel"><div className="px-member-head"><div><span className="px-eyebrow">POLICY EXPERTS DIRECTORY</span><h3>Your membership is not currently eligible for public listing</h3><p>Only active, approved Professional Members, Senior Professional Members and Fellows can be listed. Your profile is hidden while your membership is inactive or expired.</p></div></div>{profile?.consent&&<div className="px-member-actions"><button type="button" className="px-button px-button-quiet" disabled={busy} onClick={withdraw}>Withdraw consent and remove profile</button>{message&&<span role="status">{message}</span>}</div>}</section>;
 return <section className="px-member-panel"><div className="px-member-head"><div><span className="px-eyebrow">MEMBER BENEFIT</span><h3>Join the PPPSK Policy Experts Directory</h3><p>Showcase your professional expertise and increase your visibility within the public policy community.</p></div>{profile&&<span className={'px-status px-status-'+profile.status}>{statusLabel[profile.status??'']??profile.status}</span>}</div>
  {profile?.status==='draft'&&<p className="px-review-note">PPPSK has nominated you for the directory. Your draft is private. Complete your profile and choose whether to submit it for publication.</p>}
  {profile?.status==='approved'&&!editing&&<div className="px-member-public"><p>Your consent is active and your listing is visible to the public.</p><a href={'/policy-experts/'+profile.slug}>View public profile ↗</a></div>}
  {profile?.admin_note&&profile.status==='changes_requested'&&<p className="px-review-note"><strong>PPPSK feedback:</strong> {profile.admin_note}</p>}
  {!editing&&profile&&<div className="px-member-actions"><button type="button" className="px-button px-button-light" onClick={()=>setEditing(true)}>Edit profile</button>{profile.consent&&<button type="button" className="px-button px-button-quiet" disabled={busy} onClick={withdraw}>Withdraw consent</button>}{message&&<span role="status">{message}</span>}</div>}
  {editing&&<form className="px-form" onSubmit={submit}>
   <div className="px-form-grid">
    <label>Professional designation<input name="designation" required maxLength={200} defaultValue={profile?.professional_designation??''} placeholder="e.g. Senior Policy Analyst"/></label>
    <label>Organisation or institution<input name="organisation" required maxLength={200} defaultValue={profile?.organisation??''}/></label>
    <label>Professional sector<input name="sector" required maxLength={160} defaultValue={profile?.sector??''} placeholder="e.g. Public finance, health"/></label>
    <label>Country of practice<input name="country" required maxLength={100} defaultValue={profile?.country??'Kenya'}/></label>
    <label className="px-form-wide">Academic and professional qualifications<textarea name="qualifications" required rows={3} maxLength={3000} defaultValue={profile?.academic_qualifications??''} placeholder="List relevant degrees and professional qualifications"/></label>
    <label>Years of relevant experience<input name="experience" type="number" min={0} max={70} defaultValue={profile?.professional_experience??''}/></label>
    <label>Professional headshot URL<input name="photo" type="url" maxLength={1000} defaultValue={profile?.photo_url??''} placeholder="https://…"/><small>Use a secure https image URL.</small></label>
    <label>Professional email (optional)<input name="email" type="email" maxLength={254} defaultValue={profile?.professional_email??''}/></label>
    <label>Professional contact (optional)<input name="contact" type="tel" maxLength={80} defaultValue={profile?.professional_contact??''}/></label>
    <label className="px-form-wide">LinkedIn profile (optional)<input name="linkedin" type="url" pattern="https://(www\.)?linkedin\.com/.*" maxLength={500} defaultValue={profile?.linkedin_url??''} placeholder="https://www.linkedin.com/in/your-profile"/></label>
   </div>
   <fieldset className="px-expertise-pick"><legend>Areas of policy expertise <span>Select up to 10</span></legend><div>{categories.filter(c=>c.active).map(c=><label key={c.id}><input type="checkbox" checked={expertise.includes(c.name)} disabled={!expertise.includes(c.name)&&expertise.length>=10} onChange={()=>check(c.name)}/><span>{c.name}</span></label>)}</div></fieldset>
   <label className="px-form-wide">Professional biography <span className="px-word-count">{words(bio)} words · aim for 100–200</span><textarea name="biography" value={bio} onChange={e=>setBio(e.target.value)} required rows={7} maxLength={4000} placeholder="Summarise your policy work, leadership, accomplishments and the engagements you can support."/></label>
   <fieldset className="px-privacy"><legend>Public contact preferences</legend><label><input name="show_email" type="checkbox" defaultChecked={profile?.show_email??false}/> Show my professional email on my public profile</label><label><input name="show_contact" type="checkbox" defaultChecked={profile?.show_contact??false}/> Show my professional contact on my public profile</label></fieldset>
   <label className="px-consent"><input name="consent" type="checkbox" defaultChecked={profile?.consent??false} required/><span>I voluntarily consent to PPPSK publishing the profile information and the contact details I have individually selected above. I can withdraw consent and remove my listing at any time. See the <a href="/privacy">Privacy Policy</a>.</span></label>
   {message&&<p className="px-form-message" role="alert">{message}</p>}
   <div className="px-member-actions"><button className="px-button" disabled={busy}>{busy?'Submitting…':profile?'Submit changes for review':'Submit profile for review'}</button>{profile&&<button type="button" className="px-button px-button-light" disabled={busy} onClick={()=>setEditing(false)}>Cancel</button>}{profile?.consent&&<button type="button" className="px-button px-button-quiet" disabled={busy} onClick={withdraw}>Withdraw consent</button>}</div>
  </form>}
 </section>;
}
