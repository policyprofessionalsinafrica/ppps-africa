import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {cilUser,cilMenu,cilChevronBottom,cilArrowRight,cilStar}=require('@coreui/icons');
const menus=[
 ['About PPPSK',[['Who We Are','/#about'],['Governance & Secretariat','/governance'],['Founding Story & Milestones','/founding-story'],['Partnerships for Impact','/partnerships-for-impact'],['Strategic Plan 2025–2028','/strategic-plan'],['Photo Gallery','/gallery']]],
 ['Membership',[['Membership Plans','/plans'],['Become a Member','/plans'],['Policy Experts Directory','/policy-experts']]],
 ['Initiatives',[['Overview','/initiatives'],['Youth & Emerging Leaders','/initiatives#youth-emerging-leaders'],['Capacity Building & Training','/initiatives#capacity-building-training'],['Policy Research & Analysis','/initiatives#policy-research-analysis'],['Advocacy & Public Engagement','/initiatives#advocacy-public-engagement'],['Communities of Practice','/initiatives#communities-of-practice'],['Innovation Lab','/initiatives#public-policy-innovation-lab'],['Open Innovation Challenges','/innovation-challenges']]],
 ['PPPSK Academy',[['PPPSK Academy','/academy'],['About the Academy','/academy/about'],['Training Calendar','/academy/training-calendar'],['CPD Courses','/academy/cpd-courses'],['Certification Programmes','/academy/certification-programmes'],['Short Courses','/academy/short-courses'],['Executive Programmes','/academy/executive-programmes'],['E-Learning','/academy/e-learning'],['Corporate Training','/academy/corporate-training'],['Trainers & Faculty','/academy/trainers-faculty'],['Training Resources','/academy/training-resources'],['Register','/academy/register']]],
 ['APPCC',[['About APPCC 2030','/appcc'],['2030 Roadmap','/appcc/roadmap'],['Sponsorship','/appcc/sponsorship'],['Partners','/appcc/partners'],['Media Centre','/appcc/media-centre'],['Conference Overview','/conference'],['Programme','/conference/2027/programme'],['Speakers','/conference/2027/speakers'],['Exhibition','/conference/2027/exhibition'],['Registration','/conference/2027/register'],['Call for Papers','/conference/2027/call-for-papers'],['Call for Innovations','/conference/2027/call-for-innovations']]],
 ['News & Events',[['Latest News','/news'],['Upcoming Events','/events'],['Past Events','/events?when=past'],['Policy Review Journal','/journal'],['Submit Your Research','/journal/submit'],['Journal Desk','/journal/desk'],['About the Journal','/journal/about'],['Editorial Board','/journal/editorial-board'],['Ethical Guidelines','/journal/ethical-guidelines'],['All Issues','/journal/issues'],['FAQ','/journal/faq']]],
 ['Get Involved',[['Overview','/get-involved'],['Donate & Partner','/get-involved/donate'],['Volunteer & Internships','/get-involved/opportunities'],['Job Vacancies','/get-involved/opportunities#jobs'],['Contact Us','/contact']]]
];
const esc=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const icon=(definition,size=14)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 '+definition[0]+'" aria-hidden="true" focusable="false" fill="currentColor">'+definition[1]+'</svg>';
const link=(label,href,extra='')=>'<a href="'+esc(href)+'"'+extra+'>'+esc(label)+'</a>';
const list=items=>items.map(([label,href])=>link(label,href)).join('');
const desktop=()=>'<nav class="ppps-shared-desktop" aria-label="Main navigation">'+link('Home','/')+menus.map(([title,items])=>'<div class="ppps-shared-dropdown"><button type="button">'+esc(title)+' '+icon(cilChevronBottom,13)+'</button><div class="ppps-shared-submenu">'+list(items)+'</div></div>').join('')+'</nav>';
const mobile=()=>'<details class="ppps-shared-mobile"><summary aria-label="Open navigation menu">'+icon(cilMenu,24)+'</summary><nav class="ppps-shared-mobile-panel" aria-label="Mobile navigation">'+link('Home','/')+menus.map(([title,items])=>'<details><summary>'+esc(title)+' '+icon(cilChevronBottom,13)+'</summary><div>'+list(items)+'</div></details>').join('')+'</nav></details>';
const ticker=(duplicate)=>{const t=duplicate?' tabindex="-1"':'';const dot='<span class="ppps-shared-dot" aria-hidden="true">·</span>';const diamond='<span class="ppps-shared-dot" aria-hidden="true">◆</span>';return '<span class="ppps-shared-ticker-copy"'+(duplicate?' aria-hidden="true"':'')+'>'+icon(cilStar,13)+link('ICPPI 2027','/conference/2027/register',t)+dot+'<span>International Conference on Public Policy &amp; Innovation</span>'+dot+'<span>17–21 May 2027 · <img src="/icons/flags/kenya.svg" alt="" width="19" height="14"> KICC, Nairobi</span>'+dot+'<a href="/conference/2027/register"'+t+'>Register '+icon(cilArrowRight,14)+'</a>'+diamond+link('eLearning','/academy/e-learning',t)+dot+'<span>Introduction to Public Policy Analysis and Governance</span>'+dot+'<span>Enroll Anytime</span>'+diamond+link('CPD Courses','/academy/cpd-courses',t)+dot+'<span>Open for Booking</span>'+diamond+link('Certification Programmes','/academy/certification-programmes',t)+dot+'<span>Now Enrolling</span>'+diamond+'</span>'};
export function renderSharedHeader(logo='/ppps-reference/assets/_next/pppsklogocdd8.png'){
 return '<header class="ppps-shared-header" data-ppps-header="v1"><div class="ppps-shared-bar"><a class="ppps-shared-logo" href="/" aria-label="PPPSK home"><img alt="PPPSK Logo" src="'+esc(logo)+'" width="70" height="70" loading="eager" decoding="async"></a>'+desktop()+'<div class="ppps-shared-account"><a class="ppps-shared-login" href="/login">'+icon(cilUser,14)+'<span>Login</span></a><a class="ppps-shared-member" href="/plans">Become a Member</a></div>'+mobile()+'</div><div class="ppps-shared-ticker" aria-label="Announcements"><div class="ppps-shared-track">'+ticker(false)+ticker(true)+'</div></div></header>';
}
// Replace only the original outer fixed navigation and its immediately following ticker.
// Track balanced div tags so inner ticker markup is removed in full.
export function replaceSharedHeader(html,header){
 const nav=/<nav\b[^>]*class=["'][^"']*\bfixed\b[^"']*["'][^>]*>[\s\S]*?<\/nav>/i.exec(html);
 if(!nav)throw Error('Original fixed navigation not found');
 let end=nav.index+nav[0].length;
 const tail=html.slice(end);
 const start=/^\s*<div\b[^>]*class=["'][^"']*\bfixed\b[^"']*\btop-20\b[^"']*["'][^>]*>/i.exec(tail);
 if(!start)throw Error('Original announcement ticker not found');
 const tags=/<\/?div\b[^>]*>/gi;
 let depth=0,closed=false;
 for(const m of tail.matchAll(tags)){
   depth+=m[0].startsWith('</')?-1:1;
   if(depth===0){end+=m.index+m[0].length;closed=true;break}
 }
 if(!closed)throw Error('Unclosed announcement ticker');
 return html.slice(0,nav.index)+header+html.slice(end);
}
