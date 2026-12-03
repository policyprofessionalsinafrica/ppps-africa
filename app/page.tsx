import Link from 'next/link';

const services = [
  {title:'Capacity Building & Training',description:'Develop practical policy skills through professional learning and workshops.',href:'/capacity-building-training',icon:'training'},
  {title:'Research & Knowledge Hub',description:'Explore policy analysis, research findings and resources for informed decisions.',href:'/policy-research-analysis',icon:'research'},
  {title:'Advocacy & Engagement',description:'Encourage constructive dialogue and participation in public policy.',href:'/advocacy-public-engagement',icon:'dialogue'},
  {title:'Networking & Events',description:'Meet fellow professionals through conferences, forums and roundtables.',href:'/events-2',icon:'network'}
];

function ServiceIcon({name}:{name:string}) {
  return <svg width="38" height="38" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {name==='training'?<><path d="m4 17 20-10 20 10-20 10L4 17Z"/><path d="M13 22v12c7 7 15 7 22 0V22M44 17v15"/></>:name==='research'?<><path d="M10 7h20l8 8v26H10zM30 7v9h8M16 23h16M16 29h16M16 35h10"/></>:name==='dialogue'?<><path d="M5 9h29v20H17L7 36v-7H5zM38 18h5v19h-8l-6 5v-8"/><path d="M12 16h15M12 22h10"/></>:<><circle cx="24" cy="10" r="5"/><circle cx="10" cy="33" r="5"/><circle cx="38" cy="33" r="5"/><path d="m21 15-8 13m14-13 8 13M15 33h18"/></>}
  </svg>;
}

export default function Home(){
  return <>
    <section className="home-hero">
      <div className="hero-pattern" aria-hidden="true"/>
      <div className="wrap home-hero-grid">
        <div className="hero-copy">
          <p className="eyebrow hero-kicker">Public Policy Professionals Society</p>
          <h1>Shaping better policy.<br/><span>Inspiring progress.</span></h1>
          <p className="lead">Connect with Kenya’s public policy community and help build a sustainable future through evidence, expertise and collaboration.</p>
          <div className="actions"><Link className="button" href="/membership-plans">Become a Member <span aria-hidden="true">→</span></Link><Link className="button secondary" href="/events-2">Explore Our Events</Link></div>
        </div>
        <div className="purpose-panel">
          <article><span className="purpose-index">01</span><div><h2>Our Mission</h2><p>Strengthen the policy profession through ethical practice, research, learning, dialogue and partnerships that support inclusive outcomes.</p></div></article>
          <article><span className="purpose-index">02</span><div><h2>Our Vision</h2><p>Be a leading centre for excellence, integrity and innovation in public policy and governance.</p></div></article>
        </div>
      </div>
    </section>
    <section className="wrap section services-section" id="what-we-do">
      <div className="section-intro"><div><p className="eyebrow">What we do</p><h2>Empowering Kenya’s<br className="desktop-break"/> policy professionals</h2></div><p>We bring together practitioners, academics, researchers and students to advance the public policy ecosystem through shared knowledge, professional development and engagement.</p></div>
      <div className="service-grid">{services.map(s=><article className="service-card" key={s.title}><div className="service-icon"><ServiceIcon name={s.icon}/></div><h3>{s.title}</h3><p>{s.description}</p><Link className="more" href={s.href}>Learn more <span aria-hidden="true">→</span></Link></article>)}</div>
      <div className="center-action"><Link className="button dark" href="/initiatives">View More Services <span aria-hidden="true">→</span></Link></div>
    </section>
    <section className="events-section" id="events"><div className="wrap section">
      <div className="section-heading"><div><p className="eyebrow">Conferences & events</p><h2>Events & conferences</h2></div><Link className="more" href="/events-2">View all events →</Link></div>
      <p className="muted">Explore professional gatherings. New dates will be added when confirmed.</p>
      <article className="event-card"><div className="event-date"><span>OCT</span><strong>26</strong><span>2026</span></div><div className="event-details"><span className="event-status">Past event · 26–30 October 2026</span><h3>International Conference on Public Policy & Innovation</h3><p>Kenyatta International Convention Centre, Nairobi</p><p className="event-organizer">Organized by the Public Policy Professionals Society of Kenya</p></div><Link className="button dark" href="/events-2">Explore Events →</Link></article>
    </div></section>
    <section className="membership-section"><div className="wrap membership-inner"><div><p className="eyebrow">Membership</p><h2>Join a community of policy leaders</h2><p>Build your professional network, exchange ideas and contribute to the future of public policy.</p></div><Link className="button" href="/membership-plans">Join Now →</Link></div></section>
  </>;
}
