'use client';
import {useActionState,useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {roundAction,submissionAction,type SaveResult} from './manage-actions';
import {label,type SubmissionRecord,type SubmissionVersion,type RoundRow,type ReviewerRow} from '../server/restored-types';

const fmt=(v:string)=>new Date(v).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const statuses:[string,string][]=[['all','All'],['submitted','Submitted'],['in_review','In review'],['revision','Revision'],['advanced','Advanced'],['finalist','Finalist'],['rejected','Rejected']];
const tone=(v:string)=>v==='advanced'||v==='finalist'||v==='paid'?'ok':v==='rejected'?'bad':v==='in_review'||v==='revision'||v==='unpaid'?'warn':'info';
export function SubmissionsList({rows}:{rows:SubmissionRecord[]}){
 const [query,setQuery]=useState(''),[status,setStatus]=useState('all'),[page,setPage]=useState(0);
 const count=(s:string)=>s==='all'?rows.length:rows.filter(x=>x.status===s).length;
 const q=query.trim().toLowerCase();
 const shown=rows.filter(x=>(status==='all'||x.status===status)&&[x.title,x.category,x.summary,x.kind].some(v=>String(v??'').toLowerCase().includes(q)));
 const size=15,cur=Math.min(page,Math.max(0,Math.ceil(shown.length/size)-1)),visible=shown.slice(cur*size,cur*size+size);
 return <section className="md-page"><header className="md-head"><div><h2>Submissions</h2><p className="ap-muted">All paper submissions. Open one to edit it, manage rounds, assign reviewers and record outcomes.</p></div></header>
  <div className="md-filters sb-filters"><div className="md-search"><input aria-label="Search submissions" type="search" value={query} placeholder="Search by title, category or summary" onChange={e=>{setQuery(e.target.value);setPage(0);}}/></div></div>
  <div className="sb-chips" role="group" aria-label="Filter by status">{statuses.map(([k,t])=><button type="button" key={k} aria-pressed={status===k} onClick={()=>{setStatus(k);setPage(0);}}>{t} <b>{count(k)}</b></button>)}</div>
  {visible.length?<div className="ap-invoice-table-wrap"><table className="ap-invoice-table ap-stack-table"><thead><tr><th>Title</th><th>Category</th><th>Type</th><th>Status</th><th>Fee</th><th>Submitted</th><th></th></tr></thead><tbody>{visible.map(x=><tr key={x.id}>
   <td data-label="Title"><div className="ap-cell"><span className="sb-title"><strong>{x.title}</strong><small>{x.summary.length>90?x.summary.slice(0,90)+'…':x.summary}</small></span></div></td>
   <td data-label="Category"><div className="ap-cell sb-cat">{x.category}</div></td>
   <td data-label="Type"><div className="ap-cell">{label(x.kind)}</div></td>
   <td data-label="Status"><div className="ap-cell"><span className={'md-pill md-pill-'+tone(x.status)}>{label(x.status)}</span></div></td>
   <td data-label="Fee"><div className="ap-cell"><span className={'md-pill md-pill-'+tone(x.fee_status)}>{label(x.fee_status)}</span></div></td>
   <td data-label="Submitted"><div className="ap-cell">{fmt(x.created_at)}</div></td>
   <td data-label="Open"><div className="ap-cell"><Link prefetch={false} className="ap-secondary" href={'/admin/conference/submissions/'+x.id}>View / Edit</Link></div></td></tr>)}</tbody></table></div>
   :<div className="ap-empty" role="status"><h3>{rows.length?'No submissions match.':'No submissions yet.'}</h3><p>{rows.length?'Try another search or status.':'Papers submitted for the conference appear here.'}</p></div>}
  <div className="ap-invoice-pagination"><span>{shown.length?cur*size+1:0}–{Math.min((cur+1)*size,shown.length)} of {shown.length}</span><button type="button" className="ap-secondary" disabled={!cur} onClick={()=>setPage(cur-1)}>Previous</button><button type="button" className="ap-secondary" disabled={(cur+1)*size>=shown.length} onClick={()=>setPage(cur+1)}>Next</button></div></section>;
}
export function SubmissionDetail({sub,versions,rounds,reviewers}:{sub:SubmissionRecord;versions:SubmissionVersion[];rounds:RoundRow[];reviewers:ReviewerRow[]}){
 const router=useRouter();const [tab,setTab]=useState<'details'|'edit'|'reviews'|'rounds'>('details');const [busy,start]=useTransition();
 const [r,act,pending]=useActionState(async(p:SaveResult|null,f:FormData)=>{const x=await roundAction(p,f);if(x.ok)router.refresh();return x;},null);
 const approved=reviewers.filter(x=>x.kind==='reviewer'&&x.status==='approved');
 const call=(fields:Record<string,string>)=>start(async()=>{const f=new FormData();Object.entries(fields).forEach(([k,v])=>f.set(k,v));const x=await roundAction(null,f);if(x.ok)router.refresh();else window.alert(x.message);});
 const out=(id:string,to:string)=>{const notes=window.prompt('Notes for the author (optional)')??'';call({op:'outcome',id,to,notes});};
 return <section className="ppsk-page"><Link prefetch={false} className="ppsk-back" href="/admin/conference/submissions">← All Submissions</Link>
  <header className="ppsk-head"><p className="ap-label">{label(sub.kind).toUpperCase()} · {sub.category.toUpperCase()}</p><h2>{sub.title}</h2><div><span className={'md-pill md-pill-'+tone(sub.status)}>{label(sub.status)}</span> <span className={'md-pill md-pill-'+tone(sub.fee_status)}>Fee {label(sub.fee_status)}</span></div></header>
  <div role="tablist" className="ap-filters">{(['details','edit','reviews','rounds'] as const).map(t=><button key={t} type="button" role="tab" aria-selected={tab===t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{label(t)}</button>)}</div>
  {tab==='details'&&<div><p className="ap-label">SUMMARY</p><p>{sub.summary||'—'}</p>{sub.keywords.length>0&&<p>{sub.keywords.map(k=><span key={k} className="ap-status ap-status-issued">{k}</span>)}</p>}
   <p className="ap-label">VERSIONS ({versions.length})</p>{versions.length?<ul className="ppsk-rows">{versions.map(v=><li key={v.id}><span>v{v.version_no}</span><span>{v.note}</span><span>{fmt(v.created_at)}</span><span className="ap-muted">{v.file_name?v.file_name:'No file attached'}</span></li>)}</ul>:<p className="ap-muted">No versions uploaded.</p>}</div>}
  {tab==='edit'&&<div className="sb-edit"><EditSubmission sub={sub}/>
   <div className="sb-danger"><h3>Delete submission</h3><p className="ap-muted">Removes this submission together with its review rounds and versions. This cannot be undone. Prefer changing the status to Rejected if you only need to close it.</p>
    <DeleteSubmission sub={sub}/></div></div>}
  {tab==='reviews'&&<div>{rounds.filter(x=>x.outcome!=='open').length?<ul className="ppsk-rows">{rounds.filter(x=>x.outcome!=='open').map(x=><li key={x.id}><span>Round {x.round_no}{x.stage_name?' · '+x.stage_name:''}</span><span>{reviewers.find(v=>v.id===x.reviewer_id)?.name??'Unassigned'}</span><span>{x.outcome.toUpperCase()}</span><span className="ap-muted">{x.notes??''}</span></li>)}</ul>:<p className="ap-muted">No reviews submitted yet.</p>}</div>}
  {tab==='rounds'&&<div><p className="ap-label">OPEN NEW REVIEW ROUND</p>
   <form action={act} className="ppsk-form" key={rounds.length}><input type="hidden" name="submission" value={sub.id}/><input name="stage" maxLength={120} placeholder="Stage name, e.g. Quarter-finals"/>
    <select name="reviewer" defaultValue="" aria-label="Reviewer"><option value="">Unassigned</option>{approved.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select>
    <div className="ppsk-form-actions"><button className="ap-primary" disabled={pending}>Open Round</button></div>{r&&<p role={r.ok?'status':'alert'} className={r.ok?'ap-muted':'ap-error'}>{r.message}</p>}</form>
   {rounds.length?<ul className="ppsk-rows">{rounds.map(x=><li key={x.id}><span>Round {x.round_no}{x.stage_name?' · '+x.stage_name:''}</span>
    <select aria-label="Assign reviewer" value={x.reviewer_id??''} disabled={busy||x.outcome!=='open'} onChange={e=>call({op:'assign',id:x.id,reviewer:e.target.value})}><option value="">Unassigned</option>{approved.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select>
    <span>{x.outcome.toUpperCase()}</span>{x.outcome==='open'?(['advance','revise','reject'] as const).map(o=><button type="button" key={o} className="ap-secondary" disabled={busy} onClick={()=>out(x.id,o)}>{label(o)}</button>):<span className="ap-muted">{x.notes??''}</span>}</li>)}</ul>:<p className="ap-muted">No rounds yet. Open the first round above.</p>}</div>}
 </section>;
}

function EditSubmission({sub}:{sub:SubmissionRecord}){
 const router=useRouter();
 const [r,act,pending]=useActionState(async(p:SaveResult|null,f:FormData)=>{const x=await submissionAction(p,f);if(x.ok)router.refresh();return x;},null);
 return <form action={act} className="ppsk-form sb-form"><input type="hidden" name="op" value="edit"/><input type="hidden" name="id" value={sub.id}/>
  <label>Title *<input name="title" defaultValue={sub.title} maxLength={300} required/></label>
  <label>Category *<input name="category" defaultValue={sub.category} maxLength={200} required/></label>
  <label>Summary<textarea name="summary" defaultValue={sub.summary} rows={6} maxLength={5000}/></label>
  <label>Keywords (comma separated)<input name="keywords" defaultValue={sub.keywords.join(', ')} maxLength={500}/></label>
  <div className="sb-two"><label>Status<select name="status" defaultValue={sub.status}>{statuses.slice(1).map(([k,t])=><option key={k} value={k}>{t}</option>)}</select></label>
  <label>Fee status<select name="fee_status" defaultValue={sub.fee_status}><option value="paid">Paid</option><option value="unpaid">Unpaid</option></select></label></div>
  <div className="ppsk-form-actions"><button className="ap-primary" disabled={pending}>{pending?'Saving…':'Save changes'}</button></div>{r&&<p role={r.ok?'status':'alert'} className={r.ok?'ap-muted':'ap-error'}>{r.message}</p>}</form>;
}
function DeleteSubmission({sub}:{sub:SubmissionRecord}){
 const router=useRouter();const [typed,setTyped]=useState('');const [pending,start]=useTransition();const [msg,setMsg]=useState('');
 return <div className="sb-delete"><label>Type the title to confirm<input value={typed} onChange={e=>setTyped(e.target.value)} placeholder={sub.title}/></label>
  <button type="button" className="ap-secondary rt-danger" disabled={pending||typed!==sub.title} onClick={()=>{if(!window.confirm('Permanently delete "'+sub.title+'"?'))return;start(async()=>{const f=new FormData();f.set('op','delete');f.set('id',sub.id);f.set('confirm',typed);const x=await submissionAction(null,f);if(x.ok)router.push('/admin/conference/submissions');else setMsg(x.message);});}}>{pending?'Deleting…':'Delete submission'}</button>{msg&&<p role="alert" className="ap-error">{msg}</p>}</div>;
}
