'use client';
import {TurnstileWidget} from '../turnstile-widget';
import {useActionState} from 'react';
import {sendContact,type ContactState} from './actions';
export function ContactForm(){const [s,action,pending]=useActionState<ContactState,FormData>(sendContact,{ok:false,message:''});
 if(s.ok)return <p className="ct-ok" role="status">{s.message}</p>;
 return <form className="ct-form" action={action}>
  <label>Name<input name="name" maxLength={120} required autoComplete="name" placeholder="Your full name"/></label>
  <label>Email<input name="email" type="email" maxLength={254} required autoComplete="email" placeholder="you@example.com"/></label>
  <label>Message<textarea name="message" maxLength={3000} rows={6} required placeholder="Tell us what's on your mind…"/></label>
  <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="ct-hp"/>
  <TurnstileWidget resetKey={s}/>
  {s.message&&<p className="ct-err" role="alert">{s.message}</p>}
  <button type="submit" disabled={pending}>{pending?'Sending…':'Send message'}</button></form>;}
