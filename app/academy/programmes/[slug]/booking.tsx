'use client';
import {useState} from 'react';
import Link from 'next/link';
import {checkPromo} from '../../corporate-booking/actions';
export type BookableSession={id:string;label:string;kes:number|null;usd:number|null};
/** Corporate seat calculator (group discounts: 5–9 seats 10%, 10+ seats 15%). The server re-prices on submit. */
export function CorporateBooking({sessions}:{sessions:BookableSession[]}){
 const [sid,setSid]=useState(sessions[0].id),s=sessions.find(x=>x.id===sid)??sessions[0];
 const [cur,setCur]=useState<'KES'|'USD'>(s.kes!=null?'KES':'USD'),[seats,setSeats]=useState(5),[promo,setPromo]=useState(''),[promoNote,setPromoNote]=useState<{ok:boolean;text:string}|null>(null),[busy,setBusy]=useState(false);
 const currency=cur==='KES'&&s.kes==null?'USD':cur==='USD'&&s.usd==null?'KES':cur;
 const unit=currency==='KES'?s.kes:s.usd;const discount=seats>=10?0.15:seats>=5?0.1:0;
 const total=unit==null?null:Math.round(unit*seats*(1-discount));
 const fmt=(n:number)=>(currency==='KES'?'Ksh ':'US$')+n.toLocaleString('en-US');
 async function verify(){setBusy(true);const r=await checkPromo(promo);setBusy(false);setPromoNote(r.valid?{ok:true,text:'Code applied, referred by '+r.by}:{ok:false,text:'That code is not valid or has expired.'});}
 const href='/academy/corporate-booking?offering='+sid+'&seats='+seats+'&currency='+currency+(promo.trim()&&promoNote?.ok?'&promo='+encodeURIComponent(promo.trim()):'');
 return <aside className="pd-book" aria-label="Corporate booking"><p className="pd-eyebrow">PPPSK Academy</p><h2>Corporate booking</h2><p>Book multiple seats for your team, department or organisation. One invoice, flexible payment options.</p>
  <ul><li>Single invoice for all seats</li><li>Pay via M-Pesa, card or bank transfer</li><li>Name delegates after payment</li><li>Certificates emailed to each delegate</li></ul>
  {sessions.length>1&&<label className="pd-promo">Session<select value={sid} onChange={e=>setSid(e.target.value)}>{sessions.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</select></label>}
  <label className="pd-promo">Promo / referral code (optional)<span className="pd-row"><input value={promo} maxLength={40} onChange={e=>{setPromo(e.target.value);setPromoNote(null);}} placeholder="Enter code"/><button type="button" disabled={busy||promo.trim().length<2} onClick={verify}>{busy?'…':'Apply'}</button></span></label>
  {promoNote&&<p className={promoNote.ok?'pd-ok':'pd-bad'} role="status">{promoNote.text}</p>}
  <div className="pd-seg" role="group" aria-label="Currency">{s.kes!=null&&<button type="button" aria-pressed={currency==='KES'} onClick={()=>setCur('KES')}>KES · M-Pesa</button>}{s.usd!=null&&<button type="button" aria-pressed={currency==='USD'} onClick={()=>setCur('USD')}>USD · Bank transfer</button>}</div>
  <div className="pd-seats"><span>Number of seats</span><div><button type="button" aria-label="Fewer seats" onClick={()=>setSeats(n=>Math.max(1,n-1))}>−</button><output aria-live="polite">{seats}</output><button type="button" aria-label="More seats" onClick={()=>setSeats(n=>Math.min(200,n+1))}>+</button></div></div>
  {unit!=null&&total!=null&&<p className="pd-total">{seats} × {fmt(unit)}{discount?<> · {Math.round(discount*100)}% group discount</>:null}<strong>{fmt(total)}</strong></p>}
  <p className="pd-small">Group discount: 5–9 seats → 10% off · 10+ seats → 15% off</p>
  <Link className="pd-btn" href={href}>Book for my organisation →</Link><p className="pd-small">You'll register your organisation on the next step.</p></aside>;
}
