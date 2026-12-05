'use client';
import {useState} from 'react';
import Link from 'next/link';
import {PlanAction} from '../plan-action';
import {registrationPath} from '../../server/plan-confirmation';
type Props={plan:{id:string;title:string;description:string;fee:number};signedIn:boolean;hasMember:boolean;selectable:boolean;eligible:boolean;testMode:boolean;block:string|null};
export function PlanConfirmation({plan,signedIn,hasMember,selectable,eligible,testMode,block}:Props){
 const [confirmed,setConfirmed]=useState(false);
 const amount=new Intl.NumberFormat('en-KE',{maximumFractionDigits:0}).format(plan.fee/100);
 return <article className="mp-confirm-card" aria-labelledby="mp-confirm-heading">
  <header className="mp-confirm-head"><p>MEMBERSHIP</p><h1 id="mp-confirm-heading">Complete your membership</h1></header>
  <div className="mp-confirm-body">
   <p className="mp-confirm-step">STEP {confirmed?2:1} OF 2 — {confirmed?'APPLICATION REVIEW':'CONFIRM SELECTION'}</p>
   <div className="mp-confirm-selection"><div><p>YOUR SELECTION</p><h2>{plan.title}</h2><em>{plan.description}</em></div><strong>KSh {amount}</strong></div>
   {!confirmed?<><fieldset className="mp-confirm-currency"><legend>PAYMENT CURRENCY</legend><div className="mp-confirm-options"><label className="mp-currency-active"><input type="radio" name="payment_currency" value="KES" checked readOnly/> KES · M-Pesa / Card</label><label className="mp-currency-disabled"><input type="radio" name="payment_currency" value="USD" disabled/> USD · Card <small>Unavailable</small></label></div><p>Payments are currently supported in KES. Available payment methods depend on Paystack.</p></fieldset>
   <p className="mp-confirm-note">You are about to select the <strong>{plan.title}</strong> plan. {eligible?'Confirm the amount and continue to secure Paystack checkout.':'Your selection will be carried into your application. Checkout becomes available after Secretariat approval.'}</p>
   {block?<p className="mp-confirm-warning" role="status">{block}</p>:!signedIn||!hasMember?<><Link className="mp-confirm-button" href={registrationPath(plan.id)}>CONFIRM &amp; CONTINUE <span aria-hidden="true">›</span></Link>{!signedIn&&<p className="mp-confirm-existing">Already registered? <Link href={'/login?next=plan%3A'+plan.id}>Sign in</Link></p>}</>:selectable?<PlanAction action="select" plan={plan.id} label="CONFIRM & CONTINUE" variant="confirm" onComplete={()=>setConfirmed(true)}/>:eligible?<PlanAction action="start" plan={plan.id} label={testMode?'CONTINUE TO TEST CHECKOUT':'CONFIRM & CONTINUE'} variant="confirm"/>:null}
   {testMode&&eligible&&<p className="mp-confirm-warning">Test checkout only. No live membership payment will be recorded.</p>}</>:<div className="mp-confirm-approved" role="status"><span aria-hidden="true">✓</span><h2>Your plan has been selected</h2><p>The Secretariat will review your membership application. Once approved, return here to complete payment securely.</p><Link className="mp-confirm-button" href="/account">GO TO MY ACCOUNT <span aria-hidden="true">›</span></Link></div>}
   <Link className="mp-confirm-back" href="/plans">← Choose a different plan</Link>
  </div>
 </article>;
}
