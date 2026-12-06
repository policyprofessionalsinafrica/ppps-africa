'use client';
import {useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import {contactMessageAction} from './manage-actions';
import type {ContactMessage} from '../server/restored-types';

const tabs=['all','new','read','replied','archived'] as const;
/** Website contact messages: filter, mark read/replied/archived, reply by email, delete. */
export function ContactMessages({rows}:{rows:ContactMessage[]}){
 const [tab,setTab]=useState<typeof tabs[number]>('new'),[note,setNote]=useState(''),[pending,start]=useTransition(),router=useRouter();
 const shown=rows.filter(r=>tab==='all'||r.status===tab);
 const run=(id:string,op:'status'|'delete',status?:string)=>{if(op==='delete'&&!confirm('Delete this message permanently?'))return;start(async()=>{const r=await contactMessageAction(id,op,status);setNote(r.message);if(r.ok)router.refresh();});};
 return <section className="ap-panel"><h2>Website contact messages</h2><p>Messages sent from the public Contact page. Replies go from your own email; mark the message once handled.</p>
  <div className="ap-filters">{tabs.map(t=><button key={t} type="button" aria-pressed={tab===t} onClick={()=>setTab(t)}>{t.toUpperCase()} <span className="ppsk-count">{t==='all'?rows.length:rows.filter(r=>r.status===t).length}</span></button>)}</div>
  {note&&<p role="status">{note}</p>}
  {shown.length?<div className="cm-list">{shown.map(r=><article key={r.id} className="cm-card"><header><strong>{r.name}</strong> <a href={'mailto:'+r.email+'?subject=Re: your message to PPPSK'}>{r.email}</a><span className="cm-date">{new Date(r.created_at).toLocaleString('en-KE')}</span><span className={'cm-pill cm-'+r.status}>{r.status}</span></header><p>{r.message}</p>
   <div className="cm-actions">{r.status!=='read'&&<button type="button" disabled={pending} onClick={()=>run(r.id,'status','read')}>Mark read</button>}{r.status!=='replied'&&<button type="button" disabled={pending} onClick={()=>run(r.id,'status','replied')}>Mark replied</button>}{r.status!=='archived'&&<button type="button" disabled={pending} onClick={()=>run(r.id,'status','archived')}>Archive</button>}<button type="button" className="cm-del" disabled={pending} onClick={()=>run(r.id,'delete')}>Delete</button></div></article>)}</div>:<p className="ap-muted">No {tab==='all'?'':tab+' '}messages.</p>}
 </section>;
}
