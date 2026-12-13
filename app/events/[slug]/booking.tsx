'use client';
import {useState} from 'react';
import Link from 'next/link';
/** Group booking for an event's general-admission ticket (5–9 seats 10% off, 10+ 15% off; the server re-prices). */
export function EventGroupBooking({ticket,kes,usd}:{ticket:string;kes:number|null;usd:number|null}){
 const [cur,setCur]=useState<'KES'|'USD'>(kes!=null?'KES':'USD'),[seats,setSeats]=useState(5);
 const unit=cur==='KES'?kes:usd,disc=seats>=10?0.15:seats>=5?0.1:0,total=unit==null?null:Math.round(unit*seats*(1-disc)),fmt=(n:number)=>(cur==='KES'?'Ksh ':'US$')+n.toLocaleString('en-US');
 return <aside className="pd-book" aria-label="Group booking"><p className="pd-eyebrow">Group booking</p><h2>Book seats for your organisation</h2><p>One invoice for all delegates. Pay by M-Pesa or bank transfer; seats are confirmed once payment is received.</p>
  <div className="pd-seg" role="group" aria-label="Currency">{kes!=null&&<button type="button" aria-pressed={cur==='KES'} onClick={()=>setCur('KES')}>KES · M-Pesa</button>}{usd!=null&&<button type="button" aria-pressed={cur==='USD'} onClick={()=>setCur('USD')}>USD · Bank transfer</button>}</div>
  <div className="pd-seats"><span>Number of seats</span><div><button type="button" aria-label="Fewer seats" onClick={()=>setSeats(n=>Math.max(1,n-1))}>−</button><output aria-live="polite">{seats}</output><button type="button" aria-label="More seats" onClick={()=>setSeats(n=>Math.min(200,n+1))}>+</button></div></div>
  {unit!=null&&total!=null&&<p className="pd-total">{seats} × {fmt(unit)}{disc?<> · {Math.round(disc*100)}% group discount</>:null}<strong>{fmt(total)}</strong></p>}
  <p className="pd-small">Group discount: 5–9 seats → 10% off · 10+ seats → 15% off</p>
  <Link className="pd-btn" href={'/academy/corporate-booking?ticket='+ticket+'&seats='+seats+'&currency='+cur}>Book for my organisation →</Link></aside>;
}
