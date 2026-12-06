import Link from 'next/link';
import {publishedNews,newsDate,newsExcerpt} from '../server/news';
export const metadata={title:'Latest News',description:'News and updates from the Public Policy Professionals Society of Kenya.'};
export const dynamic='force-dynamic';
export default async function NewsPage(){
 const rows=await publishedNews();
 return <article className="conf-page events-page"><section className="conf-hero"><div className="conf-width"><nav className="events-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link> / News</nav><p className="conf-eyebrow">PPPSK · Updates</p><h1>Latest News</h1><p className="conf-theme">News, recaps and announcements from PPPSK.</p></div></section>
 <div className="conf-width events-body">
 {rows===null?<section className="conf-panel" role="status"><h2>News is unavailable right now</h2><p>Please try again shortly.</p></section>
 :rows.length===0?<section className="conf-panel" role="status"><h2>No news published yet</h2><p>Check back soon for updates from PPPSK.</p></section>
 :<section className="events-more"><div className="events-grid catalogue-grid">{rows.map(n=><article key={n.id} className="conf-panel catalogue-card"><p className="conf-eyebrow">{newsDate(n.published_at)}</p><h3>{n.title}</h3><p>{newsExcerpt(n.body)}</p><Link className="conf-button secondary" href={'/news/'+n.id}>Read more</Link></article>)}</div></section>}
 </div></article>;
}
