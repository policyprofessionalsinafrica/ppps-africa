'use client';
import {useActionState} from 'react';
import Link from 'next/link';
import {registerOrganisation,type BookingState} from './actions';
export function BookingForm({programme,seats,currency,promo}:{programme:string;seats:string;currency:string;promo:string}){
 const [s,action,pending]=useActionState<BookingState,FormData>(registerOrganisation,{ok:false,message:''});
 return <div className="cb-card"><header><p>PPPSK Academy</p><h1>Register your organisation</h1><span>One-time setup to enable corporate booking.</span></header>
  {s.ok?<div className="cb-body"><p className="cb-ok" role="status">{s.message}</p><Link className="cb-link" href="/academy/training-calendar">← Back to training calendar</Link></div>
  :<form className="cb-body" action={action}>
   <input type="hidden" name="programme" value={programme}/><input type="hidden" name="seats" value={seats}/><input type="hidden" name="currency" value={currency}/><input type="hidden" name="promo" value={promo}/>
   <label><span>Organisation name *</span><input name="organisation" required maxLength={120} autoComplete="organization" placeholder="Acme Ltd"/></label>
   <label><span>Contact email *</span><input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="training@acme.com"/></label>
   <label><span>Contact phone <em>(optional)</em></span><input name="phone" maxLength={40} autoComplete="tel" placeholder="+254 700 000 000"/></label>
   <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="cb-hp"/>
   {s.message&&<p className="cb-err" role="alert">{s.message}</p>}
   <button type="submit" disabled={pending}>{pending?'Registering…':'Register organisation →'}</button>
   <Link className="cb-link" href="/academy/training-calendar">← Skip for now</Link></form>}</div>;
}
