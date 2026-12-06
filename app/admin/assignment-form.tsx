'use client';
import {useActionState,useState} from 'react';
import Link from 'next/link';
import {assignmentAction,type CourseResult} from './course-actions';
import type {CourseAssignment} from '../server/restored-types';

export function AssignmentForm({slug,title,initial}:{slug:string;title:string;initial:CourseAssignment}){
 const [r,act,p]=useActionState<CourseResult|null,FormData>(assignmentAction,null);
 const [rows,setRows]=useState(initial.rubric.length?initial.rubric.map(x=>({d:x.description,m:String(x.marks)})):[{d:'',m:'10'}]);
 const total=rows.reduce((a,x)=>a+(Number(x.m)||0),0);
 const set=(i:number,k:'d'|'m',v:string)=>setRows(rows.map((x,j)=>j===i?{...x,[k]:v}:x));
 return <section className="ppsk-page"><Link className="ppsk-back" href={'/admin/academy/programmes/'+slug}>← {title}</Link>
  <header className="ppsk-head"><h2>Final Assignment</h2><p className="ap-muted">One-per-programme submission learners complete after all modules are done.</p></header>
  <form action={act} className="ppsk-form"><input type="hidden" name="slug" value={slug}/>
   <h3>ASSIGNMENT CONTENT</h3>
   <label>TASK *<textarea name="task" rows={4} required defaultValue={initial.task} placeholder="Describe what learners must produce and submit…"/></label>
   <label>INSTRUCTIONS<textarea name="instructions" rows={10} defaultValue={initial.instructions} placeholder="Structure your submission as follows: title and issue statement, background and context, policy options, recommendation…"/></label>
   <label>EXECUTIVE SUMMARY WORD LIMIT<input name="word_limit" type="number" min={0} defaultValue={initial.word_limit??''} placeholder="e.g. 300 (optional)"/></label>
   <h3>RUBRIC CRITERIA</h3>
   {rows.map((x,i)=><div key={i} className="ppsk-card"><div className="ppsk-row-between"><strong>CRITERION {i+1}</strong><button type="button" className="ap-secondary" onClick={()=>setRows(rows.filter((_,j)=>j!==i))}>Remove ×</button></div>
    <textarea name="rdesc" rows={2} value={x.d} onChange={e=>set(i,'d',e.target.value)} placeholder="Describe this criterion…"/>
    <label>MAX MARKS <input name="rmarks" type="number" min={0} value={x.m} onChange={e=>set(i,'m',e.target.value)}/> pts</label></div>)}
   <button type="button" className="ap-secondary" onClick={()=>setRows([...rows,{d:'',m:'10'}])}>+ Add criterion</button>
   <p>Total: {total} marks</p>
   {r&&<p role={r.ok?'status':'alert'}>{r.message}</p>}
   <div className="ppsk-form-actions"><button className="ap-primary" disabled={p}>{p?'Saving…':'Save Changes'}</button></div>
  </form>
  <Link href={'/admin/academy/programmes/'+slug+'/course'}>Course Builder →</Link></section>;
}
