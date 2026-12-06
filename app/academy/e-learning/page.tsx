import {AcademyCta} from '../academy-cta';
import Link from 'next/link';
import catalogue from '../../public-catalogue.json';
import '../programme-grid.css';
export const metadata={title:'e-Learning',description:'Self-paced online policy courses from PPPSK Academy.'};
const upcoming=['Public Policy Practice','Public Policy Analysis','Policy Leadership','Public Participation & Stakeholder Engagement','Monitoring, Evaluation, Accountability & Learning (MEAL)','Strategic Policy Planning & Performance Management','Policy Writing & Legislative Drafting','Digital Governance & Public Sector Innovation'];
const money=(n:number)=>n.toLocaleString('en-US');
export default function Page(){const c=catalogue.course;
 return <main className="flex-grow"><section className="ppps-complete-page"><div className="ppps-page-hero"><div><h1>PPPSK e-Learning</h1><p>Learn anywhere. Advance your policy career.</p></div></div>
 <div className="ppps-page-body">
  <section className="pg-section"><h2>Available courses</h2><div className="pg-grid"><article className="pg-card"><p className="pg-pillar">Self-paced online course</p><h3>{c.title}</h3><p className="pg-meta">{c.hours} hours · {c.sections.length} modules</p><p className="pg-next">Ksh {money(c.feeKES)} / US${money(c.feeUSD)}</p><Link href={'/academy/e-learning/'+c.slug}>View course →</Link></article></div></section>
  <section className="pg-section"><h2>Upcoming online programmes</h2><div className="pg-grid">{upcoming.map((t,i)=><article key={t} className="pg-card"><p className="pg-pillar">{String(i+1).padStart(2,'0')}</p><h3>{t}</h3></article>)}</div></section>
  <section className="pg-section"><h2>Be the first to know</h2><p>Our eLearning platform is gradually launching — new programmes are being added regularly. Register your interest to receive early access, launch announcements, exclusive discounts, scholarship opportunities and free webinars.</p><div className="pg-cta"><Link href="/newsletter">Register your interest →</Link></div></section>
 </div></section><AcademyCta/></main>;
}
