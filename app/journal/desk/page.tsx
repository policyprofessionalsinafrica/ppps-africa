import DeskUpdates from "./updates"
import {currentSession,type Session} from '../../server/session'
import {settings,papers,access,choices,readable,type Config,type Row} from '../data'
import {Action,Field,FileBox,Check,Pick,Downloads,Hero,Login} from '../ui'
export const metadata={title:'Journal desk',robots:{index:false,follow:false}}
function RecordPanel({r,c,s,filter}:{r:Row,c:Config,s:Session,filter:string}){
 const p=r.data,{stage}=p,{own,edit,lead,chief,finance,mine}=access(s,c,p)
 const active=stage==='Under Review',current=p.reviews.filter(x=>x.round===p.round)
 const canInvite=['Editorial Assessment','Revised Manuscript Submitted','Final Editorial Decision'].includes(stage)
 const editor=c.team.find(x=>x.id===p.editor)
 const candidates=c.team.filter(x=>x.role==='Reviewer'&&x.id!==p.author&&x.id!==p.editor&&(!active||!current.some(y=>y.user===x.id)))
 const form=(op:string,label:string,children?:React.ReactNode)=><Action row={r} op={op} label={label}>{children}</Action>
 const note=(l:string)=><Field n="note" l={l} t="area"/>
 const rid=(id:string)=><input type="hidden" name="rid" value={id}/>
 const files=p.files.filter(x=>readable(p,x,access(s,c,p))&&(!mine.length||x.kind==='Blind'))
 return <details id={r.id} open={undefined}><summary><span><small>{p.ref} · {own?'Author':edit?'Editorial':mine.length?'Reviewer':'Finance'}</small><strong>{edit||own?p.title:mine.length?p.blind:p.invoice}</strong></span><span className="token">{mine.length?mine.at(-1)?.state:stage}</span></summary>
 {(edit||own)&&<><p>{p.authors}</p><p>{p.email} · {p.phone}</p><small>{p.category} · Version {p.version}</small><p>{p.abstract}</p><p>Keywords · {p.keywords}</p><p>Conflicts · {p.conflict}<br/>Funding · {p.funding}<br/>Ethics · {p.ethics}</p>{stage==='Published'&&<a href={'/journal/article/'+r.id}>View published article ↗</a>}</>}
 <Downloads id={r.id} files={files}/>
 {p.invoice&&(own||finance)&&<section><small>{p.receipt?'Paid · '+p.receipt:p.reference?'Awaiting verification':'Unpaid'}</small><h3>{p.invoice} · KES {p.fee}</h3><p>{p.email} · {p.instructions}</p><p>{p.reference}</p>
 {own&&!p.receipt&&form('payment','Send payment reference',<><Pick n="method" l="Payment channel" items={['M-Pesa','Bank transfer']}/><Field n="reference" l="Transaction reference"/></>)}
 {finance&&p.reference&&!p.receipt&&<>{form('confirm','Issue receipt',<Check n="verified" l="I verified the amount, payer and unique reference against our records."/>)}
 {form('return','Return to author',note('Reason for returning the payment'))}</>}</section>}
 {own&&stage==='Revision Required'&&form('resubmit','Submit revision',<><FileBox n="Manuscript" l="Revised anonymous manuscript" word/><FileBox n="Response" l="Point-by-point response" word/><FileBox n="Supplement" l="Additional materials" opt word/><FileBox n="Title" l="Updated title page" opt word/><Check n="anonymous" l="All review material is anonymised."/></>)}
 {own&&p.proof&&<>{form('sign','Approve latest proof')}{form('corrections','Request corrections',note('Proof corrections'))}</>}
 {mine.map(x=><section key={x.id}><small>Round {x.round} · {x.state}</small><h3>Review due {x.due.slice(0,10)} · Nairobi</h3><p>{x.report}</p><p>{x.recommendation}</p><p>{x.feedback}</p><p>{x.privateNote}</p>{x.messages.map((m,i)=><p key={i}>{m}</p>)}
 {active&&x.round===p.round&&['Invited','Accepted'].includes(x.state)&&<>
 {x.state==='Invited'?form('accept','Accept invitation',<>{rid(x.id)}<Check n="independent" l="I have no conflict of interest and will keep this work confidential."/></>):form('report','Submit confidential review',<>{rid(x.id)}<Field n="report" l="Assess originality, methods, evidence and policy relevance" t="area"/><Field n="private" l="Confidential comments to editor" t="area"/><Field n="feedback" l="Anonymous feedback for author, subject to editorial clearance" t="area"/><Pick n="choice" l="Recommendation" items={choices}/><FileBox n="Annotation" l="Annotated manuscript for editor" opt/><FileBox n="ReviewSupport" l="Supporting document for editor" opt/></>)}
 {form('decline','Decline or disclose conflict',<>{rid(x.id)}<Field n="reason" l="Reason or conflict of interest"/></>)}
 {form('message','Send to editor',<>{rid(x.id)}{note('Private message')}</>)}</>}</section>)}
 {edit&&<>
 <h3>Editorial desk · {editor?.name||'Unassigned'}</h3>
 {lead&&stage==='Submitted'&&form('screen','Start screening')}
 {lead&&!['Submitted','Published','Rejected'].includes(stage)&&form('assign',stage==='Initial Screening'?'Pass screening and assign':'Reassign editor',<>
 {stage==='Initial Screening'&&<><Check n="screened" l="I checked completeness, journal guidelines, ethics and scope."/><Field n="checks" l="Originality and similarity screening notes"/></>}
 <label>Handling editor<select required name="editor" defaultValue=""><option value="">Select an editor</option>{c.team.filter(t=>t.role==='Editor'&&t.id!==p.author&&!p.reviews.some(x=>x.user===t.id)).map(t=><option key={t.id} value={t.id}>{t.name} · {t.expertise}</option>)}</select></label></>)}
 {p.reviews.map(x=><section key={x.id}><small>Round {x.round} · {x.state} {['Invited','Accepted'].includes(x.state)&&Date.parse(x.due)<Date.now()?'· Overdue':''}</small><h3>{x.email}</h3>Due {x.due.slice(0,10)} · {x.recommendation}<p>{x.report}</p><p>{x.privateNote}</p>{x.feedback&&<p>Feedback for author · {x.feedback}</p>}{x.messages.map((m,i)=><p key={i}>{m}</p>)}
 {active&&x.round===p.round&&['Invited','Accepted'].includes(x.state)&&<>{form('message','Send to reviewer',<>{rid(x.id)}{note('Confidential message')}</>)}{form('withdraw','Withdraw invitation',rid(x.id))}</>}</section>)}
 {(canInvite||active)&&<section><h3>{active?'Add or replace reviewers':'Start a review round'}</h3>
 <form className="filters" action={'/journal/desk#'+r.id}><input name="expert" placeholder="Search expertise, discipline or name" aria-label="Search reviewers" defaultValue={filter}/><button>Find</button></form>
 {form('invite','Send invitations',<>
 {!active&&<><Field n="blind" l="Anonymised title for invitations"/><Field n="summary" l="Anonymised abstract" t="area"/><Field n="terms" l="Anonymised keywords"/><FileBox n="Blind" l="Cleared anonymous review copy"/><Check n="cleared" l="I checked originality, reviewer independence and removed identifying text, comments and metadata."/></>}
 <p>{active?'Select at least one reviewer.':'Select at least two independent reviewers.'} Search matches appear first.</p>
 {candidates.sort((a,b)=>Number(matches(b))-Number(matches(a))).map(x=><label className="tick" key={x.id}><input type="checkbox" name="reviewer" value={x.id}/>{filter&&matches(x)?'★ ':''}{x.name} · {x.expertise}</label>)}
 {!candidates.length&&<p>No available reviewers. Ask the administrator to register reviewers in Journal Management.</p>}
 <Field n="due" l="Deadline, end of day in Nairobi" t="date"/></>)}</section>}
 {(stage==='Reviews Completed'||(stage==='Revised Manuscript Submitted'&&current.filter(x=>x.state==='Completed').length>=2))&&form('consider','Refer to Editor-in-Chief',note('Confidential assessment and recommendation'))}
 {(canInvite||stage==='Initial Screening')&&<section><h3>Editorial outcome</h3><p>Include cleared feedback in your decision. Remove reviewer identities and private comments.</p>
 {form('revise','Request revision',<><Pick n="level" l="Revision type" items={['Minor revision','Major revision','Technical corrections']}/>{note('Instructions for author')}</>)}
 {chief&&stage==='Final Editorial Decision'&&form('approve','Accept manuscript',note('Acceptance letter'))}
 {(chief||(lead&&stage==='Initial Screening'))&&form('reject','Reject manuscript',note('Rejection letter and reasons'))}</section>}
 {['Accepted','Copyediting and Proofreading'].includes(stage)&&form('proof','Send proof to author',<FileBox n="Proof" l="Latest copyedited proof"/>)}
 {lead&&stage==='Published'&&p.registration!=='Registered'&&form('doi','Record registered DOI',<Field n="doi" l="Registered DOI" v={p.doi}/>)}
 {lead&&stage==='Publication Processing' &&form('publish','Publish in archive',<>
 <div className="jgrid"><Field n="year" l="Year"/><Field n="volume" l="Volume"/><Field n="issue" l="Issue"/><Field n="doi" l="DOI" opt/></div>
 <Pick n="registration" l="DOI status" items={['Not assigned','Pending','Registered']}/><Field n="references" l="References" t="area"/><FileBox n="Article" l="Publication-ready article"/><FileBox n="Appendix" l="Public supplementary materials" opt/><Check n="cleared" l="I checked the public byline, abstract, metadata and files against the approved proof."/></>)}
 </>}
 {(own||edit)&&<>{form('letter',own?'Write to editor':'Write to author',note('Correspondence shared with the author and editorial team'))}
 <h3>Manuscript history</h3>{p.audit.filter(x=>edit||x.visible).reverse().map((x,i)=><div className="event" key={i}><small>{x.at.slice(0,16).replace('T',' ')} UTC {edit?' · '+x.actor:''}</small><b>{x.action}</b><p>{x.note}</p></div>)}</>}
 </details>
 function matches(x:Config['team'][number]){return (x.name+' '+x.expertise).toLowerCase().includes(String(filter).toLowerCase())}
}
export default async function Desk({searchParams}:{searchParams:Promise<{expert?:string,saved?:string,q?:string,status?:string}>}){
 const s=await currentSession()
 if(!s)return <Login path="desk"/>
 const c=(await settings()).data,a=access(s,c),rows=await papers(s,c)
 const {expert='',saved,q='',status=''}=await searchParams
 const list=rows.filter(({data:p})=>{
 const x=access(s,c,p)
 return (x.edit||x.own||x.mine.length||(x.finance&&p.invoice))&&(!status||status===p.stage)&&[p.ref,x.edit||x.own?p.title:x.mine.length?p.blind:p.invoice].join(' ').toLowerCase().includes(String(q).toLowerCase())
 })
 return <main><DeskUpdates/><Hero tag={a.role|| (s.admin?'Administrator':'Author')} title="Journal desk"><div className="jline"><a className="cta" href="/journal/submit">New manuscript →</a>{a.lead&&<a href="/journal/manage">Management &amp; reports ↗</a>}</div></Hero>
 {saved&&<p role="status">Saved. Your desk is up to date.</p>}
 <div className="jgrid">{['All','Under Review','Revision Required','Published'].map(x=><a className="tile" key={x} href={x==='All'?'/journal/desk':'?status='+encodeURIComponent(x)}>{x}<strong>{rows.filter(r=>x==='All'||r.data.stage===x).length}</strong></a>)}</div>
 <form className="filters"><input aria-label="Search desk" name="q" defaultValue={q} placeholder="Search title, topic or reference"/><select name="status" aria-label="Status" defaultValue={status}><option value="">All stages</option>{[...new Set(rows.map(x=>x.data.stage))].map(x=><option key={x}>{x}</option>)}</select><button>Filter</button></form>
 {list.length?list.map(r=><RecordPanel key={r.id} r={r} s={s} c={c} filter={expert}/>):<article><h3>No matching manuscripts</h3><p>Your submissions and assignments will appear here.</p></article>}</main>
}
