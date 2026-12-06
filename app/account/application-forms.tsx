'use client';
import {useActionState} from 'react';
import {submitPaymentAction,resubmitAction,type AppResult} from './workflow-actions';
const init:AppResult={ok:false,message:''};
export function PaymentReferenceForm({invoice}:{invoice:string}){
 const [state,action,pending]=useActionState(submitPaymentAction,init);
 return <form action={action} className="mp-form-inline"><input type="hidden" name="invoice" value={invoice}/>
  <label>Payment method<select name="method" defaultValue="mpesa" required><option value="mpesa">M-Pesa</option><option value="bank">Bank transfer</option><option value="card">Card</option><option value="other">Other</option></select></label>
  <label>Transaction / payment reference<input name="reference" required minLength={3} maxLength={160} placeholder="e.g. QGH7XXXXXX"/></label>
  <label>Proof of payment (optional: PDF, PNG or JPG, up to 5 MB)<input type="file" name="proof" accept="application/pdf,image/png,image/jpeg"/></label>
  <button className="mp-btn mp-primary" disabled={pending}>{pending?'Submitting…':'Submit payment reference'}</button>
  {state.message&&<p role="status" className={state.ok?'mp-ok':'mp-err'}>{state.message}</p>}</form>;
}
export function ResubmitForm(){
 const [state,action,pending]=useActionState(resubmitAction,init);
 return <form action={action} className="mp-form-inline"><label>What did you correct or add?<textarea name="note" required minLength={3} maxLength={4000} rows={4}/></label>
  <button className="mp-btn mp-primary" disabled={pending}>{pending?'Resubmitting…':'Resubmit application'}</button>
  {state.message&&<p role="status" className={state.ok?'mp-ok':'mp-err'}>{state.message}</p>}</form>;
}
