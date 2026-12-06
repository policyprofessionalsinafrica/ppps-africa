'use client';
import {useCallback,useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import {loadWorkflowAction,startReviewAction,addNoteAction,admitAction,pendAction,rejectAction,sendAdmittedEmailAction,type WorkflowData,type WorkflowResult} from './workflow-actions';
export const queueStatuses=['pending_verification','under_review','resubmitted','pending_review'];
const when=(v:string)=>new Date(v).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Africa/Nairobi'});
const label=(s:string)=>s==='admitted'?'ADMITTED':s.replaceAll('_',' ').toUpperCase();
async function issueCertificate(member:string,name:string,number:string){
 const serial=/(\d{1,6})\/(\d{4})$/.exec(number);if(!serial)return;
 const r=await fetch('/api/admin/certificates/issue',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({mode:'issue',member,recipient:name,membership:number,certificate:'CERT-'+serial[1].padStart(3,'0')+'/'+serial[2],issued:new Date().toISOString().slice(0,10)})});
 const data=await r.json().catch(()=>({}));if(!r.ok||!data.ok)return;
 await fetch('/api/admin/document-release',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:data.key,ack:true})});
}
export function WorkflowPanel({memberId,status}:{memberId:string;status:string}){
 const router=useRouter();const [data,setData]=useState<WorkflowData|null>(null),[busy,setBusy]=useState(false),[msg,setMsg]=useState(''),[comment,setComment]=useState(''),[note,setNote]=useState('');
 const load=useCallback(async()=>{setData(await loadWorkflowAction(memberId));},[memberId]);
 useEffect(()=>{void load();},[load,status]);
 const inQueue=queueStatuses.includes(status);
 async function run(fn:()=>Promise<WorkflowResult>,confirmText?:string){
  if(busy)return;if(confirmText&&!window.confirm(confirmText))return;setBusy(true);setMsg('');
  try{const r=await fn();setMsg(r.message);if(r.ok){setComment('');router.refresh();await load();}return r;}catch{setMsg('Action failed. Try again.');}finally{setBusy(false);}
 }
 const needComment=(t:string)=>{if(!comment.trim()){setMsg('Enter a comment first: it is required and the applicant will see it.');return false;}return true;};
 async function admit(){
  if(busy||!window.confirm('Admit this applicant as a member? The membership number is assigned, the certificate is generated and the applicant is emailed.'))return;
  setBusy(true);setMsg('');
  try{const r=await admitAction(memberId,comment);if(!r.ok){setMsg(r.message);return;}
   setMsg(r.message+' Generating certificate…');try{await issueCertificate(memberId,r.name??'',r.membershipNumber??'');}catch{}
   const e=await sendAdmittedEmailAction(memberId);setMsg(r.message+' '+e.message);setComment('');router.refresh();await load();}
  catch{setMsg('Admission failed. Try again.');}finally{setBusy(false);}
 }
 const pending=data?.submissions.filter(x=>x.status==='pending')??[];
 return <>
  {inQueue&&<div className="ap-workflow">
   {status!=='under_review'&&<button type="button" className="ap-primary" disabled={busy} onClick={()=>void run(()=>startReviewAction(memberId))}>Start review</button>}
   <label className="ap-field"><span>Comment (required for Pend and Reject, shown to the applicant)</span><textarea rows={4} maxLength={4000} value={comment} onChange={e=>setComment(e.target.value)} disabled={busy}/></label>
   <div className="ap-workflow-buttons"><button type="button" className="ap-primary" disabled={busy} onClick={()=>void admit()}>Admit</button>
    <button type="button" className="ap-secondary" disabled={busy} onClick={()=>{if(needComment('pend'))void run(()=>pendAction(memberId,comment),'Send this application back to the applicant for action?');}}>Pend</button>
    <button type="button" className="ap-danger" disabled={busy} onClick={()=>{if(needComment('reject'))void run(()=>rejectAction(memberId,comment),'Reject this application? The applicant will be emailed.');}}>Reject</button></div>
   <p className="ap-muted">Admit requires an acknowledged membership payment. Pend sends the application back for corrections; Reject declines it.</p>
  </div>}
  {status==='action_required'&&<div className="ap-workflow"><p className="ap-muted">Waiting for the applicant to respond. You can still reject the application.</p><label className="ap-field"><span>Reason (required)</span><textarea rows={3} maxLength={4000} value={comment} onChange={e=>setComment(e.target.value)} disabled={busy}/></label><button type="button" className="ap-danger" disabled={busy} onClick={()=>{if(needComment('reject'))void run(()=>rejectAction(memberId,comment),'Reject this application?');}}>Reject</button></div>}
  {msg&&<p role="status">{msg}</p>}
  {pending.length>0&&<div className="ap-workflow"><strong>Payment references submitted by applicant</strong>{pending.map(p=><p key={p.id} className="ap-muted">{p.invoice_number}: {p.method.toUpperCase()} · {p.reference} · {when(p.created_at)}{p.proof_path&&<> · <a href={'/api/admin/payment-proof?id='+p.id}>View proof</a></>}</p>)}<p className="ap-muted">Confirm the payment under Payments → Mark paid to acknowledge it.</p></div>}
  <div className="ap-workflow"><strong>Internal notes</strong><form onSubmit={e=>{e.preventDefault();if(!note.trim())return;void (async()=>{setBusy(true);const r=await addNoteAction(memberId,note);setMsg(r.message);if(r.ok){setNote('');await load();}setBusy(false);})();}}><textarea rows={2} maxLength={4000} value={note} onChange={e=>setNote(e.target.value)} placeholder="Private note (not visible to the applicant)"/><button className="ap-secondary" disabled={busy||!note.trim()}>Add note</button></form>
   {data?.notes.map(n=><p key={n.id} className="ap-muted"><b>{n.actor_label}</b> · {when(n.created_at)}<br/>{n.note}</p>)}</div>
  <p className="ap-muted"><a href="/api/admin/membership-register">Download the Membership Register (CSV)</a></p>
  <div className="ap-workflow"><strong>Status history</strong>{data===null?<p className="ap-muted">Loading…</p>:data.history.length===0?<p className="ap-muted">No history recorded yet.</p>:<ol className="ap-workflow-history">{data.history.map(h=><li key={h.id}><b>{label(h.status)}</b> · {when(h.created_at)}<br/><span className="ap-muted">{h.actor_label}{h.comment?': '+h.comment:''}</span></li>)}</ol>}</div>
 </>;
}
