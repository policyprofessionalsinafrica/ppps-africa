import Link from 'next/link';
import {conference, themes} from '../../conference-data';
import {ConferenceForm} from '../../conference-register/conference-form';
import {conferenceDateLabel, conferenceSubmissionWindow, conferenceSubmissionsOpen} from '../../server/conference-submission-window';
import './submission-call.css';

function Icon({name}:{name:string}) {
 return <i aria-hidden="true" className={'bi bi-'+name}/>;
}

export default async function SubmissionCall({kind}:{kind:'paper'|'innovation'}) {
 const paper=kind==='paper';
 const config=await conferenceSubmissionWindow();
 const now=Date.now();
 const open=conferenceSubmissionsOpen(config,now);
 const upcoming=config?.accept && config.opens_at && conferenceSubmissionsOpen({...config,opens_at:''},now) && !open;
 const status=!config?'Status unavailable':open?'Submissions open':upcoming?'Opening soon':'Submissions closed';
 const title=paper?'Submit a Paper':'Submit an Innovation';
 const fee=Number(config?.fee_kes);
 const schedule=[
  ['calendar3','Submissions open',conferenceDateLabel(config?.opens_at||'')],
  ['clock','Submission deadline',conferenceDateLabel(config?.deadline||'')],
  ['receipt','Submission fee',fee>0?'KES '+fee.toLocaleString('en-KE'):'No fee']
 ];
 return <article className="ic-call" data-conference-page={paper?'call-for-papers':'call-for-innovations'}>
  <header className="ic-cover">
   <svg aria-hidden="true" viewBox="0 0 900 400" preserveAspectRatio="none" fill="none">
    {Array.from({length:36},(_,i)=><path key={i} stroke="currentColor" d={`M0 ${480-i*3} C300 ${400-i*11} 500 ${600+i*4} 950 ${-180+i*13}`}/>)}
   </svg>
   <div className="ic-wrap">
    <div>
     <Link href="/conference" className="ic-back"><Icon name="arrow-left"/> ICPPI 2027 · Conference overview</Link>
     <h1>Call for <em>{paper?'Papers':'Innovations'}</em></h1>
     <p>{paper?'Present your research, policy brief or case study to policymakers and practitioners from across Africa.':'Have an innovative solution that addresses a public sector challenge in Africa? Showcase your prototype, policy tool, product or service and demonstrate how it can drive practical solutions and transform public service delivery across the continent.'}</p>
     <div className="ic-meta"><span><Icon name="calendar-event"/> {conference.dates}</span><span><Icon name="geo-alt"/> Nairobi, Kenya</span></div>
    </div>
    <section className="ic-dates" aria-label="Submission schedule">
     <strong className={open?'ic-open':''}><Icon name={open?'check-circle-fill':'info-circle'}/> {status}</strong>
     {config?<dl>{schedule.map(([icon,label,value])=><div key={label}><dt><Icon name={icon}/>{label}</dt><dd>{value}</dd></div>)}</dl>:<p>We couldn’t retrieve the dates. Please contact the secretariat.</p>}
     {open?<a href={'#submit-'+kind}>{title}<Icon name="arrow-down"/></a>:<a href={'mailto:'+conference.email}>Contact the secretariat <Icon name="envelope"/></a>}
    </section>
   </div>
  </header>
  <div className="ic-wrap ic-content">
   <section id={'submit-'+kind} className="ic-sheet conf-register-form">
    <h2>{open?title:status}</h2>
    {open?<>
     <p>After submission you’ll receive a reference number{fee>0?' and an invoice with payment instructions':''}.</p>
     <ConferenceForm role={{id:paper?'author':'innovator',title}} tracks={[...themes]}/>
    </>:<p>{upcoming?'Return on the opening date to submit your work.':config?'This call is currently closed. Contact the secretariat for further information.':'Please try again later or contact the secretariat.'}</p>}
   </section>
   <aside>
    <h2>Before you submit</h2>
    <ul>{(paper?['Choose a track that fits your original research, policy brief or case study.','Prepare an abstract of 50 to 6,000 characters.','Include the names and affiliations of any co-authors.']:['Describe the problem and who it affects.','Explain what makes your solution different and how you will sustain it.','Include evidence of impact or the outcomes you expect.']).map(item=><li key={item}><Icon name="check2"/>{item}</li>)}
     <li><Icon name="paperclip"/>Use PDF or Word for attachments, up to 10 MB.</li>
    </ul>
    <details><summary>Conference tracks ({themes.length})</summary><ol>{themes.map(t=><li key={t}>{t}</li>)}</ol></details>
    {paper?<><p>Selected papers may be considered for publication in the PPPSK Journal of Public Policy and Governance.</p><Link href="/conference-register?role=reviewer">Apply as a reviewer <Icon name="arrow-up-right"/></Link></>:<Link href="/innovation">Explore Innovation Lab challenges <Icon name="arrow-up-right"/></Link>}
    <address>Conference secretariat<a href={'mailto:'+conference.email}>{conference.email}</a><a href="tel:+254716390404">+254 716 390 404</a></address>
   </aside>
  </div>
 </article>;
}
