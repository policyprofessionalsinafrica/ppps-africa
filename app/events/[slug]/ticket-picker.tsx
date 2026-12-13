'use client';

import {useMemo,useState,type FormEvent} from 'react';
import {reserveSeat} from './actions';
import type {EventTicket} from '../../server/public-content';

type Props={slug:string;eventId:string;tickets:EventTicket[];authenticated:boolean;initialTicket?:string;initialCurrency?:'KES'|'USD';initialPromo?:string};
const fmt=(v:number|string|null,currency:'KES'|'USD')=>{
 const n=Number(v??0);
 return currency==='KES'?'KES '+n.toLocaleString('en-KE'):'USD '+n.toLocaleString('en-US');
};
function price(t:EventTicket){
 const values=[Number(t.price_kes)>0?fmt(t.price_kes,'KES'):null,Number(t.price_usd)>0?fmt(t.price_usd,'USD'):null].filter(Boolean);
 return values.join('  /  ')||t.price_label||'Price to be confirmed';
}

export function TicketPicker({slug,eventId,tickets,authenticated,initialTicket,initialCurrency,initialPromo}:Props){
 const options=useMemo(()=>tickets.filter(t=>!/sponsor/i.test(t.name)&&(Number(t.price_kes)>0||Number(t.price_usd)>0)),[tickets]);
 const first=options.find(t=>t.id===initialTicket)??options[0];
 const [ticketId,setTicketId]=useState(first?.id??'');
 const ticket=options.find(t=>t.id===ticketId)??first;
 const currencies:('KES'|'USD')[]=[...(Number(ticket?.price_kes)>0?['KES' as const]:[]),...(Number(ticket?.price_usd)>0?['USD' as const]:[])];
 const [currency,setCurrency]=useState<'KES'|'USD'>(()=>initialCurrency&&currencies.includes(initialCurrency)?initialCurrency:currencies[0]??'KES');
 const chosenCurrency=currencies.includes(currency)?currency:currencies[0]??'KES';
 function changeTicket(id:string){
  setTicketId(id);
  const next=options.find(t=>t.id===id);
  if(next&&!(Number(next.price_kes)>0&&currency==='KES')&&!(Number(next.price_usd)>0&&currency==='USD'))setCurrency(Number(next.price_kes)>0?'KES':'USD');
 }
 function continueToSignIn(e:FormEvent<HTMLFormElement>){
  if(authenticated)return;
  e.preventDefault();
  if(!ticket)return;
  const code=String(new FormData(e.currentTarget).get('promo')??'').trim().replace(/[^a-z0-9_-]/gi,'').slice(0,40);
  const next='/events/'+slug+'?ticket='+encodeURIComponent(ticket.id)+'&currency='+chosenCurrency+(code?'&promo='+encodeURIComponent(code):'');
  window.location.assign('/login?next='+encodeURIComponent(next));
 }
 if(!options.length)return <p className="ev-ticket-empty">Ticket registration is not available at the moment. Please contact the Secretariat.</p>;
 return <form action={authenticated?reserveSeat:undefined} onSubmit={continueToSignIn} className="ev-ticket-picker">
  <input type="hidden" name="slug" value={slug}/><input type="hidden" name="event" value={eventId}/>
  <fieldset className="ev-ticket-list"><legend className="ev-ticket-legend">Choose your ticket</legend>
   {options.map(t=><label key={t.id} className={'ev-ticket-option'+(ticketId===t.id?' is-selected':'')}>
    <input type="radio" name="ticket" value={t.id} checked={ticketId===t.id} onChange={()=>changeTicket(t.id)} required/>
    <span className="ev-ticket-copy"><strong>{t.name}</strong>{t.perks&&<small>{t.perks}</small>}
     <span className="ev-ticket-price">{price(t)}</span>
    </span>
    {t.capacity!==null&&<span className="ev-ticket-capacity">{t.capacity.toLocaleString('en-US')} available</span>}
   </label>)}
  </fieldset>
  <fieldset className="ev-currency-list"><legend className="ev-ticket-legend">Payment currency</legend>
   {currencies.map(c=><label key={c} className={'ev-currency-option'+(chosenCurrency===c?' is-selected':'')}>
    <input type="radio" name="currency" value={c} checked={chosenCurrency===c} onChange={()=>setCurrency(c)} required/>
    <span>{c==='KES'?'KES · M-Pesa / bank':'USD · Bank transfer'}</span>
   </label>)}
  </fieldset>
  <label className="ev-promo"><span>Promo or referral code <small>Optional</small></span><input name="promo" maxLength={40} autoComplete="off" defaultValue={initialPromo??''} placeholder="Enter code if you have one"/></label>
  <button className="en-btn ev-ticket-submit" type="submit">{authenticated?'Continue to payment':'Sign in to continue'} <span aria-hidden="true">→</span></button>
  <p className="ev-ticket-note">{authenticated?'Your invoice will be created for the selected ticket.':'Your ticket choice will be saved while you sign in. You can review it before confirming registration.'}</p>
 </form>;
}
