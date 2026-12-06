'use client';
import {useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import {enquiryAction} from './manage-actions';
import type {EnquiryRecord} from '../server/restored-types';

const kinds=['all','internship','volunteer','spontaneous','donation','sponsorship','partnership'] as const;
const kindLabel:Record<string,string>={internship:'Internship',volunteer:'Volunteer',spontaneous:'Job application',donation:'Donation',sponsorship:'Sponsorship',partnership:'Partnership'};
const statuses=['new','contacted','closed'] as const;
/** Enquiries from the Get Involved, Donate & Partner and Opportunities pages. */
export function Enquiries({rows}:{rows:EnquiryRecord[]}){
 const [kind,setKind]=useState<typeof kinds[number]>('all'),[status,setStatus]=useState<'all'|typeof statuses[number]>('new'),[note,setNote]=useState(''),[pending,start]=useTransition(),router=useRouter();
 const shown=rows.filter(r=>(kind==='all'||r.kind===kind)&&(status==='all'||r.status===status));
 const run=(id:string,op:'status'|'delete',s?:string)=>{if(op==='delete'&&!confirm('Delete this enquiry permanently?'))return;start(async()=>{const r=await enquiryAction(id,op,s);setNote(r.message);if(r.ok)router.refresh();});};
 return <section className="ap-panel"><h2>Opportunities &amp; Partnerships</h2><p>Enquiries sent from the public Get Involved pages: internships, volunteering, spontaneous job applications, donations, sponsorship and partnerships. Reply from your own email and mark each one once handled.</p>
  <div className="ap-filters">{kinds.map(k=><button key={k} type="button" aria-pressed={kind===k} onClick={()=>setKind(k)}>{(k==='all'?'ALL':kindLabel[k].toUpperCase())} <span className="ppsk-count">{k==='all'?rows.length:rows.filter(r=>r.kind===k).length}</span></button>)}</div>
  <div className="ap-filters">{(['all',...statuses] as const).map(s=><button key={s} type="button" aria-pressed={status===s} onClick={()=>setStatus(s)}>{s.toUpperCase()}</button>)}</div>
  {note&&<p role="status">{note}</p>}
  {shown.length?<div className="cm-list">{shown.map(r=><article key={r.id} className="cm-card"><header><strong>{r.name}</strong> <a href={'mailto:'+r.email+'?subject='+encodeURIComponent('Re: your PPPSK '+(kindLabel[r.kind]||r.kind).toLowerCase()+(r.reference?' ('+r.reference+')':''))}>{r.email}</a>{r.phone&&<span> · {r.phone}</span>}<span className="cm-date">{new Date(r.created_at).toLocaleString('en-KE')}</span><span className={'cm-pill cm-'+(r.status==='new'?'new':r.status==='contacted'?'replied':'archived')}>{r.status}</span></header>
   <p><strong>{kindLabel[r.kind]||r.kind}{r.tier?' · '+r.tier:''}</strong>{r.organisation?' · '+r.organisation:''}{r.reference?' · '+r.reference:''}</p><p style={{whiteSpace:'pre-wrap'}}>{r.message}</p>
   {r.file_path&&<p><a href={'/api/admin/enquiry-file?id='+r.id}>Download {r.file_name||'attachment'}</a></p>}
   <div className="cm-actions">{statuses.filter(s=>s!==r.status).map(s=><button key={s} type="button" disabled={pending} onClick={()=>run(r.id,'status',s)}>Mark {s}</button>)}<button type="button" className="cm-del" disabled={pending} onClick={()=>run(r.id,'delete')}>Delete</button></div></article>)}</div>:<p className="ap-muted">No matching enquiries.</p>}
 </section>;
}
