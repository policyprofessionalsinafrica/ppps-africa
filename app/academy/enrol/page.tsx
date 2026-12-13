import Link from 'next/link';
import {redirect} from 'next/navigation';
import {currentSession,getInvoiceDispatch,myEnrolment} from '../../server/session';
import {offeringById} from '../../server/public-content';
import {dateRange} from '../training-calendar/calendar-format';
import {confirmEnrolment} from './actions';
import './enrol.css';
export const dynamic='force-dynamic';
export const metadata={title:'Complete your enrolment',robots:{index:false,follow:false}};
type Props={searchParams:Promise<Record<string,string|string[]|undefined>>};
const one=(v:string|string[]|undefined)=>(Array.isArray(v)?v[0]:v)??'';
const errors:Record<string,string>={signin:'Sign in with your verified member account to enrol.',closed:'This session is no longer open for enrolment.',no_fee:'This session has no published fee yet. Please email info@pppsk.org to enrol.',unavailable:'We could not complete your enrolment right now. Please try again shortly.',invalid:'Please choose a payment currency.'};
const money=(minor:number,cur:string)=>(cur==='KES'?'Ksh ':'US$')+(minor/100).toLocaleString('en-US',{maximumFractionDigits:2});
export default async function Page({searchParams}:Props){
 const q=await searchParams,offering=one(q.offering),currency=one(q.currency)==='USD'?'USD':'KES';
 if(!/^[0-9a-f-]{36}$/i.test(offering))redirect('/academy/training-calendar');
 const here='/academy/enrol?offering='+offering+'&currency='+currency;
 const session=await currentSession();if(!session||session.admin)redirect('/login?next='+encodeURIComponent(here));
 const o=await offeringById(offering);
 const enrolment=await myEnrolment(session,offering);
 const slugBack='/academy/certification-programmes';
 if(!o&&!enrolment)return <main className="flex-grow en-wrap"><div className="en-card"><div className="en-body"><p className="en-err">This session is no longer open for enrolment.</p><Link className="en-link" href="/academy/training-calendar">← Back to training calendar</Link></div></div></main>;
 if(enrolment||one(q.step)==='2'){
  const dispatch=enrolment?.invoice_number?await getInvoiceDispatch(session,enrolment.invoice_number):null;const d=dispatch?.payment_details;
  return <main className="flex-grow en-wrap"><div className="en-card"><header><p>PPPSK Academy</p><h1>{enrolment?.status==='paid'?'Enrolment confirmed':'Complete your enrolment'}</h1></header><div className="en-body">
   <p className="en-step">Step 2 of 2, {enrolment?.status==='paid'?'Paid':'Pay your invoice'}</p>
   {enrolment?<><div className="en-sum"><p className="en-label">Your enrolment</p><h2>{enrolment.programme_title}</h2><p className="en-row"><span>{enrolment.invoice_number?'Invoice '+enrolment.invoice_number:'Quoted in US dollars'}</span><b className="en-fee">{money(enrolment.amount_minor,enrolment.currency)}</b></p></div>
   {enrolment.status==='paid'?<p className="en-ok" role="status">Payment received. You are enrolled, we will email joining details before the session.</p>
   :enrolment.invoice_number?<><p className="en-ok" role="status">Your enrolment is reserved. Pay the invoice below; once the Secretariat confirms payment your seat is confirmed and the invoice shows as paid in your account.</p>
    {d&&d.paybill?<dl className="en-pay"><div><dt>M-Pesa Paybill</dt><dd>{d.paybill} · Account {d.paybillAccount}</dd></div><div><dt>Bank transfer</dt><dd>{d.bankName} · {d.bank}, {d.branch} · A/C {d.bankAccount}</dd></div><div><dt>Reference</dt><dd>{enrolment.invoice_number}</dd></div></dl>:<p className="en-note">Payment details will be emailed with your invoice. You can also find it in your account.</p>}
    <a className="en-btn" href={'/api/invoices/'+encodeURIComponent(enrolment.invoice_number)+'/pdf'}>Download invoice (PDF)</a></>
   :<p className="en-ok" role="status">Your enrolment is reserved. For USD bank transfer instructions, contact info@pppsk.org. The Secretariat will confirm your payment manually.</p>}
   <Link className="en-link" href="/account">View my account →</Link></>:<p className="en-err">We could not find your enrolment. Check My Account.</p>}
  </div></div></main>;
 }
 const fee=currency==='USD'?o!.fee_usd:o!.fee_kes,other=currency==='USD'?'KES':'USD';
 return <main className="flex-grow en-wrap"><div className="en-card"><header><p>PPPSK Academy</p><h1>Complete your enrolment</h1></header><div className="en-body">
  <p className="en-step">Step 1 of 2, Confirm &amp; pay</p>
  <div className="en-sum"><p className="en-label">Your enrolment</p><h2>{o!.programme_title}</h2><p>{dateRange(o!.starts_on,o!.ends_on)}</p><p><em>{o!.venue}</em></p><p className="en-row"><span className="en-label">Fee</span><b className="en-fee">{fee!=null?money(fee*100,currency):'Contact us'}</b></p></div>
  {one(q.error)&&<p className="en-err" role="alert">{errors[one(q.error)]??errors.unavailable}</p>}
  <p className="en-label">Payment currency</p>
  <div className="en-seg"><Link aria-current={currency==='KES'} href={'/academy/enrol?offering='+offering+'&currency=KES'} className={currency==='KES'?'on':''}>KES · M-Pesa</Link>{o!.fee_usd!=null&&<Link aria-current={currency==='USD'} href={'/academy/enrol?offering='+offering+'&currency=USD'} className={currency==='USD'?'on':''}>USD · Bank transfer</Link>}</div>
  <form action={confirmEnrolment}><input type="hidden" name="offering" value={offering}/><input type="hidden" name="currency" value={currency}/><button className="en-btn" disabled={fee==null}>Confirm &amp; pay →</button></form>
  <Link className="en-link" href={slugBack}>← Back to programmes</Link></div></div></main>;
}
