import Link from 'next/link';
import {asset} from './home-assets';
import {CoreIcon, type IconName} from './coreui-icon';

const initiativeIcons:IconName[]=['people','research','education','advocacy'];
const initiatives=[
 ['Youth & Emerging Leaders','Mentorship, hands-on labs, competitions and scholarships to nurture young policy professionals.'],
 ['Policy Research & Analysis','Actionable research and policy briefs that support evidence-based decisions across sectors.'],
 ['Capacity Building & Training','Workshops, expert masterclasses, simulations and professional certification.'],
 ['Advocacy & Public Engagement','Public forums, awareness campaigns and policy submissions to encourage inclusive policymaking.']
];

export default function Home(){
 return <div className="reference-home">
  <section className="ref-hero" style={{backgroundImage:'url("'+asset('heroimage')+'")'}}>
   <img className="ref-hero-logo" src={asset('pppsklogo')} alt="Public Policy Professionals Society of Kenya" width={260} height={260}/>
   <div className="ref-hero-copy"><h1>Shaping Policies, Inspiring Progress.</h1><p>Join Kenya’s premier network of public policy professionals driving evidence-based solutions for sustainable development.</p></div>
  </section>
  <section className="ref-purpose">
   <div className="ref-purpose-bg" style={{backgroundImage:'url("'+asset('building')+'")'}}/>
   <div className="ref-wide ref-purpose-grid"><h2>Our <br/>Mission <br/>&amp; <br/>Vision</h2>
    <div className="ref-purpose-cards">
     <article className="ref-mission"><div><h3>Mission</h3><p>To promote professional growth, ethical standards, and best practices in public policy through research, dialogue, capacity building, and strategic partnerships, contributing to effective and inclusive policy outcomes.</p></div><img src={asset('books')} alt="Books on a desk" width={1063} height={536} loading="lazy"/></article>
     <article className="ref-vision" style={{backgroundImage:'linear-gradient(#f3f0e680,#f3f0e680),url("'+asset('compass')+'")'}}><h3>Vision</h3><p>A leading global hub for excellence, innovation, and integrity in public policy and governance.</p></article>
    </div>
   </div>
  </section>
  <section id="about" className="ref-about"><div className="ref-wrap ref-about-grid">
    <div><h2>About Us &amp;<br/> partnership</h2><img className="ref-seal" src={asset('pppsklogo')} alt="" width={224} height={224} loading="lazy"/></div>
    <div><h3>Who are we?</h3><p>The Public Policy Professionals Society of Kenya brings together policy practitioners, academics, researchers and students to strengthen Kenya’s public policy ecosystem. Through training, research, advocacy and networking, the Society empowers professionals to influence positive change nationally and regionally.</p>
     <h3>Why partner with us?</h3><p>By partnering with PPPSK during our International Public Policy Conference, your organization can support public policy in Kenya and beyond. Your support will help us to:</p>
     <ul><li>Train future public policy leaders</li><li>Support fair and open policy-making</li><li>Use research to guide smart changes</li><li>Host important events with experts from Kenya and other countries</li></ul>
    </div>
   </div></section>
  <section className="ref-partners"><h2>Our Current Partners</h2><a href="https://obreal.org/" target="_blank" rel="noopener noreferrer"><img src={asset('Obreal')} alt="Obreal" width={160} height={80} loading="lazy"/></a></section>
  <section id="initiatives" className="ref-initiatives">
    <div className="ref-init-left" style={{backgroundImage:'url("'+asset('servicesbg')+'")'}}><div><h2>Initiatives</h2><div className="ref-init-grid">{initiatives.map(([title,description],i)=><article key={title}><CoreIcon name={initiativeIcons[i]} size={28} className="initiative-icon"/><h3>{title}</h3><p>{description}</p></article>)}</div><div className="ref-cta"><Link href="/initiatives">Learn More <CoreIcon name="arrow" size={14}/></Link><Link href="/membership-plans">View Membership Plans</Link></div></div></div>
    <div className="ref-init-right" style={{backgroundImage:'linear-gradient(#16382465,#16382465),url("'+asset('greenbg')+'")'}}><div><h2>Driving Kenya’s policy agenda forward</h2><p>The Society runs targeted initiatives that develop leadership, advance evidence-based research, drive inclusive advocacy and connect Kenya’s policy community across sectors and borders.</p></div></div>
  </section>
 </div>;
}
