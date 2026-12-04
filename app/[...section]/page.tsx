import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {localPages} from '../local-pages';
import {PartnerLogos} from '../partner-logos';

type Props={params:Promise<{section:string[]}>};
export const dynamicParams=false;
export function generateStaticParams(){return localPages.filter(p=>!p.slug.startsWith('admin/')&&p.slug!=='admin'&&p.slug!=='editorial'&&!['login','register','privacy','terms','conference','conference/2027/register','events'].includes(p.slug)).map(p=>({section:p.slug.split('/')}));}
export async function generateMetadata({params}:Props):Promise<Metadata>{const {section}=await params;const p=localPages.find(x=>x.slug===section.join('/'));return {title:p?.title??'Page not found'};}
export default async function LocalPage({params}:Props){
 const {section}=await params;const slug=section.join('/');const p=localPages.find(x=>x.slug===slug);if(!p)notFound();
 const related=localPages.filter(x=>x.slug!==slug&&(x.slug===section[0]||x.slug.startsWith(section[0]+'/')));
 return <><div className="subhero"><div className="wrap"><Link href="/">Home</Link><h1>{p.title}</h1></div></div><section className="wrap section">{(slug==='appcc/partners'||slug==='partnerships-for-impact')&&<PartnerLogos/>}<p className="muted">This local page is ready for the saved HTML content. The complete capture is displayed automatically when the migration archive is present. Live services are not yet enabled.</p>{p.headings.length>0&&<ul className="feature-list">{p.headings.map(heading=><li key={heading} id={heading.toLowerCase().replace(/&/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}>{heading}</li>)}</ul>}{related.length>0&&<><h2>Related pages</h2><ul className="feature-list">{related.map(x=><li key={x.slug}><Link href={'/'+x.slug}>{x.title}</Link></li>)}</ul></>}<Link className="button dark" href="/">Return home</Link></section></>;
}
