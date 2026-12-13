import type { Metadata } from 'next';
import Link from 'next/link';
import {CoreIcon} from './coreui-icon';
import {SocialIcon} from './brand-icons';
import './globals.css';
import './reference.css';
import './responsive.css';
import {SharedHeader} from './shared-header';
import {SiteWidgets} from './site-widgets';
import './shared-header.css';
import './auth.css';
import './polish.css';
import './auth-modern.css';
import './conference.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import '@fontsource/noto-sans/400.css';
import '@fontsource/noto-sans/600.css';
import '@fontsource/noto-sans/700.css';
import './admin/admin.css';
import './member-portal.css';
import './admin/admin-refresh.css';
import './member-refresh.css';
import './policy-experts/policy-experts.css';

export const metadata: Metadata = {title:{default:'PPPSK | Public Policy Professionals Society of Kenya',template:'%s | PPPSK'},description:'Public Policy Professionals Society of Kenya',robots:{index:false,follow:false}};

function FooterLinks({title,links}:{title:string,links:string[][]}){return <div><h3>{title}</h3><ul>{links.map(([label,href])=><li key={label}><Link prefetch={false} href={href}>{href.includes('facebook.com')?<SocialIcon name="facebook" size={18}/>:href.includes('instagram.com')?<SocialIcon name="instagram" size={18}/>:href.includes('tiktok.com')?<SocialIcon name="tiktok" size={18}/>:null} {label}</Link></li>)}</ul></div>}
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="en"><body>
 <a className="skip" href="#main">Skip to content</a>
 <SharedHeader/>
 <main id="main">{children}</main>
 <footer className="ref-footer"><div className="ref-footer-cta"><h2>Ready to shape what's next?</h2><p>Join us or subscribe to our newsletter to learn more.</p><Link prefetch={false} href="/plans">View Membership Plans</Link></div>
 <div className="ref-wrap ref-footer-grid"><div><h3>The Organization</h3><p>The Public Policy Professionals Society of Kenya (PPPSK) connects policy experts, researchers and students to support evidence-based policies and sustainable development.</p><div className="ref-newsletter"><h3>Get Newsletter</h3><p>Receive PPPSK news, policy insights and event updates.</p><Link prefetch={false} className="ppps-newsletter-link" href="/newsletter">Subscribe to Newsletter</Link></div></div>
 <FooterLinks title="Quick links" links={ [['Membership Plans','/plans'],['Policy Review Journal','/journal'],['Policy Experts Directory','/policy-experts'],['Conferences & Events','/events'],['Initiatives','/initiatives'],['News','/news'],['Careers','/get-involved/opportunities'],['FAQ','/contact']] }/>
 <FooterLinks title="Social links" links={ [['Facebook','https://www.facebook.com/profile.php?id=61593749492886'],['𝕏 @PPPSKenya','https://x.com/PPPSKenya'],['@ppps_kenya','https://www.instagram.com/ppps_kenya'],['@pppsk70','https://www.tiktok.com/@pppsk70']] }/>
 <div><h3>Contact Info</h3><p><CoreIcon name="phone" size={16}/> Give Us A Call<br/>PHONE: <a href="tel:+254716390404">+254 716 390 404</a><br/>MOBILE: <a href="tel:+254737971639">+254 737 971 639</a></p><p><CoreIcon name="mail" size={16}/> Reach us via email<br/><span dangerouslySetInnerHTML={{__html:'<!--email_off--><a href="mailto:info@pppsk.org">info@pppsk.org</a><!--/email_off-->'}}/></p></div></div>
 <div className="ref-wrap ref-footer-bottom"><span>Copyright © 2026 PPPSK</span><div><Link prefetch={false} href={'/terms'}>Terms &amp; Conditions</Link><Link prefetch={false} href={'/privacy'}>Privacy Policy</Link><Link prefetch={false} href="/contact">Contact Us</Link></div></div>
 </footer>
 <SiteWidgets/>
 </body></html>;}
