import Link from 'next/link';
import {notFound} from 'next/navigation';
import {journalIssue,textBlocks} from '../../../server/public-content';
import {newsDate,newsExcerpt} from '../../../server/news';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{id:string}>}){const a=await journalIssue((await params).id);return a?{title:a.title,description:newsExcerpt(a.body,160)}:{title:'Journal issue'};}
export default async function Issue({params}:{params:Promise<{id:string}>}){
 const a=await journalIssue((await params).id);if(!a)notFound();
 return <main className="flex-grow"><section className="ppps-complete-page"><div className="ppps-page-hero"><div><h1>{a.title}</h1><p>{newsDate(a.published_at)} · Public Policy Professionals Journal (PPPJ)</p></div></div>
 <div className="ppps-page-body">{textBlocks(a.body).map((b,i)=>b.list?<ul key={i}>{b.lines.map((l,j)=><li key={j}>{l}</li>)}</ul>:<p key={i}>{b.lines[0]}</p>)}<p><Link className="ppps-page-button" href="/journal/issues">← All issues</Link></p></div></section></main>;
}
