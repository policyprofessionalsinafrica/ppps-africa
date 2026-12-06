'use client';
import {TurnstileWidget} from '../turnstile-widget';
import {useActionState} from 'react';
import {sendAcademyEnquiry,type EnquiryState} from './enquiry-actions';
export function EnquiryForm({kind,programmes}:{kind:'corporate'|'application';programmes:string[]}){
 const [s,action,pending]=useActionState<EnquiryState,FormData>(sendAcademyEnquiry,{ok:false,message:''});
 const corp=kind==='corporate';
 if(s.ok)return <p className="af-ok" role="status">{s.message}</p>;
 return <form className="af-form" action={action}><input type="hidden" name="kind" value={kind}/>
  {corp&&<label>Organization Name *<input name="organisation" required maxLength={120} placeholder="Ministry of Finance"/></label>}
  <label>{corp?'Contact Name *':'Full Name *'}<input name="name" required maxLength={120} autoComplete="name" placeholder="Jane Wanjiku"/></label>
  <label>Email Address *<input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="jane@example.org"/></label>
  <label>Phone Number<input name="phone" maxLength={40} autoComplete="tel" placeholder="+254 700 000 000"/></label>
  <label>Programme of Interest<select name="programme" defaultValue=""><option value="">{corp?'Customised programme / not sure yet':'Not sure yet'}</option>{programmes.map(p=><option key={p}>{p}</option>)}</select></label>
  <label>Message<textarea name="message" rows={5} maxLength={2000} placeholder={corp?'Tell us about your organisation, the training you need and the number of participants.':'Tell us about your role and what you would like to learn.'}/></label>
  <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="af-hp"/>
  <TurnstileWidget resetKey={s}/>
  {s.message&&<p className="af-err" role="alert">{s.message}</p>}
  <button type="submit" disabled={pending}>{pending?'Sending…':corp?'Submit Request':'Send application'}</button></form>;
}
