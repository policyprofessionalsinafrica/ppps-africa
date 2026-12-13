import Link from 'next/link';
import {ConferenceForm} from '../../../conference-register/conference-form';
import {themes} from '../../../conference-data';
import {conferenceDateLabel,conferenceSubmissionWindow,conferenceSubmissionsOpen} from '../../../server/conference-submission-window';
import {CoreIcon} from '../../../coreui-icon';

export const dynamic='force-dynamic';
export const metadata={title:'Call for Papers · ICPPI 2027 | PPPSK',description:'Submit original policy research, policy briefs, and case studies for ICPPI 2027.'};

export default async function CallForPapers(){
 const config=await conferenceSubmissionWindow(),now=Date.now(),open=conferenceSubmissionsOpen(config,now);
 const opensAt=config?.opens_at||'',deadline=config?.deadline||'';
 const openingIsFuture=Boolean(opensAt&&Date.parse(/Z$|[+-]\d{2}:?\d{2}$/i.test(opensAt)?opensAt:opensAt+'+03:00')>now);
 const fee=Number(config?.fee_kes||0);
 return <article className="conf-page" data-conference-page="call-for-papers">
  <section className="conf-hero"><div className="conf-width">
   <nav className="events-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link> / <Link href="/conference">Conference</Link> / Call for Papers</nav>
   <p className="conf-eyebrow">ICPPI 2027 · AUTHORS</p><h1>Call for Papers</h1>
   <p className="conf-theme">Share original research, policy briefs and case studies advancing public policy and governance in Africa.</p>
   <div className="conf-actions"><a className="conf-button light" href="#submit-paper">{open?'Submit a paper':'Check submission dates'}<CoreIcon name="arrow"/></a><Link className="conf-button outline" href="/conference">Conference overview</Link></div>
  </div></section>
  <div className="conf-width conf-columns"><div className="conf-main">
   <section className="conf-panel"><p className="conf-eyebrow">KEY DATES</p><h2>Submission schedule</h2>
    <div className="conf-track-grid"><div><span>01</span><h3>Submissions Open</h3><p><strong>{config?conferenceDateLabel(opensAt):'TBA'}</strong></p></div><div><span>02</span><h3>Paper Submission Deadline</h3><p><strong>{config?conferenceDateLabel(deadline):'TBA'}</strong></p></div></div>
    {config&&fee>0&&<p className="conf-small">Submission fee: KES {fee.toLocaleString('en-KE')}. An invoice with payment instructions will be created after you submit.</p>}
   </section>
   <section className="conf-panel"><p className="conf-eyebrow">AUTHOR GUIDANCE</p><h2>Contribute evidence and experience</h2>
    <p>ICPPI 2027 invites original research papers, policy briefs and case studies addressing critical themes in public policy, governance and institutional development across Africa. Accepted submissions will be presented in Nairobi before policymakers, practitioners, academics and development partners.</p>
    <p>Selected papers may be considered for publication in the PPPSK Journal of Public Policy and Governance.</p>
    <h3>Conference thematic areas</h3><div className="conf-track-grid">{themes.map((theme,index)=><div key={theme}><span>{String(index+1).padStart(2,'0')}</span><h3>{theme}</h3></div>)}</div>
   </section>
   <section className="conf-panel" id="submit-paper"><p className="conf-eyebrow">AUTHOR SUBMISSION <span className={'conf-state-pill '+(open?'is-open':config?'is-closed':'is-unavailable')}>{open?'Submissions Open':config?'Submissions Closed':'Status unavailable'}</span></p><h2>{open?'Submit a Paper':config?'Submissions Closed':'Submission dates unavailable'}</h2>
    {!config?<div className="conf-notice" role="status"><p>We could not load the live submission dates. Please contact <a href="mailto:info@pppsk.org">info@pppsk.org</a>.</p></div>:open?<><p>Complete the form below. Your paper receives a reference number after successful submission.</p><ConferenceForm role={{id:'author',title:'Submit a Paper'}} tracks={themes as unknown as string[]}/></>:<div className="conf-notice" role="status"><p>{openingIsFuture?'Paper submissions open on '+conferenceDateLabel(opensAt)+'.':'The paper submission window is closed.'}{deadline&&<>{' '}The deadline was {conferenceDateLabel(deadline)}.</>}</p><p>For reviewer applications, visit <Link href="/conference-register?role=reviewer">Become a Reviewer</Link>. For questions, email <a href="mailto:info@pppsk.org">info@pppsk.org</a>.</p></div>}
   </section>
  </div><aside className="conf-aside"><section className="conf-role"><p className="conf-eyebrow">SUBMISSION STATUS</p><h3>{open?'Submissions Open':openingIsFuture?'Opening soon':config?'Submissions Closed':'Status unavailable'}</h3><p>Opens: <strong>{config?conferenceDateLabel(opensAt):'TBA'}</strong></p><p>Deadline: <strong>{config?conferenceDateLabel(deadline):'TBA'}</strong></p>{open?<a className="conf-button" href="#submit-paper">Start paper submission<CoreIcon name="arrow" size={15}/></a>:<a className="conf-button" href="mailto:info@pppsk.org">Contact Secretariat<CoreIcon name="arrow" size={15}/></a>}</section>
   <section className="conf-role"><p className="conf-eyebrow">PEER REVIEW</p><h3>Join the review panel</h3><p>Contribute your expertise to the assessment of research and policy submissions.</p><Link className="conf-button" href="/conference-register?role=reviewer">Apply as a reviewer<CoreIcon name="arrow" size={15}/></Link></section>
   <section className="conf-role conf-contact"><CoreIcon name="mail" size={25}/><h3>Conference Secretariat</h3><a href="mailto:info@pppsk.org">info@pppsk.org</a><a href="tel:+254716390404">+254 716 390 404</a></section></aside></div>
 </article>;
}
