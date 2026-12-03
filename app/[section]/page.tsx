import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { sections } from '../content';
export const dynamicParams=false;
export function generateStaticParams(){return sections.map(s=>({section:s.slug}));}
type Props={params:Promise<{section:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata>{const {section}=await params;const s=sections.find(x=>x.slug===section);return s?{title:s.title,description:s.description}:{};}
export default async function SectionPage({params}:Props){const {section}=await params;const s=sections.find(x=>x.slug===section);if(!s)notFound();return <><div className="subhero"><div className="wrap"><Link href="/">Home</Link><h1>{s.title}</h1><p className="lead">{s.description}</p></div></div><section className="wrap section"><h2>Planned content and services</h2><p className="muted">This section is a reconstruction outline. Original content and active services will be added after verification against the source backup.</p><ul className="feature-list">{s.items.map(item=><li key={item} id={item.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}>{item}</li>)}</ul></section></>;}

