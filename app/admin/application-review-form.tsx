'use client';
import {useActionState,useState} from 'react';
import {reviewApplicationAction} from './application-review-action';
import {plans} from '../server/plan-catalogue';
const options=[...plans.map(p=>({tier:p.tier,title:p.title,fee:p.fee})),{tier:'Corporate',title:'Corporate Member',fee:2500000}];
export function ApplicationReviewForm({memberId,tier,fee}:{memberId:string;tier:string|null;fee:number|null}){
 const initial=options.find(p=>p.tier===tier);
 const [state,action,pending]=useActionState(reviewApplicationAction,{ok:false,message:''});
 const [decision,setDecision]=useState('approve');
 const [selected,setSelected]=useState<string>(initial?.tier??'');
 const [corporateFee,setCorporateFee]=useState(initial?.tier==='Corporate'&&fee!==null?String(fee/100):'25000');
 const plan=options.find(p=>p.tier===selected);
 return <section className="ap-document-panel"><h3>Review membership application</h3>{tier&&<p>Applicant's selected plan: <strong>{initial?.title??tier}</strong></p>}<form action={action}><input type="hidden" name="member" value={memberId}/><label>Decision<select name="decision" value={decision} onChange={e=>setDecision(e.target.value)}><option value="approve">Approve for payment</option><option value="reject">Reject application</option></select></label>{decision==='approve'&&<><label>Approved membership tier<select name="tier" required value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose membership plan</option>{options.map(p=><option value={p.tier} key={p.tier}>{p.title}</option>)}</select></label><label>Annual fee (KES)<input type="number" name="fee" min={selected==='Corporate'?25000:0.01} step="0.01" max="10000000" required readOnly={selected!=='Corporate'} value={selected==='Corporate'?corporateFee:plan?String(plan.fee/100):''} onChange={e=>setCorporateFee(e.target.value)}/></label><small>Individual fees are taken from the published plan catalogue. Corporate fees require individual agreement.</small></>}<label><input type="checkbox" name="confirm" value="yes" required/> Confirm review decision</label><button type="submit" disabled={pending||state.ok} className="ap-primary">{pending?'Saving…':'Save decision'}</button></form>{state.message&&<p role="status">{state.message}</p>}</section>;
}
