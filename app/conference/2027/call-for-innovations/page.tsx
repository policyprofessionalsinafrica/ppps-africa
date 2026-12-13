import Link from 'next/link';
import {ConferenceForm} from '../../../conference-register/conference-form';
import {themes} from '../../../conference-data';
import {conferenceDateLabel,conferenceSubmissionWindow,conferenceSubmissionsOpen} from '../../../server/conference-submission-window';
import {CoreIcon} from '../../../coreui-icon';

export const dynamic='force-dynamic';
export const metadata={title:'Call for Innovations · ICPPI 2027 | PPPSK',description:'Submit a policy innovation for the International Conference on Public Policy & Innovation 2027.'};

export default async function CallForInnovations(){
 const config=await conferenceSubmissionWindow(),now=Date.now(),open=conferenceSubmissionsOpen(config,now);
 const opensAt=config?.opens_at||'',deadline=config?.deadline||'';
 const openingIsFuture=Boolean(opensAt&&Date.parse(/Z$|[+-]\d{2}:?\d{2}$/i.test(opensAt)?opensAt:opensAt+'+03:00')>now);
 const fee=Number(config?.fee_kes||0);
 return <article className="conf-page" data-conference-page="call-for-innovations">
  <section className="conf-hero"><div className="conf-width">
   <nav className="events-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link> / <Link href="/conference">Conference</Link> / Call for Innovations</nav>
   <p className="conf-eyebrow">ICPPI 2027 · INNOVATION LAB</p><h1>Call for Innovations</h1>
   <p className="conf-theme">Bring forward a practical, research-informed solution to a public policy or governance challenge.</p>
   <div className="conf-actions"><a className="conf-button light" href="#submit-innovation">{open?'Submit your innovation':'View submission dates'}<CoreIcon name="arrow"/></a><Link className="conf-button outline" href="/conference">Conference overview</Link></div>
  </div></section>
  <div className="conf-width conf-columns"><div className="conf-main">
   <section className="conf-panel"><p className="conf-eyebrow">KEY DATES</p><h2>Plan your submission</h2>
    <div className="conf-track-grid">
     <div><span>01</span><h3>Submissions Open</h3><p><strong>{config?conferenceDateLabel(opensAt):'TBA'}</strong></p></div>
     <div><span>02</span><h3>Paper Submission Deadline</h3><p><strong>{config?conferenceDateLabel(deadline):'TBA'}</strong></p></div>
    </div>
    {config&&fee>0&&<p className="conf-small">Submission fee: KES {fee.toLocaleString('en-KE')}. An invoice and payment instructions will be issued after submission.</p>}
   </section>
   <section className="conf-panel"><p className="conf-eyebrow">WHO SHOULD APPLY</p><h2>Innovations for better public policy</h2>
    <p>We invite individuals, teams and institutions to present practical innovations that respond to real governance and public service challenges. Submissions may include tested solutions, promising prototypes, policy tools, delivery models and approaches ready to be piloted or scaled.</p>
    <h3>What to include</h3><ul><li>The policy problem and people or institutions affected.</li><li>Your proposed solution and what makes it different.</li><li>Evidence, expected outcomes and intended beneficiaries.</li><li>How the innovation can be implemented and sustained.</li></ul>
    <h3>Conference tracks</h3><div className="conf-track-grid">{themes.map((theme,index)=><div key={theme}><span>{String(index+1).padStart(2,'0')}</span><h3>{theme}</h3></div>)}</div>
   </section>
   <section className="conf-panel" id="submit-innovation"><p className="conf-eyebrow">INNOVATOR APPLICATION</p><h2>{open?'Submit an innovation':'Submission window'}</h2>
    {!config?<div className="conf-notice" role="status"><p>We could not load the live submission dates. Please contact the Conference Secretariat at <a href="mailto:info@pppsk.org">info@pppsk.org</a>.</p></div>:open?<><p>Complete the form below. A reference number will be created and sent to you after submission.</p><ConferenceForm role={{id:'innovator',title:'Submit an Innovation'}} tracks={themes as unknown as string[]}/></>:<div className="conf-notice" role="status"><p>{openingIsFuture?'Submissions are scheduled to open on '+conferenceDateLabel(opensAt)+'.':'Submissions are currently closed.'}{deadline&&<>{' '}The deadline was {conferenceDateLabel(deadline)}.</>}</p><p>For assistance, contact <a href="mailto:info@pppsk.org">info@pppsk.org</a>.</p></div>}
   </section>
  </div><aside className="conf-aside"><section className="conf-role"><p className="conf-eyebrow">SUBMISSION STATUS</p><h3>{open?'Now accepting innovations':openingIsFuture?'Opening soon':'Currently closed'}</h3><p>Opening date: <strong>{config?conferenceDateLabel(opensAt):'TBA'}</strong></p><p>Deadline: <strong>{config?conferenceDateLabel(deadline):'TBA'}</strong></p>{open?<a className="conf-button" href="#submit-innovation">Start submission<CoreIcon name="arrow" size={15}/></a>:<a className="conf-button" href="mailto:info@pppsk.org">Contact Secretariat<CoreIcon name="arrow" size={15}/></a>}</section>
   <section className="conf-role conf-contact"><CoreIcon name="mail" size={25}/><h3>Need help?</h3><p>The Conference Secretariat can advise on submission requirements.</p><a href="mailto:info@pppsk.org">info@pppsk.org</a><a href="tel:+254716390404">+254 716 390 404</a></section></aside></div>
 </article>;
}
