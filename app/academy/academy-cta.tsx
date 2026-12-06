import Link from 'next/link';
import './academy-cta.css';
/** Closing band shown on every PPPSK Academy page (same wording and links as pppsk.org). */
export function AcademyCta(){
 return <section className="ac-cta" aria-label="Get started with PPPSK Academy"><div><p className="ac-lead">Whether you are taking your first steps in public policy, preparing for promotion, or leading institutional transformation, PPPSK Academy provides practical, relevant, and impactful learning designed to help you succeed.</p><p className="ac-sub">Applications are accepted throughout the year.</p>
  <div className="ac-btns"><Link className="ac-primary" href="/academy/training-calendar">Explore Programmes</Link><Link href="/academy/register">Apply Now</Link><Link className="ac-alt" href="/academy/corporate-training#proposal">Request Corporate Training</Link></div></div></section>;
}
