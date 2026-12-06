'use client';
import {TurnstileWidget} from '../turnstile-widget';
import {useActionState,useRef,useState} from 'react';
import {submitEnquiry,type EnquiryState} from './actions';
import {useFormDraft} from '../form-draft';
type Props={kind:'internship'|'volunteer'|'spontaneous'|'donation'|'sponsorship'|'partnership';tier?:string;label:string;title?:string;cv?:boolean;org?:boolean;alt?:boolean};
/** A button that opens a short form; the answers are saved for the Secretariat in Admin → Opportunities & Partnerships. */
export function EnquiryButton({kind,tier='',label,title,cv=false,org=false,alt=false}:Props){
 const [open,setOpen]=useState(false);const ref=useRef<HTMLFormElement>(null);
 const [s,action,pending]=useActionState<EnquiryState,FormData>(submitEnquiry,{ok:false,message:''});
 useFormDraft(ref,'enquiry-'+kind+'-'+tier,open&&!s.ok);
 const id='enq-'+kind+'-'+tier.replace(/\W+/g,'-');
 return <div className="gi-enq">
  <button type="button" className={'gi-btn'+(alt?' alt':'')} aria-expanded={open} aria-controls={id} onClick={()=>setOpen(o=>!o)}>{label}</button>
  {open&&<div id={id} className="gi-form" role="region" aria-label={title??label}>
   {s.ok?<p className="gi-ok" role="status">{s.message}</p>:
   <form ref={ref} action={action}>
    <h4>{title??label}</h4>
    <input type="hidden" name="kind" value={kind}/><input type="hidden" name="tier" value={tier}/>
    <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{position:'absolute',left:'-9999px',height:0,width:0,opacity:0}}/>
    <TurnstileWidget resetKey={s}/>
    <label>Full name<input name="name" required maxLength={200} autoComplete="name"/></label>
    <label>Email address<input name="email" type="email" required maxLength={254} autoComplete="email"/></label>
    <label>Phone (optional)<input name="phone" type="tel" maxLength={40} autoComplete="tel"/></label>
    {org&&<label>Organisation<input name="org" maxLength={200} autoComplete="organization"/></label>}
    <label>Message<textarea name="message" required minLength={10} maxLength={4000} rows={4} placeholder={kind==='internship'?'Tell us about your studies, interests and preferred placement area.':kind==='volunteer'?'Tell us how you would like to help and when you are available.':kind==='spontaneous'?'Tell us the kind of role you are interested in and your experience.':'Tell us about your organisation or interest and how we can help.'}/></label>
    {cv&&<label>CV (PDF or Word, max 5 MB, optional)<input name="file" type="file" accept=".pdf,.doc,.docx,application/pdf"/></label>}
    {s.message&&<p className="gi-err" role="alert">{s.message}</p>}
    <div className="gi-form-actions"><button className="gi-btn" type="submit" disabled={pending}>{pending?'Sending…':'Send'}</button><button type="button" className="gi-btn alt" onClick={()=>setOpen(false)}>Cancel</button></div>
   </form>}
  </div>}
 </div>;
}
