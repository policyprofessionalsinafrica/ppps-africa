import Link from 'next/link';
import {listPublicExperts,getExpertCategories,type ExpertSearch} from '../server/policy-experts';
export const dynamic='force-dynamic';
export const metadata={title:'Policy Experts Directory',description:'Find qualified PPPSK public policy professionals across diverse policy disciplines.',robots:{index:true,follow:true}};
type Params={q?:string;expertise?:string;category?:string;sector?:string;country?:string;institution?:string;page?:string};
const tiers=['Professional Member','Senior Professional','Senior Professional Member','Fellow','Fellow Member','Honorary Member'];
function qs(p:Params,page:number){const x=new URLSearchParams();for(const k of ['q','expertise','category','sector','country','institution'] as const){if(p[k])x.set(k,p[k]!);}if(page>1)x.set('page',String(page));const s=x.toString();return '/policy-experts'+(s?'?'+s:'');}
function initials(name:string){return name.split(/\s+/).slice(0,2).map(x=>x[0]??'').join('').toUpperCase();}
export default async function PolicyExpertsPage({searchParams}:{searchParams:Promise<Params>}){
 const p=await searchParams;const page=Math.max(1,Number.parseInt(p.page??'1',10)||1);const offset=(page-1)*24;
 const query:ExpertSearch={search:(p.q??'').slice(0,120),expertise:p.expertise,category:p.category,sector:p.sector,country:p.country,institution:p.institution,limit:24,offset};
 const [rows,categories]=await Promise.all([listPublicExperts(query),getExpertCategories()]);const total=rows?.[0]?.total_count??0;const experts=rows??[];
 const searching=Boolean(p.q||p.expertise||p.category||p.sector||p.country||p.institution||page>1);
 const icons=['journal-text','bank','graph-up-arrow','clipboard-data','book','cpu','buildings','globe2','people','tree','heart-pulse','shield-check','diagram-3','bar-chart-line'];
 return <main className="px-directory">
  <section className="px-hero">
   <svg className="px-network" aria-hidden="true" viewBox="0 0 500 400" fill="none">
    {Array.from({length:26},(_,i)=><ellipse key={i} cx="250" cy="200" rx="225" ry="102" stroke="currentColor" opacity=".32" transform={'rotate('+(i*7)+' 250 200)'}/>)}
    {[[83,114],[257,302],[434,259],[352,77],[116,342],[149,202],[315,124]].map(([x,y])=><g key={x}><circle cx={x} cy={y} r="14" fill="currentColor" opacity=".16"/><circle cx={x} cy={y} r="5" fill="currentColor"/></g>)}
   </svg>
   <div className="px-container px-hero-content">
    <p className="px-eyebrow">PPPSK &nbsp; / &nbsp; Membership</p>
    <h1>Policy Experts <em>Directory</em></h1>
    <p>Find public policy professionals for research, advisory work, training and speaking engagements across Kenya and beyond.</p>
    <a href="/account#experts">List your expertise <i className="bi bi-arrow-up-right" aria-hidden="true"/></a>
   </div>
  </section>
  <section className="px-container px-search-area"><form key={qs(p,1)} className="px-search-form" action="/policy-experts" method="get"><div className="px-search-box"><i className="bi bi-search" aria-hidden="true"/><input aria-label="Search experts by name, expertise, role, organisation or country" name="q" type="search" defaultValue={p.q??''} placeholder="Search name, role, organisation, country or expertise"/><button type="submit">Search experts</button></div>
   <div className="px-filter-grid"><label>Expertise area<select name="expertise" defaultValue={p.expertise??''}><option value="">All specialisations</option>{(categories??[]).map(c=><option value={c.name} key={c.id}>{c.name}</option>)}</select></label><label>Membership category<select name="category" defaultValue={p.category??''}><option value="">All eligible categories</option>{tiers.map(t=><option key={t}>{t}</option>)}</select></label><label>Professional sector<input name="sector" defaultValue={p.sector??''} placeholder="e.g. Health policy"/></label><label>Country<input name="country" defaultValue={p.country??''} placeholder="e.g. Kenya"/></label><label>Institution<input name="institution" defaultValue={p.institution??''} placeholder="Organisation name"/></label><Link className="px-clear" href="/policy-experts">Clear filters</Link></div>
  </form></section>
  <section className="px-container px-results">{(searching||experts.length>0)&&<div className="px-results-head"><div><p className="px-eyebrow">THE PPPSK NETWORK</p><h2>Meet the experts</h2></div><p>{total.toLocaleString('en-KE')} professional{total===1?'':'s'} {p.q||p.expertise||p.category||p.sector||p.country||p.institution?'match your search':'currently listed'}</p></div>}
   {!rows?<div className="px-empty"><h3>Directory is temporarily unavailable</h3><p>Please try again shortly.</p></div>:experts.length?<div className="px-cards">{experts.map(x=><article className="px-card" key={x.id}><div className="px-card-top"><div className="px-avatar">{x.photo_url?<img loading="lazy" referrerPolicy="no-referrer" src={x.photo_url} alt={'Professional portrait of '+x.full_name}/>:<span>{initials(x.full_name)}</span>}</div><span className="px-member-badge">{x.membership_category}</span></div><div className="px-card-body"><p className="px-card-role">{x.professional_designation}</p><h3>{x.full_name}</h3><p className="px-card-org">{x.organisation||'Independent policy professional'}{x.country?' · '+x.country:''}</p><div className="px-card-tags">{x.expertise.slice(0,3).map(t=><span key={t}>{t}</span>)}</div><div className="px-card-foot"><span>{x.professional_experience!==null?x.professional_experience+' years’ experience':'Policy professional'}</span><Link href={'/policy-experts/'+x.slug}>View profile <span aria-hidden="true">↗</span></Link></div></div></article>)}</div>:!searching?<div className="px-launch">
    <p className="px-eyebrow">Professional network</p>
    <h2>Explore policy specialisations</h2>
    <p>Member profiles will appear here as they are approved. Explore the areas covered by the directory or contact PPPSK for help finding a specialist.</p>
    <div className="px-disciplines">{categories?.map((c,i)=><a key={c.id} href={'mailto:info@pppsk.org?subject='+encodeURIComponent('Expert enquiry – '+c.name)}><i aria-hidden="true" className={'bi bi-'+icons[i%icons.length]}/><span>{c.name}<small>Enquire with PPPSK ↗</small></span></a>)}</div>
   </div>:<div className="px-empty"><i className="bi bi-search" aria-hidden="true"/><h3>No experts match those filters</h3><p>Try a different keyword or remove one of your filters.</p><Link href="/policy-experts">View all experts</Link></div>}
   {total>24&&<nav className="px-pagination" aria-label="Directory pages">{page>1?<Link href={qs(p,page-1)}>← Previous</Link>:<span/>}<span>Page {page} of {Math.ceil(total/24)}</span>{offset+experts.length<total?<Link href={qs(p,page+1)}>Next →</Link>:<span/>}</nav>}
  </section>
  <section className="px-bottom-cta"><div className="px-container"><p className="px-eyebrow">GROW YOUR VISIBILITY</p><h2>Are you a PPPSK policy professional?</h2><p>Share your experience and connect with organisations seeking trusted expertise.</p><Link href="/account#experts">Join the Policy Experts Directory <span>↗</span></Link></div></section>
 </main>;
}
