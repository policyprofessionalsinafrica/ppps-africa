'use client';
import {useActionState,useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {roundAction,type SaveResult} from './manage-actions';
import {label,type SubmissionRecord,type SubmissionVersion,type RoundRow,type ReviewerRow} from '../server/restored-types';

const fmt=(v:string)=>new Date(v).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
export function SubmissionsList({rows,basePath='/admin/conference/submissions',kindLabel='paper'}:{rows:SubmissionRecord[];basePath?:string;kindLabel?:string}){
 const count=(s:string)=>rows.filter(x=>x.status===s).length;
 return <section className="ppsk-page"><header className="ppsk-head"><h2>Submissions</h2><p className="ap-muted">All {kindLabel} submissions. Click a row to manage review rounds, assign evaluators, and record outcomes.</p></header>
  <div className="ap-filters"><span>ALL {rows.length}</span><span>SUBMITTED {count('submitted')}</span><span>IN REVIEW {count('in_review')}</span><span>REVISION {count('revision')}</span><span>ADVANCED {count('advanced')}</span><span>FINALIST {count('finalist')}</span><span>REJECTED {count('rejected')}</span></div>
  {rows.length?<ul className="ppsk-rows">{rows.map(x=><li key={x.id}><div><strong>{x.title}</strong><p className="ap-muted">{x.summary.length>60?x.summary.slice(0,60)+'…':x.summary}</p><small>{x.category.toUpperCase()}</small></div><span>{label(x.kind)}</span><span className="ap-status ap-status-issued">{label(x.status)}</span><span>{label(x.fee_status)}</span><span>{fmt(x.created_at)}</span><Link prefetch={false} href={basePath+'/'+x.id}>View →</Link></li>)}</ul>:<p className="ap-muted">No submissions yet.</p>}
  <p className="ap-muted">SHOWING {rows.length} OF {rows.length} SUBMISSIONS</p></section>;
}
export function SubmissionDetail({sub,versions,rounds,reviewers,basePath='/admin/conference/submissions',reviewerKind='reviewer'}:{sub:SubmissionRecord;versions:SubmissionVersion[];rounds:RoundRow[];reviewers:ReviewerRow[];basePath?:string;reviewerKind?:string}){
 const router=useRouter();const [tab,setTab]=useState<'details'|'reviews'|'rounds'>('details');const [busy,start]=useTransition();
 const [r,act,pending]=useActionState(async(p:SaveResult|null,f:FormData)=>{const x=await roundAction(p,f);if(x.ok)router.refresh();return x;},null);
 const approved=reviewers.filter(x=>x.kind===reviewerKind&&x.status==='approved');
 const call=(fields:Record<string,string>)=>start(async()=>{const f=new FormData();Object.entries(fields).forEach(([k,v])=>f.set(k,v));const x=await roundAction(null,f);if(x.ok)router.refresh();else window.alert(x.message);});
 const out=(id:string,to:string)=>{const notes=window.prompt('Notes for the author (optional)')??'';call({op:'outcome',id,to,notes});};
 return <section className="ppsk-page"><Link prefetch={false} className="ppsk-back" href={basePath}>← All Submissions</Link>
  <header className="ppsk-head"><p className="ap-label">{label(sub.kind).toUpperCase()} · {sub.category.toUpperCase()}</p><h2>{sub.title}</h2><div><span className="ap-status ap-status-issued">{label(sub.status)}</span> <span>Fee: {sub.fee_status.toUpperCase()}</span></div></header>
  <div role="tablist" className="ap-filters">{(['details','reviews','rounds'] as const).map(t=><button key={t} type="button" role="tab" aria-selected={tab===t} className={tab===t?'ap-primary':'ap-secondary'} onClick={()=>setTab(t)}>{label(t)}</button>)}</div>
  {tab==='details'&&<div>{sub.author_name&&<div><p className="ap-label">AUTHOR</p><p><strong>{sub.author_name}</strong> · <a href={'mailto:'+sub.author_email}>{sub.author_email}</a>{sub.author_phone?' · '+sub.author_phone:''}<br/>{sub.organisation}{sub.country?', '+sub.country:''}{sub.reference?' · Ref '+sub.reference:''}</p>{sub.co_authors&&<p className="ap-muted">Co-authors: {sub.co_authors}</p>}{sub.file_path&&<p><a className="ap-secondary" href={'/api/admin/conference-file?id='+sub.id}>Download {sub.file_name||'file'}</a></p>}</div>}<p className="ap-label">SUMMARY</p><p>{sub.summary||'-'}</p>{sub.keywords.length>0&&<p>{sub.keywords.map(k=><span key={k} className="ap-status ap-status-issued">{k}</span>)}</p>}
   <p className="ap-label">VERSIONS ({versions.length})</p>{versions.length?<ul className="ppsk-rows">{versions.map(v=><li key={v.id}><span>v{v.version_no}</span><span>{v.note}</span><span>{fmt(v.created_at)}</span><span className="ap-muted">{v.file_name?v.file_name:'No file attached'}</span></li>)}</ul>:<p className="ap-muted">No versions uploaded.</p>}</div>}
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
