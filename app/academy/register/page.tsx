import Link from 'next/link';
import catalogue from '../../public-catalogue.json';
import {upcomingSessions} from '../../server/public-content';
import {dateRange,feeText} from '../training-calendar/calendar-format';
import {EnquiryForm} from '../enquiry-form';
import {AcademyCta} from '../academy-cta';
import '../academy-forms.css';
export const metadata={title:'Apply to PPPSK Academy',description:'Enrol in a scheduled programme or send an application enquiry.'};
export const dynamic='force-dynamic';
export default async function Page(){
 const sessions=await upcomingSessions();
 return <main className="flex-grow"><section className="ppps-complete-page"><div className="ppps-page-hero"><div><h1>Apply to PPPSK Academy</h1><p>Applications are accepted throughout the year. Choose a scheduled session to enrol and receive your invoice, or send us an enquiry.</p></div></div>
  <div className="ppps-page-body"><h2>Enrol in a scheduled session</h2><p>You will sign in (or <Link href="/register">create an account</Link>) to confirm your seat. Your invoice is issued immediately; your seat is confirmed once payment is received.</p>
   {sessions===null?<p className="ppps-page-note" role="status">Sessions are unavailable right now. Please try again shortly.</p>
   :sessions.length?<div className="af-sessions">{sessions.map(s=><div className="af-session" key={s.source_id}><div><strong>{s.programme_title}</strong><span>{dateRange(s.starts_on,s.ends_on)} · {s.venue} · {s.mode}</span></div><b>{feeText(s.fee_kes,s.fee_usd)}</b><Link className="af-btn" href={'/academy/enrol?offering='+s.source_id}>Enrol →</Link></div>)}</div>
   :<p>No sessions are scheduled yet — send an application enquiry below and we will notify you.</p>}
   <h2 style={{marginTop:40}}>Application enquiry</h2><p>Not ready to book, or need help choosing? Tell us what you are looking for.</p>
   <EnquiryForm kind="application" programmes={catalogue.programmes.map(p=>p.title)}/></div></section><AcademyCta/></main>;
}
