import {journalIssues} from '../../server/public-content'
import {newsDate,newsExcerpt} from '../../server/news'
import {papers} from '../data'
import {Hero} from '../ui'
export const metadata={title:'Current & Past Issues'}
export const dynamic='force-dynamic'
export default async function Issues(){
 const [rows,articles]=await Promise.all([journalIssues(),papers().catch(()=>null)])
 const groups=new Map<string,{label:string,count:number}>()
 for(const {data:p} of articles||[]){
 const url='/journal?'+new URLSearchParams({year:p.year!,volume:p.volume!,issue:p.issue!})+'#archive'
 groups.set(url,{label:p.year+' · Volume '+p.volume+' / Issue '+p.issue,count:(groups.get(url)?.count||0)+1})
 }
 return <main><Hero tag="PPPJ  /  Open access" title="Current & past issues"><p>Browse the Public Policy Professionals Journal by volume and issue.</p><a className="cta" href="/journal#archive">Search articles →</a></Hero>
 {(!rows||!articles)&&<p role="status">Some issues are temporarily unavailable.</p>}
 <div className="jgrid">{[...groups].sort().reverse().map(([href,x])=><a key={href} className="tile" href={href}><small>{x.count} {x.count===1?'article':'articles'}</small><h3>{x.label} ↗</h3></a>)}</div>
 {rows?.map(r=><article key={r.id}><small>{newsDate(r.published_at)}</small><h2>{r.title}</h2><p>{newsExcerpt(r.body,180)}</p><a href={'/journal/issues/'+r.id}>View issue →</a></article>)}
 {rows&&articles&&!rows.length&&!articles.length&&<article>New issues will appear here when published.</article>}</main>
}
