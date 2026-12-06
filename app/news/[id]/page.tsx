import Link from 'next/link';
import {notFound} from 'next/navigation';
import {publishedArticle,newsDate,newsExcerpt} from '../../server/news';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{id:string}>}){const a=await publishedArticle((await params).id);return a?{title:a.title,description:newsExcerpt(a.body,160)}:{title:'News'};}
// Plain-text body: blank lines separate paragraphs; consecutive lines starting "- " become a list. Rendered as text, never as HTML.
function blocks(body:string){const out:{list:boolean;lines:string[]}[]=[];for(const chunk of body.replace(/\r/g,'').split(/\n\s*\n/)){const lines=chunk.split('\n').map(l=>l.trim()).filter(Boolean);if(!lines.length)continue;const head:string[]=[];let i=0;while(i<lines.length&&!lines[i].startsWith('- '))head.push(lines[i++]);if(head.length)out.push({list:false,lines:[head.join(' ')]});if(i<lines.length)out.push({list:true,lines:lines.slice(i).map(l=>l.replace(/^-\s+/,''))});}return out;}
export default async function Article({params}:{params:Promise<{id:string}>}){
 const a=await publishedArticle((await params).id);if(!a)notFound();
 return <article className="conf-page"><section className="conf-hero"><div className="conf-width"><nav className="events-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link> / <Link href="/news">News</Link></nav><p className="conf-eyebrow">{newsDate(a.published_at)}</p><h1>{a.title}</h1></div></section>
 <div className="conf-width events-body"><section className="conf-panel">{blocks(a.body).map((b,i)=>b.list?<ul key={i}>{b.lines.map((l,j)=><li key={j}>{l}</li>)}</ul>:<p key={i}>{b.lines[0]}</p>)}<p><Link className="conf-button secondary" href="/news">← All news</Link></p></section></div></article>;
}
