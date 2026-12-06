import Link from 'next/link';
import '../get-involved.css';
import {EnquiryButton} from '../enquiry-button';
export const metadata={title:'Opportunities at PPPSK',description:'Internships, volunteering and job vacancies at the Public Policy Professionals Society of Kenya.'};
const List=({items}:{items:string[]})=><ul>{items.map(i=><li key={i}>{i}</li>)}</ul>;
export default function Opportunities(){
 return <article className="gi-page"><section className="gi-hero"><div className="gi-width"><h1>Contribute. Learn. Lead.</h1><p>At PPPSK, we welcome passionate individuals who want to make a real impact in public policy — whether you are a student, early-career professional, or seasoned expert.</p></div></section>
 <div className="gi-width">
 <section className="gi-section" id="internships"><p className="gi-kicker">Internships</p><h2>Internship Opportunities</h2><p className="gi-lead">PPPSK offers structured internship programmes for students and recent graduates seeking hands-on experience in public policy research, communications, event planning, and programme implementation.</p>
  <div className="gi-grid"><div className="gi-card"><h4>Areas of placement</h4><List items={['Public policy research and analysis','Communications and content development','Event planning and programme coordination','Monitoring, evaluation, and learning']}/></div>
  <div className="gi-card"><h4>What interns gain</h4><List items={['Professional mentorship from experienced policy practitioners','Hands-on exposure to real policy research and advocacy processes','Networking with policy experts, government officials, and peers','Certificate of participation and letter of recommendation']}/></div></div>
  <div style={{marginTop:22}}><EnquiryButton kind="internship" label="Apply for an internship" title="Apply for an internship" cv/></div></section>
 <section className="gi-section" id="volunteering"><p className="gi-kicker">Volunteering</p><h2>Volunteer Opportunities</h2><p className="gi-lead">We invite committed individuals to support our events, advocacy campaigns, and youth programmes. Volunteering with PPPSK is a great way to build skills, contribute to meaningful causes, and engage with Kenya's policy community.</p><p className="gi-lead">Volunteer roles are flexible and can be tailored to your availability and expertise. Whether you can give a few hours or a few weeks, there is a role for you.</p>
  <div className="gi-grid"><div className="gi-card"><h4>Volunteer roles include</h4><List items={['Event coordination and logistics','Research and content development','Social media and digital outreach','Youth mentorship and programme support']}/></div></div>
  <div style={{marginTop:22}}><EnquiryButton kind="volunteer" label="Express interest" title="Express interest in volunteering"/></div></section>
 <section className="gi-section" id="jobs"><p className="gi-kicker">Job vacancies</p><h2>Join Our Team</h2><p className="gi-lead">We periodically recruit for positions across programme delivery, research, communications, and administration. New opportunities are posted here as they arise.</p>
  <div className="gi-empty"><h3 style={{margin:'0 0 6px'}}>Current openings</h3><p style={{margin:0}}>No open positions at this time.</p><p style={{margin:'8px 0 0'}}>Check back regularly or <Link href="/newsletter">subscribe to the PPPSK newsletter</Link> to be notified when new roles open.</p></div>
  <div><EnquiryButton kind="spontaneous" label="Send a spontaneous application" title="Send a spontaneous application" cv/></div></section>
 <section className="gi-cta"><p className="gi-kicker" style={{color:'#cfe2d2'}}>Follow our news</p><h2>Stay updated</h2><p>New opportunities — internships, volunteer calls, and job vacancies — are posted on our website and shared through our newsletter and social media.</p><Link className="gi-btn" href="/news">Read our latest news</Link></section>
 </div></article>;
}
