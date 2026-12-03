import type { Metadata } from 'next';
import Link from 'next/link';
import { sections } from './content';
import './globals.css';
export const metadata: Metadata = {title:{default:'PPPS Africa | Migration preview',template:'%s | PPPS Africa'},description:'Staging preview for the policy professionals website migration.',robots:{index:false,follow:false}};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="en"><body><a className="skip" href="#main">Skip to content</a><div className="notice">Migration preview — not the official live website</div><header><div className="wrap header"><Link className="brand" href="/">PPPS <span>Africa</span><small>Policy professionals</small></Link><nav aria-label="Main navigation">{sections.map(s=><Link key={s.slug} href={'/'+s.slug}>{s.title}</Link>)}</nav></div></header><main id="main">{children}</main><footer><div className="wrap footer"><div><strong>PPPS Africa</strong><p>Website reconstruction preview</p></div><div><p>Target domain: pppsafrica.org</p><p>Membership, payments and account services are not yet active.</p></div></div></footer></body></html>;}

