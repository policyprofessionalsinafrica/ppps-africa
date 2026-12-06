import {AcademyCta} from '../academy-cta';
import Link from 'next/link';
import {currentSession} from '../../server/session';
import {authConfig} from '../../server/auth-config';
import '../programme-grid.css';
export const metadata={title:'Training Resources',description:'Guides, calendars and documents for PPPSK Academy participants.'};
export const dynamic='force-dynamic';
type Resource={id:string;name:string;category:string|null;file_url:string;added_on:string};
async function resources(token:string){try{const {url,key}=authConfig();const r=await fetch(url+'/rest/v1/ppps_training_resources?select=id,name,category,file_url,added_on&order=position.asc,added_on.desc&limit=200',{headers:{apikey:key,Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(10000)});if(!r.ok)return null;const rows=await r.json();return Array.isArray(rows)?rows as Resource[]:null;}catch{return null;}}
// Uploaded files have an absolute https URL; legacy rows only carry the old site's relative path, which is not hosted here.
const hosted=(u:string)=>/^https:\/\//i.test(u);
export default async function Page(){
 const session=await currentSession();
 const rows=session?await resources(session.token):null;
 return <main className="flex-grow"><section className="ppps-complete-page"><div className="ppps-page-hero"><div><h1>Training Resources</h1><p>Guides, calendars and documents to support your learning with the PPPSK Academy.</p></div></div>
 <div className="ppps-page-body">
  {!session?<><p>Sign in or create a free account to download these resources.</p><div className="pg-cta"><Link href="/login?next=/academy/training-resources">Log in</Link><Link className="alt" href="/register">Register</Link></div></>
   :rows===null?<p className="ppps-page-note" role="status">Resources are unavailable right now. Please try again shortly.</p>
   :rows.length?<div className="pg-grid">{rows.map(r=><article key={r.id} className="pg-card">{r.category&&<p className="pg-pillar">{r.category}</p>}<h3>{r.name}</h3><p className="pg-meta">Added {new Date(r.added_on+'T00:00:00Z').toLocaleDateString('en-KE',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})}</p>{hosted(r.file_url)?<a href={r.file_url} target="_blank" rel="noopener noreferrer">Download →</a>:<p className="pg-next">This file is being restored. Email <a href="mailto:info@pppsk.org">info@pppsk.org</a> to request a copy.</p>}</article>)}</div>
   :<p className="ppps-page-note">No resources have been published yet.</p>}
 </div></section><AcademyCta/></main>;}
