import {notFound} from 'next/navigation'
import {currentSession} from '../../server/session'
import {settings,access,papers,roles,type Review} from '../data'
import {Action,Field,Hero,Pick,Login} from '../ui'
export const metadata={title:'Journal management',robots:{index:false,follow:false}}
function rate(n:number,total:number){return total?Math.round(100*n/total)+'%':'—'}
function performance(rs:Review[]){
 const completed=rs.filter(x=>x.completed)
 const days=completed.reduce((n,x)=>n+Date.parse(x.completed!)-Date.parse(x.invited),0)/86400000
 return <p>{rs.length} invited · {rate(rs.filter(x=>['Accepted','Completed','Declined'].includes(x.state)).length,rs.length)} responded · {rate(completed.length,rs.length)} completed · {completed.length?(days/completed.length).toFixed(1)+' days on average':'No completed reviews'} · {rs.filter(x=>['Invited','Accepted'].includes(x.state)&&Date.parse(x.due)<Date.now()).length} overdue</p>
}
export default async function Manage({searchParams}:{searchParams:Promise<{saved?:string}>}){
 const s=await currentSession()
 if(!s)return <Login path="manage"/>
 const r=await settings(),c=r.data
 if(!access(s,c).lead)notFound()
 const all=(await papers(s,c)).map(x=>x.data),reviews=all.filter(p=>p.author!==s.user.id).flatMap(x=>x.reviews)
 const yes=all.filter(p=>p.audit.some(a=>a.action==='Accepted')).length,no=all.filter(p=>p.stage==='Rejected').length
 const counts=new Map<string,number>()
 for(const p of all.filter(x=>x.published)){
 const key=p.year+' · Volume '+p.volume+' / Issue '+p.issue
 counts.set(key,1+(counts.get(key)||0))
 }
 return <main><Hero tag="Editorial office  /  PPPJ" title="Journal management"><div className="jline"><a className="cta" href="/journal/desk">Manuscript queue →</a>{s.admin&&<a href="/editorial/journal">Manage issue pages ↗</a>}</div></Hero>
 {(await searchParams).saved&&<p role="status">Journal settings saved.</p>}
 <div className="jgrid">{[['Received',all.length],['Accepted',yes+' · '+rate(yes,yes+no)],['Rejected',no+' · '+rate(no,yes+no)],['Published',all.filter(x=>x.published).length]].map(([k,v])=><div className="tile" key={k}>{k}<strong>{v}</strong></div>)}</div>
 <div className="jgrid"><article><small>Live pipeline</small><h2>By stage</h2>{[...new Set(['Under Review','Revision Required','Final Editorial Decision',...all.map(p=>p.stage)])].map(stage=><a className="jline spread event" key={stage} href={'/journal/desk?status='+encodeURIComponent(stage)}>{stage}<b>{all.filter(p=>p.stage===stage).length}</b></a>)}</article>
 <article><small>Publication output</small><h2>Volumes &amp; issues</h2>{counts.size?[...counts].sort().reverse().map(([k,n])=><p key={k}>{k} · {n} articles</p>):<p>Published articles will appear here by year and issue.</p>}<a href="/journal">View public archive ↗</a></article></div>
 <article><small>Peer review</small><h2>Reviewer performance</h2>{performance(reviews)}<p>Rates use invitations as the denominator. Time runs from invitation to report submission. Your own manuscripts are excluded.</p>{[...new Set(reviews.map(x=>x.email))].map(email=><div className="event" key={email}><b>{email}</b>{performance(reviews.filter(x=>x.email===email))}</div>)}</article>
 {s.admin&&<><div className="jgrid"><article><small>Access control</small><h2>Assign a role</h2><p>Use a confirmed PPPSK email. Saving replaces that account’s journal role.</p>
 <Action row={r} op="staff" label="Save team member"><Field n="name" l="Full name"/><Field n="email" l="Account email" t="email"/><Pick n="role" l="Journal role" items={roles}/><Field n="expertise" l="Discipline, expertise and keywords (required for reviewers)" opt/></Action></article>
 <article><small>Manual payments</small><h2>Publication fee</h2><p>Applies to future submissions only. Use zero for free publication. Invoices are issued after acceptance.</p>
 <Action row={r} op="fees" label="Save fee policy"><Field n="fee" l="Amount in KES" t="number" v={String(c.fee)}/><Field n="instructions" l="M-Pesa or bank instructions, required for paid publication" t="area" opt v={c.instructions}/></Action></article></div>
 <article><small>Journal team · {c.team.length}</small><h2>Assigned roles</h2>{!c.team.length&&<p>Start by adding an Editor-in-Chief, a managing editor, a handling editor and two independent reviewers.</p>}{c.team.map(t=><div className="jline spread event" key={t.id}><div><b>{t.name} · {t.role}</b><p>{t.email} · {t.expertise}</p></div><Action row={r} op="remove" label="Remove role"><input type="hidden" name="staff" value={t.id}/></Action></div>)}</article>
 <details><summary>Settings history</summary>{c.audit.slice().reverse().map((x,i)=><p key={i}>{x.at} · {x.actor} · {x.action} · {x.note}</p>)}</details></>}</main>
}
