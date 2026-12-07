'use client';
import {TablerIcon} from '../../tabler-icon';
import {useState,useRef,useEffect} from 'react';
import Link from 'next/link';
import {registrationPath} from '../../server/plan-confirmation';
type Invoice={invoice:string;paid?:boolean};
type Method='mpesa'|'bank';
const methodLabels:Record<Method,string>={mpesa:'M-Pesa Paybill',bank:'Bank transfer'};
type Props={plan:{id:string;title:string;description:string;fee:number};signedIn:boolean;hasMember:boolean;selectable:boolean;initialInvoice:Invoice|null;block:string|null};
export function PlanConfirmation({plan,signedIn,hasMember,selectable,initialInvoice,block}:Props){
 const [invoice,setInvoice]=useState<Invoice|null>(initialInvoice),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [method,setMethod]=useState<Method>('mpesa');
 useEffect(()=>{try{const saved=sessionStorage.getItem('pppsk-payment-method');if(saved==='mpesa'||saved==='bank')setMethod(saved);}catch{}},[]);
 function chooseMethod(value:Method){setMethod(value);try{sessionStorage.setItem('pppsk-payment-method',value);}catch{}}
 const methodPicker=<fieldset className="mp-confirm-currency mp-method-picker"><legend>PAYMENT METHOD</legend><div className="mp-confirm-options">{(['mpesa','bank'] as const).map(value=><label key={value} className={method===value?'mp-currency-active':''}><input type="radio" name="payment_method" value={value} checked={method===value} onChange={()=>chooseMethod(value)}/><span>{methodLabels[value]}</span></label>)}</div><div className="mp-method-description" role="status"><strong>{methodLabels[method]} selected</strong><p>{method==='mpesa'?'Use the official M-Pesa Paybill instructions when paying your membership invoice.':'Use the official bank transfer instructions when paying your membership invoice.'} Your invoice will include available verified payment instructions.</p></div></fieldset>;
 const lock=useRef(false);const amount=new Intl.NumberFormat('en-KE',{maximumFractionDigits:0}).format(plan.fee/100);
 async function confirm(){
  if(lock.current||!signedIn||!hasMember||!selectable)return;lock.current=true;setBusy(true);setMessage('');
  try{const r=await fetch('/api/membership/checkout',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({action:'select',plan:plan.id}),signal:AbortSignal.timeout(60000)});
   const d=await r.json();if(r.ok&&d.ok===true&&typeof d.invoice==='string'&&/^PPPSK-INV-\d{4}-\d+$/.test(d.invoice))setInvoice({invoice:d.invoice});
   else setMessage(typeof d.message==='string'?d.message:'Invoice generation could not be confirmed. Check My Account.');
  }catch{setMessage('Invoice generation could not be confirmed. Check My Account before retrying.');}finally{lock.current=false;setBusy(false);}
 }
 return <article className="mp-confirm-card" aria-labelledby="mp-confirm-heading"><header className="mp-confirm-head"><p>MEMBERSHIP</p><h1 id="mp-confirm-heading">{invoice?'Thank you for registering!':'Complete your membership'}</h1></header><div className="mp-confirm-body">
 <p className="mp-confirm-step">STEP {invoice?2:1} OF 2 — {invoice?'MEMBERSHIP INVOICE':'CONFIRM SELECTION'}</p>
 <div className="mp-confirm-selection"><div><p>YOUR SELECTION</p><h2>{plan.title}</h2><em>{plan.description}</em></div><strong>KSh {amount}</strong></div>
 {invoice&&!block?<div className="mp-confirm-approved" role="status"><span aria-hidden="true"><TablerIcon name="check" size={28}/></span><h2>Thank you for registering for membership</h2><p>Your selected membership type is <strong>{plan.title}</strong>.</p><p>Invoice: <strong>{invoice.invoice}</strong></p><p>{invoice.paid?'Payment has been recorded.':'Your invoice is ready to download.'}</p>{!invoice.paid&&methodPicker}<a className="mp-confirm-button" href={'/api/invoices/'+encodeURIComponent(invoice.invoice)+'/pdf?download=1'}>DOWNLOAD INVOICE <i className="bi bi-download" aria-hidden="true"/></a><p style={{marginTop:12}}><Link className="mp-confirm-back" href="/account#invoices">Go to My Account</Link></p><p>Membership activation remains subject to review and payment reconciliation.</p></div>:<>
 {methodPicker}
 <p className="mp-confirm-note">Confirm your <strong>{plan.title}</strong> plan to generate your membership invoice. Your application must be complete and your email verified.</p>
 {block?<p className="mp-confirm-warning" role="status">{block}</p>:!signedIn||!hasMember?<><Link className="mp-confirm-button" href={registrationPath(plan.id)}>CONFIRM &amp; CONTINUE <span aria-hidden="true">›</span></Link>{!signedIn&&<p className="mp-confirm-existing">Already registered? <Link href={'/login?next=plan%3A'+plan.id}>Sign in</Link></p>}</>:selectable?<button className="mp-confirm-button" type="button" disabled={busy} aria-busy={busy} onClick={()=>void confirm()}>{busy?'GENERATING INVOICE…':'CONFIRM & CONTINUE'} <span aria-hidden="true">›</span></button>:null}
 {message&&<p className="mp-confirm-warning" role="alert">{message}</p>}
 <Link className="mp-confirm-back" href="/plans">← Choose a different plan</Link></>}
 </div></article>;
}
