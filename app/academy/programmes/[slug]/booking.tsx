'use client';
import {useState} from 'react';
import Link from 'next/link';
/** Corporate seat calculator (same group discounts as the original site: 5–9 seats 10%, 10+ seats 15%). */
export function CorporateBooking({kes,usd,slug,title}:{kes:number|null;usd:number|null;slug:string;title:string}){
 const [cur,setCur]=useState<'KES'|'USD'>(kes!=null?'KES':'USD'),[seats,setSeats]=useState(5),[promo,setPromo]=useState('');
 const unit=cur==='KES'?kes:usd;const discount=seats>=10?0.15:seats>=5?0.1:0;
 const total=unit==null?null:Math.round(unit*seats*(1-discount));
 const fmt=(n:number)=>(cur==='KES'?'Ksh ':'US$')+n.toLocaleString('en-US');
 return <aside className="pd-book" aria-label="Corporate booking"><p className="pd-eyebrow">PPPSK Academy</p><h2>Corporate booking</h2><p>Book multiple seats for your team, department or organisation. One invoice, flexible payment options.</p>
  <ul><li>Single invoice for all seats</li><li>Pay via M-Pesa, card or bank transfer</li><li>Name delegates after payment</li><li>Certificates emailed to each delegate</li></ul>
  <label className="pd-promo">Promo / referral code (optional)<input value={promo} maxLength={40} onChange={e=>setPromo(e.target.value)} placeholder="Enter code"/></label>
  <div className="pd-seg" role="group" aria-label="Currency">{kes!=null&&<button type="button" aria-pressed={cur==='KES'} onClick={()=>setCur('KES')}>KES · M-Pesa</button>}{usd!=null&&<button type="button" aria-pressed={cur==='USD'} onClick={()=>setCur('USD')}>USD · Card</button>}</div>
  <div className="pd-seats"><span>Number of seats</span><div><button type="button" aria-label="Fewer seats" onClick={()=>setSeats(s=>Math.max(1,s-1))}>−</button><output aria-live="polite">{seats}</output><button type="button" aria-label="More seats" onClick={()=>setSeats(s=>Math.min(200,s+1))}>+</button></div></div>
  {unit!=null&&total!=null&&<p className="pd-total">{seats} × {fmt(unit)}{discount?<> · {Math.round(discount*100)}% group discount</>:null}<strong>{fmt(total)}</strong></p>}
  <p className="pd-small">Group discount: 5–9 seats → 10% off · 10+ seats → 15% off</p>
  <Link className="pd-btn" href={'/academy/corporate-booking?programme='+encodeURIComponent(title)+'&seats='+seats+'&currency='+cur+(promo.trim()?'&promo='+encodeURIComponent(promo.trim()):'')}>Book for my organisation →</Link><p className="pd-small">You'll register your organisation on the next step.</p></aside>;
}
