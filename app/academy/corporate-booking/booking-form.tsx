'use client';
import {useActionState} from 'react';
import Link from 'next/link';
import {registerOrganisation,type BookingState} from './actions';
export type Summary={title:string;when:string;seats:number;currency:'KES'|'USD';unit:string;discount:number;total:string;promo:string};
export function BookingForm({offering,ticket,summary}:{offering:string;ticket:string;summary:Summary|null}){
 const [s,action,pending]=useActionState<BookingState,FormData>(registerOrganisation,{ok:false,message:''});
 return <div className="cb-card"><header><p>PPPSK Academy</p><h1>{summary?'Register your organisation':'Corporate booking'}</h1><span>One-time setup to enable corporate booking.</span></header>
  {s.ok?<div className="cb-body"><p className="cb-ok" role="status"><strong>Reference {s.reference} · {s.total}</strong><br/>{s.message}</p><Link className="cb-link" href="/academy/training-calendar">← Back to training calendar</Link></div>
  :<form className="cb-body" action={action}>
   {summary&&<dl className="cb-sum"><div><dt>Programme</dt><dd>{summary.title}<small>{summary.when}</small></dd></div><div><dt>Seats</dt><dd>{summary.seats} × {summary.unit}{summary.discount?' · '+summary.discount+'% group discount':''}</dd></div>{summary.promo&&<div><dt>Referral code</dt><dd>{summary.promo}</dd></div>}<div><dt>Total</dt><dd><b>{summary.total}</b></dd></div></dl>}
   <input type="hidden" name="offering" value={offering}/><input type="hidden" name="ticket" value={ticket}/><input type="hidden" name="seats" value={summary?.seats??''}/><input type="hidden" name="currency" value={summary?.currency??'KES'}/><input type="hidden" name="promo" value={summary?.promo??''}/>
   <label><span>Organisation name *</span><input name="organisation" required maxLength={120} autoComplete="organization" placeholder="Acme Ltd"/></label>
   <label><span>Contact email *</span><input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="training@acme.com"/></label>
   <label><span>Contact phone <em>(optional)</em></span><input name="phone" maxLength={40} autoComplete="tel" placeholder="+254 700 000 000"/></label>
   <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="cb-hp"/>
   {s.message&&<p className="cb-err" role="alert">{s.message}</p>}
   <button type="submit" disabled={pending||!summary}>{pending?'Booking…':'Register organisation →'}</button>
   <Link className="cb-link" href="/academy/training-calendar">← Skip for now</Link></form>}</div>;
}
