'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
export function PlanAction({action,plan,reference,label,variant,onComplete}:{action:'select'|'start'|'verify';plan?:string;reference?:string;label:string;variant?:'confirm';onComplete?:()=>void}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[ok,setOk]=useState(false);const router=useRouter();
 async function run(){if(busy)return;setBusy(true);setMessage('');setOk(false);try{
  const r=await fetch('/api/membership/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,plan,reference}),signal:AbortSignal.timeout(45000)});
  const d=await r.json();
  if(r.ok&&d.ok&&typeof d.url==='string'){const u=new URL(d.url);if(u.origin!=='https://checkout.paystack.com')throw Error();window.location.assign(u.href);return;}
  setOk(r.ok&&d.ok===true);setMessage(typeof d.message==='string'?d.message:'Checkout could not be completed.');if(r.ok&&d.ok){if(onComplete)onComplete();else router.refresh();}
 }catch{setMessage('Unable to complete this request. If you already paid, do not pay again.');}finally{setBusy(false);}}
 return <div className="mp-action"><button className={variant==='confirm'?'mp-confirm-button':'mp-btn mp-primary'} type="button" disabled={busy||ok} aria-busy={busy} onClick={()=>void run()}>{busy?'Please wait…':ok&&action==='select'?'Plan selected':label}{variant==='confirm'&&!busy&&<span aria-hidden="true">›</span>}</button>{message&&<p role={ok?'status':'alert'} className={ok?'mp-success':'mp-error'}>{message}</p>}</div>;
}
