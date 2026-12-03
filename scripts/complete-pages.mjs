// Editorial completion of pages whose public HTML capture was empty.
// Facts come from the supplied Academy, conference, initiatives and journal pages.
// Do not publish invented listings, fees, dates, names or policy commitments.
const email='info@pppsk.org';
const conference='conference@pppsk.org';
const a=(href,label)=>'<a class="ppps-page-button" href="'+href+'">'+label+'</a>';
const contact=(address=email,label='Email enquiries')=>a('mailto:'+address,label);
const cards=(items)=>'<div class="ppps-page-cards">'+items.map(([title,body,href,label])=>'<article><h2>'+title+'</h2><p>'+body+'</p>'+(href?a(href,label||'Explore'): '')+'</article>').join('')+'</div>';
const note=(s)=>'<p class="ppps-page-note">'+s+'</p>';
const page=(title,description,body)=>({title,description,body});
const contents={
 '/academy/executive-programmes':page('Executive Programmes','Professional learning for senior public servants, policy leaders and institutional decision-makers.',cards([
 ['Executive Programme in Public Policy &amp; Governance','A five-day executive learning pathway identified in the Academy’s professional learning model.','/academy/register','Enquire about enrolment'],
 ['Executive learning experience','Practitioner-led learning, policy simulations, executive dialogues and applied policy work.','/academy/about','About the Academy'],
 ['Corporate and institutional training','Explore customized learning solutions for public institutions and organizations.','/academy/corporate-training','Corporate training']
 ])+note('Confirm dates, fees and availability with the Academy before making arrangements.')+contact(email,'Ask the Academy')),
 '/academy/short-courses':page('Short Courses & Workshops','Focused learning experiences addressing specialized policy, governance and leadership topics.',cards([
 ['Short courses and workshops','Focused 1–5 day learning experiences for practical professional development.','/academy/training-calendar','Training calendar'],
 ['Expert masterclasses','Executive sessions with experienced policy practitioners, academics and leaders.','/academy/cpd-courses','CPD courses'],
 ['Flexible learning','Explore classroom, virtual, blended and institutional learning formats.','/academy/e-learning','Online learning']
 ])+contact(email,'Enquire about a short course')),
 '/conference/2027':page('ICPPI 2027','International Conference on Public Policy & Innovation · 17–21 May 2027 · KICC, Nairobi, Kenya.',cards([
 ['Conference programme','Explore the five-day conference programme and its sessions.','/conference/2027/programme','View programme'],
 ['Registration','Find registration information and contact the conference team.','/conference/2027/register','Registration'],
 ['Research and innovation','Explore research participation and practical policy innovation.','/conference/2027/call-for-papers','Call for papers'],
 ['Speakers and exhibition','Discover speaking opportunities and exhibition information.','/conference/2027/exhibition','Exhibition'],
 ['APPCC 2030','See how ICPPI 2027 contributes to the continental convention roadmap.','/appcc/roadmap','View roadmap']
 ])+contact(conference,'Conference enquiries')),
 '/conference/2027/call-for-innovations':page('Call for Innovations','Explore practical, research-informed solutions to public policy and governance challenges at ICPPI 2027.',cards([
 ['Innovation Lab','Design, test and scale forward-thinking policy solutions through collaboration, design thinking and data-driven approaches.','/innovation','Explore the Innovation Lab'],
 ['Participate as an innovator','Prepare a clear explanation of your policy challenge, proposed solution and intended outcomes. Contact the conference team for the official submission requirements.','/conference/apply','Participation enquiries'],
 ['Evaluate innovations','Interested in contributing expertise as an evaluator? Ask the conference team about participation.','mailto:'+conference,'Contact the team']
 ])+note('Submission deadlines, eligibility and assessment criteria should be confirmed with the organizers.')+contact(conference,'Innovation enquiries')),
 '/conference/apply':page('Conference Participation','Explore ways to take part in ICPPI 2027 and the PPPSK Innovation Lab.',cards([
 ['Conference delegate','Explore registration information.','/conference/2027/register','Registration'],
 ['Research author or reviewer','Read the call for papers and participation information.','/conference/2027/call-for-papers','Research participation'],
 ['Innovator or evaluator','Explore innovation participation.','/conference/2027/call-for-innovations','Innovation participation'],
 ['Exhibitor or sponsor','Discover exhibition and sponsorship information.','/conference/2027/exhibition','Exhibition']
 ])+note('For application forms, availability and eligibility, contact the conference team. Do not send identity documents or payment details by email.')+contact(conference,'Contact the conference team')),
 '/events':page('Events','Conferences, professional learning and opportunities for policy dialogue.',cards([
 ['ICPPI 2027','17–21 May 2027 · KICC, Nairobi, Kenya.','/conference/2027','Conference details'],
 ['Academy training calendar','Explore available professional learning information.','/academy/training-calendar','Training calendar'],
 ['APPCC 2030','Discover the roadmap for the African Public Policy Continental Convention.','/appcc/roadmap','View roadmap'],
 ['News and announcements','Follow Society updates and policy initiatives.','/news','News & updates']
 ])+contact(email,'Event enquiries')),
 '/gallery':page('Photo Gallery','Explore the imagery used across our policy initiatives and programmes.', '<div class="ppps-gallery">'+[
 ['youthfca7.jpeg','Youth &amp; Emerging Leaders','/initiatives#youth-emerging-leaders'],
 ['research55b7.jpeg','Policy Research &amp; Analysis','/initiatives#policy-research-analysis'],
 ['capacity0312.png','Capacity Building &amp; Training','/initiatives#capacity-building-training'],
 ['advocacy58e5.png','Advocacy &amp; Public Engagement','/initiatives#advocacy-public-engagement'],
 ['networkingb345.jpeg','Communities of Practice','/initiatives#communities-of-practice'],
 ['digital3f93.jpeg','Policy Innovation','/innovation']
 ].map(([src,label,href])=>'<a href="'+href+'"><img src="/ppps-reference/assets/_next/'+src+'" alt="'+label+'" loading="lazy" decoding="async"><span>'+label+'</span></a>').join('')+'</div>'+note('These are programme images from the Society’s website. Dated event albums are not included in the recovered gallery.')),
 '/journal/issues':page('Current & Past Issues','Public Policy Professionals Journal (PPPJ) · Peer-reviewed · Open access · Annual publication.',cards([
 ['About the journal','Learn about its scope, publication frequency, mission and review process.','/journal/about','Journal information'],
 ['Author and reviewer ethics','Read the ethical guidelines for research, peer review and publication.','/journal/ethical-guidelines','Ethical guidelines'],
 ['Editorial enquiries','Ask the journal team for current issue availability and submission information.','mailto:'+email,'Contact the journal']
 ])+note('No verified issue files were included in the website archive. This page does not list unverified publications.')),
 '/privacy':page('Website Privacy Information','Information about using this website and contacting the Society.',cards([
 ['Website browsing','The recovered public pages provide information about the Society, its programmes and events. Registration and payment submissions are not enabled on this version.'],
 ['Contact and personal information','Use the published contact address for general enquiries. Do not send passwords, payment credentials or sensitive identity documents by email.'],
 ['Privacy questions','For questions about the handling of personal information, contact the Society using the address below.']
 ])+note('This describes the current website version. A formal organizational privacy policy requires approval before account and payment services are activated.')+contact()),
 '/terms':page('Website Terms of Use','Information for visitors to the Public Policy Professionals Society of Kenya website.',cards([
 ['Information and enquiries','Programme and event information is provided for general guidance. Confirm current dates, fees and eligibility with the Society before booking.'],
 ['Applications and payments','Account registration and online transactions are not enabled on this version. Use the official contact channels for enquiries.'],
 ['Third-party websites','External partner and social media links lead to separate websites with their own terms and privacy practices.'],
 ['Website credits','Read the credits and license information for the assets used on this site.','/credits','Website credits and licenses']
 ])+note('These website-use notices are not an approved membership or payment agreement. Formal terms must be approved before transactional services are enabled.')+contact()),
 '/academy/register':page('Academy Registration','Explore the Academy’s professional learning pathways and enquire about individual or institutional enrolment.',cards([
 ['Individual enrolment','Explore certification programmes, short courses and executive learning.','/academy','Explore programmes'],
 ['Corporate enrolment','Ask about training for your organization or public institution.','/academy/corporate-training','Corporate training'],
 ['Enrolment enquiries','Confirm programme choice, dates and application requirements with the Academy.','mailto:'+email,'Contact the Academy']
 ])+note('Online enrolment is not accepting submissions; use the published enquiry channel.')),
 '/login':page('Member Login','Access your member account through the local login page.',a('/login','Go to login')+a('/register','Membership registration')),
 '/register':page('Membership Registration','Discover the membership categories and access the local registration page.',a('/register','Go to registration')+a('/plans','Membership plans'))
};
export const completedPaths=new Set(Object.keys(contents));
function render(p){return '<section class="ppps-complete-page"><div class="ppps-page-hero"><div><h1>'+p.title+'</h1><p>'+p.description+'</p></div></div><div class="ppps-page-body">'+p.body+'</div></section>'}
export function completePage(html,route,shell){
 const p=contents[route];
 if(p){
   // The original shell preserves the recovered header, footer and CSS.
   let original=/<main\b/i.test(html)&&/<nav\b/i.test(html)?html:shell;
   const main=/<main\b[^>]*>[\s\S]*?<\/main>/i;
   if(!main.test(original))throw new Error('No main shell for '+route);
   const oldMain=original.match(main)[0];
   const academyFooter=route.startsWith('/academy/')?oldMain.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/i)?.[0]||'':'';
   return original.replace(main,'<main class="flex-grow">'+render(p)+academyFooter+'</main>').replace(/<title>[\s\S]*?<\/title>/i,'<title>'+p.title+' | PPPSK</title>').replace(/<meta\b[^>]*name=["']description["'][^>]*>/i,'<meta name="description" content="'+p.description.replace(/"/g,'&quot;')+'">');
 }
 // Keep substantive captured content; replace a stale client-side loading message.
 if(route==='/conference/2027/register')return html.replace(/Loading ticket information…/g,'For ticket categories, fees and group booking availability, contact conference@pppsk.org.');
 return html;
}
