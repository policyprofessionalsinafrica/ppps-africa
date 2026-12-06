'use client';
import {useActionState,useState,useTransition} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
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
const router=useRouter();const [busy,start]=useTransition();const [note,setNote]=useState<{ok:boolean;message:string}|null>(null);
 const selectedPlan=plans.find(p=>p.tier===tier);
 function decide(kind:'approve'|'reject'){
  if(kind==='approve'&&!selectedPlan){setNote({ok:false,message:'This applicant has no standard plan selected. Use “Approve with a different plan” below.'});return;}
  const ask=kind==='approve'?'Approve this membership?\n\nPlan: '+selectedPlan!.title+'\nAnnual fee: KES '+new Intl.NumberFormat('en-KE').format(selectedPlan!.fee/100)+'\n\nThe membership invoice is issued and emailed, and the membership activates once payment is confirmed.':'Reject this application? The applicant will not be approved.';
  if(!window.confirm(ask))return;
  start(async()=>{const f=new FormData();f.set('member',memberId);f.set('decision',kind);f.set('confirm','yes');if(kind==='approve'){f.set('tier',selectedPlan!.tier);f.set('fee',String(selectedPlan!.fee/100));}
   const r=await reviewApplicationAction({ok:false,message:''},f);setNote(r);if(r.ok)router.refresh();});
 }
 return <><section className="ap-document-panel"><h3>Review membership application</h3>{tier&&<p>Applicant's selected plan: <strong>{initial?.title??tier}</strong>{selectedPlan?' · KES '+new Intl.NumberFormat('en-KE').format(selectedPlan.fee/100)+' / year':''}</p>}
  <div style={{display:'flex',gap:10,flexWrap:'wrap'}}><button type="button" className="ap-primary" disabled={busy} onClick={()=>decide('approve')}>{busy?'Working…':'Approve Membership'}</button><button type="button" className="ap-secondary" disabled={busy} onClick={()=>decide('reject')}>Reject Application</button></div>
  <p className="ap-muted">Approval issues the membership invoice and emails it to the applicant; the membership activates and the certificate is generated once payment is confirmed.</p>
  {note&&<p role={note.ok?'status':'alert'} className={note.ok?'ap-muted':'ap-error'}>{note.message}{note.ok&&<> <Link href="/admin/members/pending">Back to queue</Link></>}</p>}</section>
 <details className="ap-document-panel"><summary>Approve with a different plan or fee</summary><section className="ap-document-panel"><h3>Choose plan and decision</h3><form action={action}><input type="hidden" name="member" value={memberId}/><label>Decision<select name="decision" value={decision} onChange={e=>setDecision(e.target.value)}><option value="approve">Approve for payment</option><option value="reject">Reject application</option></select></label>{decision==='approve'&&<><label>Approved membership tier<select name="tier" required value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose membership plan</option>{options.map(p=><option value={p.tier} key={p.tier}>{p.title}</option>)}</select></label><label>Annual fee (KES)<input type="number" name="fee" min={selected==='Corporate'?25000:0.01} step="0.01" max="10000000" required readOnly={selected!=='Corporate'} value={selected==='Corporate'?corporateFee:plan?String(plan.fee/100):''} onChange={e=>setCorporateFee(e.target.value)}/></label><small>Individual fees are taken from the published plan catalogue. Corporate fees require individual agreement.</small></>}<label><input type="checkbox" name="confirm" value="yes" required/> Confirm review decision</label><button type="submit" disabled={pending||state.ok} className="ap-primary">{pending?'Saving…':'Save decision'}</button></form>{state.message&&<p role="status">{state.message}</p>}</section></details></>;
}
