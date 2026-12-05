import {NewsletterForm} from './newsletter-form';
export const metadata={title:'Subscribe to Newsletter'};
export default function NewsletterPage(){return <section className="mp-page"><div className="mp-shell"><article className="mp-confirm-card" style={{maxWidth:560,margin:'20px auto'}}><header className="mp-confirm-head"><p>PPPSK</p><h1>Subscribe to Newsletter</h1></header><div className="mp-confirm-body"><p>Stay informed about policy insights, Society news, professional development and upcoming events.</p><NewsletterForm/></div></article></div></section>}
