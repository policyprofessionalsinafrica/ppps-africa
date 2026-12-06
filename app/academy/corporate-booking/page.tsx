import {BookingForm,type Summary} from './booking-form';
import {offeringById,ticketById} from '../../server/public-content';
import {dateRange} from '../training-calendar/calendar-format';
import './corporate-booking.css';
export const dynamic='force-dynamic';
export const metadata={title:'Register your organisation'};
type Props={searchParams:Promise<Record<string,string|string[]|undefined>>};
const one=(v:string|string[]|undefined)=>(Array.isArray(v)?v[0]:v)??'';
export default async function Page({searchParams}:Props){
 const q=await searchParams,offering=one(q.offering),ticket=one(q.ticket),currency=one(q.currency)==='USD'?'USD':'KES',promo=one(q.promo).slice(0,40);
 const seats=Math.min(200,Math.max(1,parseInt(one(q.seats),10)||1)),o=offering?await offeringById(offering):null,t=ticket?await ticketById(ticket):null;
 const fee=o?(currency==='USD'?o.fee_usd:o.fee_kes):t?Number((currency==='USD'?t.ticket.price_usd:t.ticket.price_kes)??0)||null:null,discount=seats>=10?15:seats>=5?10:0;
 const fmt=(n:number)=>(currency==='KES'?'Ksh ':'US$')+Math.round(n).toLocaleString('en-US');
 const summary:Summary|null=(o||t)&&fee?{title:o?o.programme_title:t!.event.title+' — '+t!.ticket.name,when:o?dateRange(o.starts_on,o.ends_on)+' · '+o.venue:(t!.event.starts_at?.replace('T',' · ')??'')+(t!.event.venue?' · '+t!.event.venue:''),seats,currency,unit:fmt(fee),discount,total:fmt(fee*seats*(100-discount)/100),promo}:null;
 return <main className="flex-grow cb-wrap">{summary||(!offering&&!ticket)?<BookingForm offering={offering} ticket={ticket} summary={summary}/>:<p className="cb-ok">This session is no longer open for booking. <a href="/academy/training-calendar">See the training calendar</a>.</p>}</main>;
}
