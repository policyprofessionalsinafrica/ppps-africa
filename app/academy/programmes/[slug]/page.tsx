import Link from 'next/link';
import {notFound} from 'next/navigation';
import catalogue from '../../../public-catalogue.json';
import content from '../programme-content.json';
import {programmeSessions} from '../../../server/public-content';
import {dateRange,feeText} from '../../training-calendar/calendar-format';
import {AcademyCta} from '../../academy-cta';
import {CorporateBooking} from './booking';
import './programme-detail.css';
export const dynamic='force-dynamic';
type Props={params:Promise<{slug:string}>};
type Details={award:string;duration:string;overview:string[];attend:string[];assess:string[]};
export async function generateMetadata({params}:Props){const {slug}=await params;return {title:catalogue.programmes.find(e=>e.slug===slug)?.title??'Academy programme'};}
const details=content.details as Record<string,Details>,modules=content.modules as Record<string,string[]>;
// "Aim: …" and "Key outcomes: …" paragraphs get a bold label like the original site.
function Para({text}:{text:string}){const m=/^(Aim|Key outcomes|Topics this series draws from[^:]*):\s*([\s\S]*)$/.exec(text);return m?<p><strong>{m[1]}:</strong> {m[2]}</p>:<p>{text}</p>;}
export default async function ProgrammePage({params}:Props){
 const {slug}=await params;const p=catalogue.programmes.find(x=>x.slug===slug);if(!p)notFound();
 const d=details[slug],mods=modules[slug]??[],sessions=await programmeSessions(p.title);
 const bookable=(sessions??[]).filter(s=>s.fee_kes!=null||s.fee_usd!=null).map(s=>({id:s.source_id,label:dateRange(s.starts_on,s.ends_on)+' · '+s.venue,kes:s.fee_kes,usd:s.fee_usd}));
 return <main className="flex-grow"><article className="ppps-complete-page pd">
  <div className="ppps-page-hero"><div><p className="pd-crumb"><Link href="/academy">PPPSK Academy</Link> › {p.category}</p><h1>{p.title}</h1>{d&&<><p>Award: {d.award}</p><p className="pd-dur">{d.duration}</p></>}</div></div>
  <div className="ppps-page-body pd-body"><div className="pd-main">
   <section><h2>Overview</h2>{d?d.overview.map(t=><Para key={t} text={t}/>):<p>Contact the Secretariat for the full programme outline, dates and fees.</p>}</section>
   {d&&d.attend.length>0&&<section><h2>Who should attend</h2><ul className="pd-chips">{d.attend.map(a=><li key={a}>{a}</li>)}</ul></section>}
   <section className="pd-enrol"><h2>Ready to enrol?</h2><p>View and enrol in an upcoming session below.</p><a className="pd-btn" href="#sessions">View sessions ↓</a></section>
   {mods.length>0&&<section><h2>Key modules</h2><ol className="pd-modules">{mods.map(m=><li key={m}>{m}</li>)}</ol></section>}
   {d&&d.assess.length>0&&<section><h2>Assessment</h2><ul className="pd-assess">{d.assess.map(a=>{const m=/^(.*?)\s+(\d+%)$/.exec(a);return <li key={a}><span>{m?m[1]:a}</span>{m&&<b>{m[2]}</b>}</li>;})}</ul></section>}
   <section id="sessions"><h2>Upcoming sessions</h2>
    {sessions===null?<p className="ppps-page-note" role="status">Sessions are unavailable right now. Please try again shortly.</p>
     :sessions.length?<div className="pd-sessions">{sessions.map(s=><div key={s.starts_on} className="pd-session"><div><strong>{dateRange(s.starts_on,s.ends_on)}</strong><span>{s.venue}</span><span>{s.mode}</span></div><div className="pd-fee"><b>{feeText(s.fee_kes,s.fee_usd)}</b></div><Link className="pd-btn" href={'/academy/enrol?offering='+s.source_id}>Enrol →</Link></div>)}</div>
     :<p>No sessions are scheduled yet. <Link href="/academy/register">Register your interest</Link> or <Link href="/academy/training-calendar">see the training calendar</Link>.</p>}</section>
  </div>
  <div className="pd-side"><div className="pd-card"><h3>Category</h3><p>{p.category}</p>{d&&<><h3>Duration</h3><p>{d.duration}</p></>}<p className="pd-small">Participation in this programme contributes to your Continuing Professional Development (CPD) record.</p></div>
   {bookable.length>0&&<CorporateBooking sessions={bookable}/>}</div>
  </div></article><AcademyCta/></main>;
}
