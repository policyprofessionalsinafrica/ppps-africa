'use client';
import {useState,useRef,useEffect,type FormEvent} from 'react';
export function DonationForm(){
 const [amount,setAmount]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[result,setResult]=useState<{url:string;ref:string;amount:string}|null>(null);const request=useRef<{amount:string;id:string}|null>(null);const blob=useRef('');
 useEffect(()=>()=>{if(blob.current)URL.revokeObjectURL(blob.current)},[]);
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(busy||result)return;setBusy(true);setMessage('');try{
  if(!request.current||request.current.amount!==amount)request.current={amount,id:crypto.randomUUID()};
  const r=await fetch('/api/donations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({amount,request:request.current.id}),signal:AbortSignal.timeout(30000)});
  if(!r.ok){const d=await r.json();throw Error(d.error??'Invoice unavailable');}
  const ref=r.headers.get('X-Invoice-Reference');if(!ref||!r.headers.get('content-type')?.includes('application/pdf'))throw Error('Unexpected invoice response');
  if(blob.current)URL.revokeObjectURL(blob.current);blob.current=URL.createObjectURL(await r.blob());setResult({url:blob.current,ref,amount});
 }catch(e){setMessage(e instanceof Error?e.message:'Unable to prepare invoice');}finally{setBusy(false);}}
 if(result)return <div role="status"><h2>Thank you for your generosity!</h2><p>We look forward to receiving your voluntary donation.</p><p><strong>KSh {Number(result.amount).toLocaleString('en-KE',{minimumFractionDigits:2})}</strong></p><p>Reference: {result.ref}</p><p>Download your invoice for the available verified instructions. This is not a receipt and no payment has been made.</p><a className="conf-button" href={result.url} download={result.ref+'.pdf'}>Download invoice (PDF)</a></div>;
 return <form className="auth-fields" onSubmit={submit}><p>Enter the amount you would like to contribute. Generating an invoice is not a payment or a binding obligation.</p><label>Donation amount (KES)<input name="amount" inputMode="decimal" type="number" min="1" max="1000000" step="0.01" required value={amount} onChange={e=>setAmount(e.target.value)}/></label><button type="submit" className="auth-primary" disabled={busy}>{busy?'Preparing invoice…':'Generate donation invoice'}</button>{message&&<p role="alert">{message}</p>}</form>
}
