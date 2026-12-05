'use client';
import {useActionState,useState} from 'react';
import {assignPlanAction} from './assign-plan-action';
import {plans,planById} from '../server/plan-catalogue';
export function AssignPlanForm({member,tier}:{member:string;tier:string|null}){
 const [state,action,pending]=useActionState(assignPlanAction,{ok:false,message:''});
 const [id,setId]=useState<string>(plans.find(p=>p.tier===tier)?.id??'');
 const plan=planById(id);
 return <section className="ap-document-panel"><h3>Assign membership plan</h3><form action={action}><input type="hidden" name="member" value={member}/><label>Membership plan<select name="plan" value={id} onChange={e=>setId(e.target.value)} required><option value="">Select plan</option>{plans.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label><label>Annual fee (KES)<input value={plan?String(plan.fee/100):''} readOnly/></label><label><input type="checkbox" name="ack" value="yes" required/> Confirm plan assignment</label><button className="ap-primary" type="submit" disabled={pending||!plan}>{pending?'Saving…':'Assign plan'}</button></form>{state.message&&<p role="status">{state.message}</p>}<p className="ap-muted">Does not activate membership. Existing issued invoices must be reconciled before changing a billed tier.</p></section>;
}
