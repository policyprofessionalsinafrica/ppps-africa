import type { Metadata } from 'next';
import Link from 'next/link';
import {asset} from './home-assets';
import {CoreIcon} from './coreui-icon';
import {CountryFlag,SocialIcon} from './brand-icons';
import './globals.css';
import './reference.css';
import './responsive.css';
import {DesktopMenus} from './desktop-menus';
import {AccountLinks} from './account-links';
import './auth.css';

export const metadata: Metadata = {title:{default:'PPPSK | Public Policy Professionals Society of Kenya',template:'%s | PPPSK'},description:'Public Policy Professionals Society of Kenya',robots:{index:false,follow:false}};

const menus=[
 ['About PPPSK',[['Who We Are','/#about'],['Governance & Secretariat','/governance'],['Founding Story & Milestones','/founding-story'],['Partnerships for Impact','/partnerships-for-impact'],['Strategic Plan 2025–2028','/strategic-plan'],['Photo Gallery','/gallery']]],
 ['Membership',[['Membership Plans','/plans'],['Become a Member','/register']]],
 ['Initiatives',[['Overview','/initiatives'],['Youth & Emerging Leaders','/initiatives#youth-emerging-leaders'],['Capacity Building & Training','/initiatives#capacity-building-training'],['Policy Research & Analysis','/initiatives#policy-research-analysis'],['Advocacy & Public Engagement','/initiatives#advocacy-public-engagement'],['Communities of Practice','/initiatives#communities-of-practice'],['Innovation Lab','/initiatives#public-policy-innovation-lab']]],
 ['PPPSK Academy',[['PPPSK Academy','/academy'],['About the Academy','/academy/about'],['Training Calendar','/academy/training-calendar'],['CPD Courses','/academy/cpd-courses'],['Certification Programmes','/academy/certification-programmes'],['E-Learning','/academy/e-learning'],['Corporate Training','/academy/corporate-training'],['Trainers & Faculty','/academy/trainers-faculty'],['Training Resources','/academy/training-resources'],['Register','/academy/register']]],
 ['APPCC',[['About APPCC 2030','/appcc'],['2030 Roadmap','/appcc/roadmap'],['Sponsorship','/appcc/sponsorship'],['Partners','/appcc/partners'],['Media Centre','/appcc/media-centre'],['Conference Overview','/conference'],['Programme','/conference/2027/programme'],['Speakers','/conference/2027/speakers'],['Exhibition','/conference/2027/exhibition'],['Registration','/conference/2027/register'],['Call for Papers','/conference/2027/call-for-papers'],['Call for Innovations','/conference/2027/call-for-innovations']]],
 ['News & Events',[['Latest News','/news'],['Upcoming Events','/events'],['Past Events','/events?when=past'],['Policy Review Journal','/journal'],['About the Journal','/journal/about'],['Editorial Board','/journal/editorial-board'],['Ethical Guidelines','/journal/ethical-guidelines'],['All Issues','/journal/issues'],['FAQ','/journal/faq']]],
 ['Get Involved',[['Overview','/get-involved'],['Donate & Partner','/get-involved/donate'],['Volunteer & Internships','/get-involved/opportunities'],['Job Vacancies','/get-involved/opportunities#jobs'],['Contact Us','/contact']]]
] as const;
function Menus(){return <><Link href="/">Home</Link>{menus.map(([title,items])=><details key={title}><summary>{title}<CoreIcon name="chevron" size={13}/></summary><div className="ref-menu-list">{items.map(([label,href])=><Link key={label} href={href}>{label}</Link>)}</div></details>)}</>}
function Ticker(){return <div className="ref-ticker" aria-label="Announcements"><div className="ref-ticker-inner">{[0,1].map(i=><span key={i} aria-hidden={i===1?true:undefined}><CoreIcon name="star" size={14}/>　<Link tabIndex={i===1?-1:undefined} href={'/conference/2027/register'}>ICPPI 2027</Link>　·　International Conference on Public Policy &amp; Innovation　·　17–21 May 2027 · <CountryFlag country="kenya" size={20} decorative/> KICC, Nairobi　·　<Link tabIndex={i===1?-1:undefined} href={'/conference/2027/register'}>Register <CoreIcon name="arrow" size={14}/></Link>　◆　<Link tabIndex={i===1?-1:undefined} href={'/academy/e-learning'}>eLearning</Link>　·　Introduction to Public Policy Analysis and Governance　·　Enroll Anytime　◆　<Link tabIndex={i===1?-1:undefined} href={'/academy/cpd-courses'}>CPD Courses</Link>　·　Open for Booking　◆　<Link tabIndex={i===1?-1:undefined} href={'/academy/certification-programmes'}>Certification Programmes</Link>　·　Now Enrolling　</span>)}</div></div>}
function FooterLinks({title,links}:{title:string,links:string[][]}){return <div><h3>{title}</h3><ul>{links.map(([label,href])=><li key={label}><Link href={href}>{href.includes('facebook.com')?<SocialIcon name="facebook" size={18}/>:href.includes('instagram.com')?<SocialIcon name="instagram" size={18}/>:href.includes('tiktok.com')?<SocialIcon name="tiktok" size={18}/>:null} {label}</Link></li>)}</ul></div>}
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="en"><body>
 <a className="skip" href="#main">Skip to content</a>
 <header className="ref-header"><div className="ref-nav"><Link href="/" aria-label="PPPSK home"><img className="ref-nav-logo" src={asset('pppsklogo')} alt="PPPSK Logo" width={70} height={70}/></Link><DesktopMenus menus={menus}/><AccountLinks/><details className="ref-mobile"><summary aria-label="Toggle mobile menu"><CoreIcon name="menu" size={26}/></summary><nav className="ref-mobile-panel" aria-label="Mobile navigation"><Menus/></nav></details></div><Ticker/></header>
 <main id="main">{children}</main>
 <footer className="ref-footer"><div className="ref-footer-cta"><h2>Ready to shape what's next?</h2><p>Join us or subscribe to our newsletter to learn more.</p><Link href="/plans">View Membership Plans</Link></div>
 <div className="ref-wrap ref-footer-grid"><div><h3>The Organization</h3><p>The Public Policy Professionals Society of Kenya (PPPSK) connects policy experts, researchers and students to support evidence-based policies and sustainable development.</p><div className="ref-newsletter"><h3>Get Newsletter</h3><p>Newsletter registration is not active on this preview.</p><input type="email" placeholder="Email address" aria-label="Email address" disabled/><button disabled>Subscribe to Newsletter</button></div></div>
 <FooterLinks title="Quick links" links={ [['Membership Plans','/plans'],['Conferences & Events','/events'],['Initiatives','/initiatives'],['News','/news'],['Careers','/get-involved/opportunities'],['FAQ','/contact']] }/>
 <FooterLinks title="Social links" links={ [['Facebook','https://www.facebook.com/profile.php?id=61593749492886'],['𝕏 @PPPSKenya','https://x.com/PPPSKenya'],['@ppps_kenya','https://www.instagram.com/ppps_kenya'],['@pppsk70','https://www.tiktok.com/@pppsk70']] }/>
 <div><h3>Contact Info</h3><p><CoreIcon name="phone" size={16}/> Give Us A Call<br/>PHONE: <a href="tel:+254716390404">+254 716 390 404</a><br/>MOBILE: <a href="tel:+254737971639">+254 737 971 639</a></p><p><CoreIcon name="mail" size={16}/> Reach us via email<br/><a href="mailto:info@pppsk.org">info@pppsk.org</a></p></div></div>
 <div className="ref-wrap ref-footer-bottom"><span>Copyright © 2026 PPPSK · Migration preview · <a href="https://coreui.io/icons/license/">Icons: CoreUI</a></span><div><Link href={'/terms'}>Terms &amp; Conditions</Link><Link href={'/privacy'}>Privacy Policy</Link><Link href="/contact">Contact Us</Link></div></div>
 </footer>
 </body></html>;}
