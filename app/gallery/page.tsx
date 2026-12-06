import Link from 'next/link';
import {programmeImages} from '../gallery-static';
import {galleryPhotos} from '../server/public-content';
export const metadata={title:'Photo Gallery',description:'Photos from PPPSK events, partnerships and programmes.'};
export const dynamic='force-dynamic';
const labels:Record<string,string>={events:'Events',partnerships:'Partnerships',programs:'Programmes'};
export default async function GalleryPage(){
 const photos=await galleryPhotos();
 const groups=Object.keys(labels).map(k=>({k,rows:(photos??[]).filter(p=>p.category===k)})).filter(g=>g.rows.length);
 return <main className="flex-grow"><section className="ppps-complete-page"><div className="ppps-page-hero"><div><h1>Photo Gallery</h1><p>Explore photos from our events, partnerships and programmes.</p></div></div>
 <div className="ppps-page-body">
 {groups.map(g=><section key={g.k}><h2>{labels[g.k]}</h2><div className="ppps-gallery">{g.rows.map(p=><a key={p.id} href={p.image_url} target="_blank" rel="noopener noreferrer"><img src={p.image_url} alt={p.caption||labels[g.k]+' photo'} loading="lazy" decoding="async"/>{p.caption&&<span>{p.caption}</span>}</a>)}</div></section>)}
 {photos===null&&<p className="ppps-page-note" role="status">Event photos are unavailable right now. Please try again shortly.</p>}
 <section><h2>Our programmes</h2><div className="ppps-gallery">{programmeImages.map(i=><Link key={i.src} href={i.href}><img src={i.src} srcSet={i.srcSet} sizes="(max-width: 767px) 100vw, 50vw" alt={i.alt} width={i.w} height={i.h} loading="lazy" decoding="async"/><span>{i.alt}</span></Link>)}</div></section>
 </div></section></main>;
}
