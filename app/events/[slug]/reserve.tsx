import Link from 'next/link';
import {currentSession,getInvoiceDispatch,myEventRegistration} from '../../server/session';
import {eventSeats,type EventTicket} from '../../server/public-content';
import {reserveSeat} from './actions';
import {TicketPicker} from './ticket-picker';
import '../../academy/enrol/enrol.css';
const errors:Record<string,string>={signin:'Sign in with your verified member account to reserve a seat.',closed:'Registration for this event is closed.',full:'Sorry, this event (or ticket) is fully booked.',promo:'That promo or referral code is not valid.',ticket:'Please choose a ticket.',no_fee:'This ticket has no published price in that currency. Please email info@pppsk.org.',unavailable:'We could not complete your registration right now. Please try again shortly.',invalid:'Please choose a payment currency.'};
const money=(minor:number,cur:string)=>(cur==='KES'?'Ksh ':'US$')+(minor/100).toLocaleString('en-US',{maximumFractionDigits:2});
/** "Reserve your seat" panel: free events confirm at once; paid events issue an invoice to pay offline. */
export async function ReserveSeat({slug,eventId,paid,tickets,error,justReserved,initialTicket,initialCurrency,initialPromo}:{slug:string;eventId:string;paid:boolean;tickets:EventTicket[];error?:string;justReserved?:boolean;initialTicket?:string;initialCurrency?:'KES'|'USD';initialPromo?:string}){
 const here='/events/'+slug,session=await currentSession(),seats=await eventSeats(eventId);
 const left=seats&&seats.capacity!=null?Math.max(0,seats.capacity-seats.taken):null;
 const buyable=tickets.filter(t=>!/sponsor/i.test(t.name)&&(Number(t.price_kes)>0||Number(t.price_usd)>0));
 const head=<><h2 style={{marginTop:0}}>Reserve your seat</h2>{seats&&seats.capacity!=null&&<p style={{margin:'0 0 12px',fontWeight:600}}>{left} of {seats.capacity} seats available</p>}</>;
 if(!session||session.admin)return <div className="conf-panel" id="reserve">{head}
  {paid?<><p>Choose the ticket and payment currency that suit you. Sign in to continue and receive your invoice.</p>{error&&<p className="en-err" role="alert">{errors[error]??errors.unavailable}</p>}<TicketPicker slug={slug} eventId={eventId} tickets={tickets} authenticated={false} initialTicket={initialTicket} initialCurrency={initialCurrency} initialPromo={initialPromo}/><p style={{fontSize:14,marginTop:12}}>Need a PPPSK account? <Link href="/register">Create an account</Link>.</p></>:<><p>Sign in with your member account to confirm your seat.</p><Link className="conf-button" href={'/login?next='+encodeURIComponent(here)}>Sign in to register</Link><p style={{fontSize:14,marginTop:12}}>New here? <Link href="/register">Create an account</Link></p></>}
 </div>;
 const reg=await myEventRegistration(session,eventId);
 if(reg){
  const dispatch=reg.invoice_number?await getInvoiceDispatch(session,reg.invoice_number):null,d=dispatch?.payment_details;
  return <div className="conf-panel" id="reserve">{head}<p className="en-ok" role="status">{reg.status==='paid'?'Payment received, your seat is confirmed.':reg.status==='confirmed'?'You are registered. Your seat is confirmed.':reg.invoice_number?'Your seat is reserved. Pay the invoice below; once the Secretariat confirms payment, your seat is confirmed.':'Your seat is reserved. For USD bank transfer instructions, contact info@pppsk.org. The Secretariat will confirm your payment manually.'}</p>
   {reg.ticket_name&&<p><strong>Ticket:</strong> {reg.ticket_name}{reg.amount_minor>0?' · '+money(reg.amount_minor,reg.currency):''}</p>}
   {reg.invoice_number&&reg.status!=='paid'&&<>{d&&d.paybill?<dl className="en-pay"><div><dt>M-Pesa Paybill</dt><dd>{d.paybill} · Account {d.paybillAccount}</dd></div><div><dt>Bank transfer</dt><dd>{d.bankName} · {d.bank}, {d.branch} · A/C {d.bankAccount}</dd></div><div><dt>Reference</dt><dd>{reg.invoice_number}</dd></div></dl>:<p className="en-note">Payment details will be emailed with your invoice. You can also find it in your account.</p>}<a className="en-btn" href={'/api/invoices/'+encodeURIComponent(reg.invoice_number)+'/pdf'}>Download invoice (PDF)</a></>}
   <p style={{marginTop:12}}><Link className="en-link" href="/account">View my account →</Link></p></div>;
 }
 if(left===0)return <div className="conf-panel" id="reserve">{head}<p className="en-err">This event is fully booked. Email info@pppsk.org to join the waiting list.</p></div>;
 return <div className="conf-panel" id="reserve">{head}
  {justReserved&&<p className="en-ok" role="status">Registered.</p>}
  {error&&<p className="en-err" role="alert">{errors[error]??errors.unavailable}</p>}
   <p style={{margin:'0 0 16px',fontSize:14}}>Registering as <strong>{session.user.email??'your account'}</strong></p>
   {paid?<TicketPicker slug={slug} eventId={eventId} tickets={buyable} authenticated initialTicket={initialTicket} initialCurrency={initialCurrency} initialPromo={initialPromo}/>:<form action={reserveSeat} style={{display:'grid',gap:12}}><input type="hidden" name="slug" value={slug}/><input type="hidden" name="event" value={eventId}/><button className="en-btn" type="submit">Confirm Registration</button><p style={{margin:0,fontSize:13}}>Your seat will be confirmed immediately.</p></form>}
 </div>;
}
