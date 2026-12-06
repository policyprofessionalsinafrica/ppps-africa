'use client';
import {useActionState,useRef} from 'react';
import {useFormDraft} from '../form-draft';
import Link from 'next/link';
import {submitConference,type ConferenceState} from './actions';
type Role={id:string;title:string};
export function ConferenceForm({role,tracks}:{role:Role;tracks:string[]}){
 const [s,action,pending]=useActionState<ConferenceState,FormData>(submitConference,{ok:false,message:''});
 const ref=useRef<HTMLFormElement>(null);useFormDraft(ref,'conference-'+role.id,true);
 const author=role.id==='author',innovator=role.id==='innovator',review=role.id==='reviewer'||role.id==='judge';
 if(s.ok)return <div className="conf-notice" role="status"><h3>Submission received</h3><p>{s.message}</p><p><Link href="/conference">Back to the conference page</Link></p></div>;
 return <form ref={ref} action={action} key={role.id}>
  <input type="hidden" name="role" value={role.id}/>
  <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{position:'absolute',left:'-9999px',height:0,width:0,opacity:0}}/>
  <fieldset><legend>Contact details</legend><div className="conf-form-grid">
   <label>First name<input name="first" required maxLength={100} autoComplete="given-name"/></label>
   <label>Last name<input name="last" required maxLength={100} autoComplete="family-name"/></label>
   <label>Email address<input name="email" type="email" required maxLength={254} autoComplete="email"/></label>
   <label>Phone number<input name="phone" type="tel" maxLength={40} autoComplete="tel"/></label>
   <label>Organisation / affiliation<input name="org" required maxLength={200} autoComplete="organization"/></label>
   <label>Country<input name="country" required maxLength={100} autoComplete="country-name"/></label></div></fieldset>
  <fieldset><legend>{author?'Paper details':innovator?'Innovation details':'Professional background'}</legend>
   <label>{author?'Paper title':innovator?'Innovation title':'Area of expertise'}<input name="title" required maxLength={300}/></label>
   {author&&<label>Conference track<select name="category" required defaultValue=""><option value="" disabled>Select a track</option>{tracks.map(t=><option key={t} value={t}>{t}</option>)}</select></label>}
   <label>{author?'Abstract (up to 6,000 characters)':innovator?'Solution description':'Additional information'}<textarea name="text" rows={6} required={!review} minLength={review?undefined:50} maxLength={6000}/></label>
   {author&&<label>Keywords (comma separated, up to 8)<input name="keywords" maxLength={300}/></label>}
   {author&&<label>Co-authors (names and affiliations, optional)<textarea name="coauthors" rows={2} maxLength={1000}/></label>}
   {(author||innovator)&&<label>{author?'Full paper or extended abstract':'Supporting document'} (PDF or Word, max 10 MB)<input name="file" type="file" accept=".pdf,.doc,.docx,application/pdf"/></label>}
   <label className="conf-consent"><input name="consent" type="checkbox" required/> I have read the participation requirements and applicable website policies.</label></fieldset>
  {s.message&&<p className="conf-notice" role="alert">{s.message}{s.existing&&<> <Link href={'/login/recover?existing=1&email='+encodeURIComponent(s.existing)}>Reset password</Link> · <Link href="/login">Sign in</Link></>}</p>}
  <div className="conf-actions"><button className="conf-button" type="submit" disabled={pending}>{pending?'Submitting…':author?'Submit paper':'Submit application'}</button>
   <a className="conf-button secondary" href={'mailto:info@pppsk.org?subject='+encodeURIComponent('ICPPI 2027 – '+role.title)}>Email enquiries</a></div>
 </form>;
}
