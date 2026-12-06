import Link from 'next/link';
import './get-involved.css';
export const metadata={title:'Get Involved',description:"Give, volunteer, intern, or work with PPPSK — meaningful ways to be part of Kenya's policy movement."};
const ways=[
 {title:'Donate & Partner',text:"Support PPPSK's programmes and initiatives through individual donations or institutional sponsorship — from community supporters to strategic partners.",cta:'View partnership tiers',href:'/get-involved/donate'},
 {title:'Volunteer & Internships',text:"Contribute your skills, time, and energy to PPPSK's events, advocacy campaigns, research programmes, and youth initiatives.",cta:'Explore opportunities',href:'/get-involved/opportunities'},
 {title:'Job Vacancies',text:'Open positions at PPPSK are posted here as they arise. Subscribe to our newsletter to be notified when new roles open.',cta:'View current openings',href:'/get-involved/opportunities#jobs'}
];
export default function GetInvolved(){
 return <article className="gi-page"><section className="gi-hero"><div className="gi-width"><h1>Get Involved.</h1><p>Whether you want to give, volunteer, intern, or work with us — there are meaningful ways to be part of Kenya's policy movement.</p></div></section>
 <div className="gi-width"><section className="gi-section"><p className="gi-kicker">Ways to get involved</p><div className="gi-grid">{ways.map(w=><div className="gi-card" key={w.title}><h3>{w.title}</h3><p>{w.text}</p><Link className="gi-btn" href={w.href}>{w.cta}</Link></div>)}</div></section>
 <section className="gi-cta"><h2>Become a member</h2><p>Join Kenya's premier network of public policy professionals.</p><Link className="gi-btn" href="/plans">View membership plans</Link></section></div></article>;
}
