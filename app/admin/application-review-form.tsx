'use client';
import {useActionState,useState} from 'react';
import {reviewApplicationAction} from './application-review-action';
export function ApplicationReviewForm({memberId,tier,fee}:{memberId:string;tier:string|null;fee:number|null}){
 const [state,action,pending]=useActionState(reviewApplicationAction,{ok:false,message:''});
 const [decision,setDecision]=useState('approve');
 return <section className="ap-document-panel"><h3>Review membership application</h3><form action={action}><input type="hidden" name="member" value={memberId}/><label>Decision<select name="decision" value={decision} onChange={e=>setDecision(e.target.value)}><option value="approve">Approve for payment</option><option value="reject">Reject application</option></select></label>{decision==='approve'&&<><label>Approved membership tier<input name="tier" required maxLength={100} defaultValue={tier??''}/></label><label>Annual fee (KES)<input type="number" name="fee" min="0.01" step="0.01" max="10000000" required defaultValue={fee===null?'':fee/100}/></label></>}<label><input type="checkbox" name="confirm" value="yes" required/> Confirm review decision</label><button type="submit" disabled={pending||state.ok} className="ap-primary">{pending?'Saving…':'Save decision'}</button></form>{state.message&&<p role="status">{state.message}</p>}</section>;
}
