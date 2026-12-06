import Link from 'next/link';
import {journalIssues} from '../../server/public-content';
import {newsDate,newsExcerpt} from '../../server/news';
export const metadata={title:'Current & Past Issues',description:'Issues of the Public Policy Professionals Journal (PPPJ).'};
export const dynamic='force-dynamic';
export default async function Issues(){
 const rows=await journalIssues();
 return <main className="flex-grow"><section className="ppps-complete-page"><div className="ppps-page-hero"><div><h1>Current &amp; Past Issues</h1><p>Public Policy Professionals Journal (PPPJ) · Peer-reviewed · Open access · Annual publication.</p></div></div>
 <div className="ppps-page-body">
 {rows===null?<p className="ppps-page-note" role="status">Issues are unavailable right now. Please try again shortly.</p>
 :rows.length>0?<div className="ppps-page-cards">{rows.map(r=><article key={r.id}><p>{newsDate(r.published_at)}</p><h2>{r.title}</h2><p>{newsExcerpt(r.body,180)}</p><Link className="ppps-page-button" href={'/journal/issues/'+r.id}>View issue</Link></article>)}</div>
 :<p className="ppps-page-note" role="status">No issues have been published yet.</p>}
 <div className="ppps-page-cards"><article><h2>About the journal</h2><p>Learn about its scope, publication frequency, mission and review process.</p><Link className="ppps-page-button" href="/journal/about">Journal information</Link></article><article><h2>Author and reviewer ethics</h2><p>Read the ethical guidelines for research, peer review and publication.</p><Link className="ppps-page-button" href="/journal/ethical-guidelines">Ethical guidelines</Link></article><article><h2>Editorial enquiries</h2><p>Ask the journal team for current issue availability and submission information.</p><a className="ppps-page-button" href="mailto:info@pppsk.org">Contact the journal</a></article></div>
 </div></section></main>;
}
