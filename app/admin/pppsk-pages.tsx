'use client';
import {useState} from 'react';
import Link from 'next/link';

// Admin pages for the Conference, Innovation Lab, Academy, Events and Editorial modules, laid out
// as on pppsk.org/admin: same headings, wording, tabs, forms and section cards. Counts show "-"
// until the PPPSK data service is connected; nothing here contains private records.

type Tile={label:string;caption:string;key?:string;value?:string;href?:string};
type Card={title:string;text:string;href:string};
type Field={label:string;name:string;value?:string;type?:'text'|'email'|'tel'|'datetime-local'|'date'|'textarea'|'select';required?:boolean;options?:string[];hint?:string;max?:number};
type Spec={
 heading?:string;sub?:string;eyebrow?:string;intro?:string;back?:{href:string;label:string};
 tiles?:{title:string;items:Tile[]}[];cards?:{title:string;items:Card[]};
 tabs?:string[];tabsLabel?:string;select?:{label:string;options:string[]};
 warning?:{title:string;text:string};note?:string;
 action?:{label:string;href?:string};
 form?:{title?:string;fields:Field[];submit:string;cancel?:string;extra?:string[];footer?:string};
 rows?:{title:string;sub?:string}[];table?:string[];data?:string[][];foot?:string;counts?:Record<string,number>;docs?:{name:string;category:string;order:number;added?:string;href:string}[];
 empty?:string;comingSoon?:{title:string;text:string};
 links?:{title:string;href:string}[];parens?:boolean;filter?:{label:string;value:string};
};

const conferenceCards:Card[]=[
 {title:'Submissions',text:'Manage paper submissions and review cycles',href:'/admin/conference/submissions'},
 {title:'Reviewer Applications',text:'Approve or reject reviewer registrations',href:'/admin/conference/reviewers'},
 {title:'Review Rounds',text:'Assign reviewers and record outcomes',href:'/admin/conference/rounds'},
 {title:'Categories',text:'Manage submission categories',href:'/admin/conference/categories'},
 {title:'Configuration',text:'Open/close submissions, set fees',href:'/admin/conference/config'},
];
const invoiceTabs=['All','Issued','Paid','Void'];
const specs:Record<string,Spec>={
 '/admin/nominations':{heading:'Honorary Nominations',intro:'Review nominations submitted by members. Awarding promotes the nominee to Honorary tier with lifetime status.',
  tiles:[{title:'OVERVIEW',items:[{label:'Submitted',caption:'Awaiting initial review',value:'1'},{label:'Under Review',caption:'Forwarded to committee',value:'0'},{label:'Awarded',caption:'Promoted to Honorary',value:'0'},{label:'Declined',caption:'Not approved',value:'0'}]}],
  tabs:['All','Submitted','Under Review','Awarded','Declined'],counts:{All:1,Submitted:1,'Under Review':0,Awarded:0,Declined:0},
  table:['Nominee','Nominator','Status','Submitted','Actions'],data:[['nardnash.o@gmail.com','nardnash.o@gmail.com','SUBMITTED','26 Sept 2026','Details · Review · Award · Decline']],foot:'Showing 1 of 1 records, page 1'},
 '/admin/refunds':{heading:'Refunds',intro:'Review and process refund requests. Refunds are auto-created when a membership is rejected.',
  tiles:[{title:'OVERVIEW',items:[{label:'Requested',caption:'Awaiting approval decision',value:'1'},{label:'Approved',caption:'Pending physical payment',value:'0'},{label:'Processed',caption:'Payment sent to member',value:'0'}]}],
  tabs:['All','Requested','Approved','Declined','Processed'],counts:{All:1,Requested:1,Approved:0,Declined:0,Processed:0},
  table:['Category / Reason','Authority','Amount','Status','Actions'],data:[['Membership rejection, Membership rejected. Policy: up to 80% refund (20% admin charge). Reviewer notes: Test Acount (8 Jul 2026)','SECRETARY_GENERAL','KES 25,000','REQUESTED','Approve · Decline']],foot:'Showing 1 of 1 records, page 1'},
 '/admin/users':{heading:'User Management',intro:'Send password resets and look up user accounts.',
  form:{title:'Quick reset',fields:[{label:'Email address',name:'email',type:'email'}],submit:'Send ↗',footer:'Sends a one-time reset link directly to the address provided.'},
  note:'Type a name or email above to search users.'},
 '/admin/conference':{heading:'Conference Management',sub:'1 submitted this cycle',intro:'Oversee paper submissions, reviewer assignments, and conference configuration.',
  tiles:[{title:'ACTION REQUIRED',items:[{label:'Needs Assignment',caption:'ready, no round yet',href:'/admin/conference/submissions',value:'1'},{label:'Awaiting Decision',caption:'rounds fully reviewed',href:'/admin/conference/rounds',value:'0'},{label:'Reviewer Applications',caption:'need admin verification',href:'/admin/conference/reviewers',value:'0'},{label:'Submissions',caption:'',href:'/admin/conference/config',value:'Open'}]},
   {title:'PIPELINE',items:[{label:'In Review',caption:'active review ongoing',href:'/admin/conference/submissions',value:'0'},{label:'Revision Requested',caption:'awaiting author resubmission',href:'/admin/conference/submissions',value:'0'},{label:'Active Reviewers',caption:'approved reviewer pool',href:'/admin/conference/reviewers',value:'1'},{label:'Finalists',caption:'shortlisted submissions',href:'/admin/conference/submissions',value:'0'}]}],
  cards:{title:'SECTIONS',items:conferenceCards}},
 '/admin/conference/submissions':{heading:'Submissions',intro:'All paper submissions. Click a row to manage rounds, assign reviewers, and record outcomes.',tabs:['All','Submitted','In Review','Revision','Advanced','Finalist','Rejected'],empty:'No submissions found.'},
 '/admin/conference/rounds':{heading:'Review Rounds',intro:'All review rounds across all submissions. Go to a submission to open new rounds, assign reviewers, or record outcomes.',empty:'No review rounds yet. Open the first round from a submission detail page.',links:[{title:'Go to Submissions →',href:'/admin/conference/submissions'}]},
 '/admin/conference/reviewers':{heading:'Reviewer Applications',intro:'Approve reviewers before they can be assigned to submissions.',tabs:['Pending','Approved','Rejected','All'],counts:{Pending:0,Approved:1,Rejected:0,All:1},empty:'No pending applications.'},
 '/admin/conference/config':{heading:'Configuration',intro:'Global settings for this conference cycle. Changes take effect immediately.',
  form:{title:'Conference identity',fields:[
   {label:'Conference name',name:'name',type:'text',value:'PPPSK Annual Conference 2027'},{label:'Theme',name:'theme',type:'text',value:'Digital Governance for Inclusive Development'},{label:'Venue',name:'venue',type:'text',value:'Sarova Whitesands, Mombasa'},{label:'Start date',name:'start',type:'date',value:'2027-05-17'},{label:'End date',name:'end',type:'date',value:'2027-05-21'},
   {label:'Hero image',name:'hero',type:'text',hint:'Full-width banner on the public page. Saves immediately on upload.'},
   {label:'Conference images',name:'images',type:'text',hint:'Photos shown in the public page. Saves immediately on upload.'},
   {label:'Concept note',name:'concept',type:'textarea',hint:'Displayed summary on the public conference page.'}],submit:'Save Identity'}},
 '/admin/conference/categories':{heading:'Submission Categories',intro:'Authors choose a category when submitting. Reviewers are matched to categories they qualify for.',
  form:{title:'New category',fields:[{label:'Name',name:'name',type:'text',required:true,max:50},{label:'Slug (auto-generated)',name:'slug',type:'text'}],extra:['Active'],submit:'Add Category'},
  rows:[{title:'Climate Action, Sustainability and Resilient Development'},{title:'Digital Transformation, Artificial Intelligence and Future Governance'},{title:'Research, Knowledge Systems and Evidence-Informed Decision Making'},{title:'Public Policy, Governance and Institutional Transformation'}]},
 '/admin/conference/invoices':{back:{href:'/admin/conference',label:'← Conference'},heading:'Conference Invoices',intro:'Submission fee invoices for conference authors.',tabs:invoiceTabs,empty:'No invoices found.'},

 '/admin/innovation':{heading:'Innovation Lab',sub:'0 submitted this cohort',intro:'Manage cohorts, judges, and the stage-gate evaluation pipeline.',
  tiles:[{title:'ACTION REQUIRED',items:[{label:'Pending Judges',caption:'awaiting approval',href:'/admin/innovation/judges',value:'0'},{label:'Awaiting Decision',caption:'all judges submitted',href:'/admin/innovation/submissions',value:'0'},{label:'Evaluations Open',caption:'judges still reviewing',href:'/admin/innovation/submissions',value:'0'},{label:'Active Cohorts',caption:'currently running',href:'/admin/innovation/cohorts',value:'1'}]},
   {title:'PIPELINE',items:[{label:'Submitted',caption:'waiting to enter a stage',href:'/admin/innovation/submissions',value:'0'},{label:'In Review',caption:'currently in a stage',href:'/admin/innovation/submissions',value:'0'},{label:'Finalists',caption:'selected',href:'/admin/innovation/submissions',value:'0'},{label:'Approved Judges',caption:'available to assign',href:'/admin/innovation/judges',value:'0'}]}],
  cards:{title:'SECTIONS',items:[{title:'Cohorts',text:'Manage cohorts, open stages, and track the pipeline',href:'/admin/innovation/cohorts'},{title:'Judge Applications',text:'Approve or reject judge registrations',href:'/admin/innovation/judges'},{title:'Submissions',text:'All innovations across cohorts, enter stages, view evaluations',href:'/admin/innovation/submissions'}]}},
 '/admin/innovation/cohorts':{heading:'Cohorts',intro:'Manage cohorts and link them to conference events.',action:{label:'+ New Cohort'},table:['Cohort','Created','Status','Stage','Slots',''],data:[['APPCC Policy Innovation Challenge','Created 14 Jul 2026','ACTIVE','CLOSED','3 /stage','Manage →']]},
 '/admin/innovation/judges':{heading:'Judge Applications',intro:'Approve judges before they can be assigned to evaluate innovations.',tabs:['Pending','Approved','Rejected','All'],counts:{Pending:0,Approved:0,Rejected:0,All:0},empty:'No pending applications.'},
 '/admin/innovation/submissions':{heading:'Submissions',intro:'All innovations across cohorts. Click a row to manage stage entries, assign judges, and record outcomes.',select:{label:'Cohort',options:['All Cohorts','APPCC Policy Innovation Challenge']},tabs:['All','Submitted','In Review','Advanced','Finalist','Rejected','Draft'],empty:'No innovations found.'},
 '/admin/innovation/invoices':{back:{href:'/admin/innovation',label:'← Innovation Lab'},heading:'Innovation Invoices',intro:'Submission fee invoices across all Innovation Lab cohorts.',tabs:invoiceTabs,empty:'No invoices found.'},

 '/admin/academy':{heading:'Academy Management',intro:'Manage learning programmes, session offerings, enrollments, and certificates.',
  tiles:[{title:'SNAPSHOT',items:[{label:'Programmes',caption:'in catalogue',key:'programmes',href:'/admin/academy/programmes',value:'24'},{label:'Upcoming Offerings',caption:'published and open',key:'offerings',href:'/admin/academy/offerings',value:'27'},{label:'Pending Enrollments',caption:'awaiting payment or confirmation',key:'pending',href:'/admin/academy/enrollments',value:'3'},{label:'Issued Invoices',caption:'unpaid, awaiting settlement',href:'/admin/academy/invoices',value:'2'}]}],
  cards:{title:'SECTIONS',items:[{title:'Programmes',text:'Create and manage learning programmes',href:'/admin/academy/programmes'},{title:'Offerings',text:'Schedule sessions, set fees and capacity',href:'/admin/academy/offerings'},{title:'Enrollments',text:'Manage and action individual enrollments',href:'/admin/academy/enrollments'},{title:'Institutional Bookings',text:'Institutional bulk seat purchases',href:'/admin/academy/bookings'},{title:'Academy Invoices',text:'Track and manage enrollment invoices',href:'/admin/academy/invoices'},{title:'Training Resources',text:'Upload and manage downloadable documents',href:'/admin/academy/training-resources'}]}},
 '/admin/academy/invoices':{back:{href:'/admin/academy',label:'← Academy'},heading:'Academy Invoices',intro:'Enrollment fee invoices for academy participants.',tabs:invoiceTabs,empty:'No invoices found.'},
 '/admin/academy/bookings':{back:{href:'/admin/academy',label:'← Academy'},heading:'Institutional Bookings',intro:'Bulk seat purchases for organisations.',action:{label:'+ New Booking'},table:['Organisation','Offering','Seats','Created',''],data:[['GHY','Certificate in Public Policy Practice','8','14 Aug 2026','View →']]},
 '/admin/academy/training-resources':{back:{href:'/admin/academy',label:'← Academy'},heading:'Training Resources',intro:'Academy-wide downloadable documents. Label them as “Category: Title” to group them on the public page.',action:{label:'+ Add Resource'},table:['File name','Category','Order','Added','Actions'],docs:[{name:'PPPSK Masterclass Session I Presentation Slides - October 2026',category:'-',order:0,added:'04 Oct 2026',href:'/training-resources/PPPSK-Masterclass-Session-I-Slides-October-2026.pdf'}]},
 '/admin/academy/e-learning/progress':{back:{href:'/admin/academy',label:'← E-Learning'},heading:'Module Progress',intro:'Per-learner module unlock and completion status. Read-only, for debugging stuck learners.',tabs:['All','Unlocked','Completed','Locked'],empty:'No module progress records yet.'},
 '/admin/academy/e-learning/quiz-attempts':{back:{href:'/admin/academy',label:'← E-Learning'},heading:'Quiz Attempts',intro:'All learner quiz attempts across e-learning programmes. Read-only, for debugging and support.',tabs:['All','Passed','Failed','In Progress'],empty:'No quiz attempts recorded yet.'},
 '/admin/academy/e-learning/credits':{back:{href:'/admin/academy',label:'← E-Learning'},heading:'Learner Credits',intro:'Credits issued to learners on course completion, usable against future enrolments.',tabs:['All'],empty:'No learner credits issued yet.'},

 '/admin/events/create':{heading:'Create Event',eyebrow:'EVENTS / CREATE',
  form:{fields:[{label:'Title',name:'title',type:'text',required:true},{label:'Start date & time',name:'start',type:'datetime-local',required:true},{label:'End date & time',name:'end',type:'datetime-local',required:true},{label:'Venue',name:'venue',type:'text'},{label:'Description',name:'description',type:'textarea'},
   {label:'Cover image',name:'cover',type:'text',hint:'Click to upload cover image, JPEG · PNG · WEBP, MAX 5 MB'},{label:'Pricing',name:'pricing',type:'select',required:true,options:['Free Event','Paid Event'],hint:'You must explicitly set the pricing model before publishing.'},
   {label:'Event capacity',name:'capacity',type:'text',hint:'Registrations beyond this number go to the waitlist automatically.'}],extra:['Conference event (paper submissions enabled)'],submit:'Create Event',cancel:'/admin/events',footer:'Events are created as Draft. Add ticket types on the next page, then publish when ready.'}},
 '/admin/events/institutional-orders':{eyebrow:'EVENTS · REGISTRATIONS',heading:'Institutional Orders',intro:'Group registrations for organisations. One invoice per order, settled offline.',action:{label:'+ New Order'},tabs:['All','Unpaid','Paid'],parens:true,empty:'No institutional orders yet.',foot:'0 of 0 orders, page 1'},
 '/admin/events/refund-requests':{eyebrow:'EVENTS / REFUND REQUESTS',heading:'Refund Requests',tabs:['All','Submitted','Under Review','Approved','Declined','Processed'],parens:true,empty:'No refund requests.',foot:'0 of 0 requests'},
 '/admin/events/invoices':{back:{href:'/admin/events',label:'← Events'},heading:'Event Invoices',intro:'Ticket and institutional order invoices across all events.',tabs:invoiceTabs,empty:'No invoices found.'},
 '/admin/events/marketing':{eyebrow:'EVENTS / MARKETING',heading:'Marketing Attribution',note:'Promo codes measure agency attribution only, they carry no discount or price effect. A registration with no code, a bad code, or an expired code proceeds identically in every other way.',
  tiles:[{title:'',items:[{label:'Total Attributed',caption:'',value:'0'},{label:'Event Registrations',caption:'0% attributed',value:'28'},{label:'Active Agencies',caption:'',value:'0'},{label:'Active Codes',caption:'',value:'0'}]}],
  cards:{title:'',items:[{title:'Agencies by usage',text:'Manage → No agencies yet.',href:'/admin/events/agencies'},{title:'Codes by usage',text:'Manage → No promo codes yet.',href:'/admin/events/promo-codes'}]}},
 '/admin/events/agencies':{eyebrow:'EVENTS · MARKETING',heading:'Agencies',intro:'Marketing agencies that generate promo and referral codes. Deactivate to prevent new codes from being issued.',
  form:{title:'New agency',fields:[{label:'Name',name:'name',type:'text',required:true},{label:'Contact email',name:'email',type:'email'},{label:'Contact phone',name:'phone',type:'tel'}],extra:['Active'],submit:'Add Agency'},empty:'No agencies yet. Create one above.',foot:'0 agencies total'},
 '/admin/events/promo-codes':{eyebrow:'EVENTS · MARKETING',heading:'Promo Codes',intro:'Attribution codes tied to agencies. Codes are stored uppercase and matched case-insensitively at registration.',
  form:{title:'New promo code',fields:[{label:'Agency',name:'agency',type:'select',required:true,options:['Select agency…']},{label:'Code',name:'code',type:'text',required:true},{label:'Valid from',name:'from',type:'date',required:true},{label:'Valid until',name:'until',type:'date',required:true}],extra:['Active'],submit:'Add Code'},empty:'No promo codes yet. Create one above.',filter:{label:'Filter by agency',value:'All agencies · 0 codes'},foot:'No active agencies found, create an agency first before adding promo codes.'},

 '/admin/campaigns':{eyebrow:'ADMIN',heading:'Content Management',links:[{title:'News Articles',href:'/editorial/news'},{title:'Campaigns',href:'/editorial/campaigns'},{title:'Newsletters',href:'/editorial/newsletters'}],
  warning:{title:'IRREVERSIBLE ACTION',text:'Once a campaign is sent it cannot be stopped or recalled. Always preview, test-send, and confirm the audience count before sending.'},action:{label:'New Campaign',href:'/editorial/campaigns'},empty:'No campaigns yet. Create your first one.'},
 '/editorial':{heading:'Hello, admin',eyebrow:'EDITORIAL PORTAL',intro:'Manage news, gallery, and journal content for the PPPSK website.',
  tiles:[{title:'AT A GLANCE',items:[{label:'Campaigns',caption:'',href:'/editorial/campaigns'},{label:'Gallery Photos',caption:'',href:'/editorial/gallery'},{label:'Journal Issues',caption:'',href:'/editorial/journal'},{label:'Published Issues',caption:'',href:'/editorial/journal'}]}],
  cards:{title:'QUICK ACTIONS',items:[{title:'New Campaign',text:'Draft a news article or announcement',href:'/editorial/campaigns'},{title:'Upload Photos',text:'Add photos to the gallery',href:'/editorial/gallery'},{title:'Manage Journal',text:'Create issues and add articles',href:'/editorial/journal'}]},
  note:'All content changes are live immediately. Published campaigns appear on the public news page; published journal issues are visible to all visitors. Contact admin@pppsk.or.ke for admin-level access (partner management, user roles).'},
 '/editorial/news':{eyebrow:'EDITORIAL · CONTENT',heading:'News Articles',intro:'Articles published to the public news page.',action:{label:'New Article'},empty:'NO ARTICLES YET, Write your first article to get started.'},
 '/editorial/gallery':{eyebrow:'EDITORIAL',heading:'Gallery',tabs:['All','Events','Partnerships','Programs'],action:{label:'+ Upload Photo'},empty:'NO PHOTOS, No gallery photos uploaded yet.'},
 '/editorial/journal':{eyebrow:'EDITORIAL',heading:'Journal Issues',action:{label:'+ New Issue'},empty:'NO ISSUES YET, Create the first issue. Issues start as drafts. Add articles, then publish when ready.'},
 '/editorial/campaigns':{eyebrow:'EDITORIAL · CONTENT',heading:'Campaigns',intro:'Time-sensitive communications, events, workshops, announcements, sent directly to members.',action:{label:'New Campaign'},
  warning:{title:'IRREVERSIBLE ACTION',text:'Once a campaign is sent it cannot be stopped or recalled. Always preview, test-send, and confirm the audience count before sending to the full list.'},empty:'NO CAMPAIGNS YET, Create your first campaign to get started.'},
 '/editorial/newsletters':{eyebrow:'EDITORIAL · CONTENT',heading:'Newsletters',comingSoon:{title:'Periodic newsletters are on the way.',text:'Newsletters are curated, periodic publications, monthly or quarterly roundups of news, campaigns, research, and reports delivered to members at a set frequency. This feature is currently in planning. Check back soon.'}},
 '/editorial/team':{eyebrow:'EDITORIAL · ADMINISTRATION',heading:'Team Management',intro:'Grant or revoke editorial dashboard access for PPPSK members.',empty:'CURRENT EDITORIAL TEAM, No editorial team members yet. Add member: search for a member by name or email to grant editorial access.'},
};

export const pppskPaths=Object.keys(specs);
export function hasPppskPage(path:string){return Object.hasOwn(specs,path);}

const subnavs:{prefix:string;title:string;items:[string,string][]}[]=[
 {prefix:'/admin/conference',title:'CONFERENCE',items:[['Overview','/admin/conference'],['Submissions','/admin/conference/submissions'],['Reviewer Applications','/admin/conference/reviewers'],['Review Rounds','/admin/conference/rounds'],['Categories','/admin/conference/categories'],['Configuration','/admin/conference/config'],['Conference Invoices','/admin/conference/invoices']]},
 {prefix:'/admin/innovation',title:'INNOVATION LAB',items:[['Overview','/admin/innovation'],['Cohorts','/admin/innovation/cohorts'],['Judge Applications','/admin/innovation/judges'],['Submissions','/admin/innovation/submissions'],['Innovation Invoices','/admin/innovation/invoices']]},
 {prefix:'/admin/academy',title:'ACADEMY',items:[['Overview','/admin/academy'],['Programmes','/admin/academy/programmes'],['Offerings','/admin/academy/offerings'],['Enrollments','/admin/academy/enrollments'],['Institutional Bookings','/admin/academy/bookings'],['Academy Invoices','/admin/academy/invoices'],['Training Resources','/admin/academy/training-resources'],['E-Learning Programmes','/admin/academy/e-learning/programmes'],['E-Learning Enrollments','/admin/academy/e-learning/enrollments'],['Quiz Attempts','/admin/academy/e-learning/quiz-attempts'],['Module Progress','/admin/academy/e-learning/progress'],['Learner Credits','/admin/academy/e-learning/credits']]},
 {prefix:'/admin/events',title:'EVENTS',items:[['All Events','/admin/events'],['Create Event','/admin/events/create'],['All Registrations','/admin/events/registrations'],['Institutional Orders','/admin/events/institutional-orders'],['Refund Requests','/admin/events/refund-requests'],['Event Invoices','/admin/events/invoices'],['Marketing','/admin/events/marketing'],['Agencies','/admin/events/agencies'],['Promo Codes','/admin/events/promo-codes']]},
 {prefix:'/editorial',title:'EDITORIAL',items:[['Overview','/editorial'],['News Articles','/editorial/news'],['Gallery','/editorial/gallery'],['Journal Desk','/journal/desk'],['Journal Management','/journal/manage'],['Journal Issues','/editorial/journal'],['Campaigns','/editorial/campaigns'],['Newsletters','/editorial/newsletters'],['Team Management','/editorial/team']]},
];
export function hasSubnav(path:string){return subnavs.some(x=>path===x.prefix||path.startsWith(x.prefix+'/'));}
export function ModuleSubnav({path}:{path:string}){
 const m=subnavs.find(x=>path===x.prefix||path.startsWith(x.prefix+'/'));if(!m)return null;
 const current=m.items.filter(([,h])=>path===h||path.startsWith(h+'/')).sort((a,b)=>b[1].length-a[1].length)[0]?.[1];
 return <nav className="ppsk-subnav" aria-label={m.title+' navigation'}><p className="ap-label">{m.title}</p><div className="ap-filters">{m.items.map(([label,href])=><Link prefetch={false} key={href} href={href} aria-current={href===current?'page':undefined} aria-pressed={href===current}>{label}</Link>)}</div></nav>;
}
const categories:[string,string][]=[['Climate Action, Sustainability and Resilient Development','climate-action-sustainabil'],['Digital Transformation, Artificial Intelligence and Future Governance','3-digital-transformation-artifi'],['Research, Knowledge Systems and Evidence-Informed Decision Making','2-research-knowledge-s'],['Public Policy, Governance and Institutional Transformation','public-policy-governance-and-institutional']];
function CategoriesPage(){
 const [name,setName]=useState('');
 return <div className="ppsk-page"><header className="ppsk-head"><h2>Submission Categories</h2><p className="ap-muted">Authors choose a category when submitting. Reviewers are matched to categories they qualify for.</p></header>
  <form className="ppsk-form" onSubmit={e=>e.preventDefault()}><p className="ap-label">NEW CATEGORY</p>
   <label><span className="ap-label">NAME</span><input value={name} maxLength={50} onChange={e=>setName(e.target.value)}/><small className="ap-muted">{name.length} / 50</small></label>
   <label><span className="ap-label">SLUG</span><input readOnly value={name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')} placeholder="(auto-generated)"/></label>
   <label className="ppsk-check"><input type="checkbox" defaultChecked/> Active</label>
   <div className="ppsk-form-actions"><button type="submit" className="ap-primary" disabled title="Requires the PPPSK data service">Add Category</button></div></form>
  <div className="ap-invoice-table-wrap"><table className="ap-invoice-table"><thead><tr><th>NAME / SLUG</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{categories.map(([n,sl])=><tr key={sl}><td><strong>{n}</strong><br/><small className="ap-muted">{sl}</small></td><td><span className="ap-status ap-status-paid">Active</span></td><td><button type="button" className="ap-secondary" disabled title="Requires the PPPSK data service">Edit</button> <button type="button" className="ap-secondary" disabled title="Requires the PPPSK data service">Delete</button></td></tr>)}</tbody></table></div></div>;
}

const linkedEvents=['Public Policy Leadership Fellowship Programme','Public Policy Masterclass Series No. V','Public Policy Masterclass Series No. VI','Public Policy Masterclass Series No. VII','Public Policy Masterclass Series No. VIII','Public Policy Masterclass Series No. IX','Public Policy Masterclass Series No. X','Public Policy Masterclass Series No. XI','Public Policy Masterclass Series No. XII','Public Policy Masterclass Series No. XIII','Public Policy Masterclass Series No. XIV','Public Policy Masterclass Series No. XV','Public Policy Masterclass Series No. V','Public Policy Masterclass Series No. IV','Inaugural Public Policy Webinar 2026','Public Policy Masterclass Series No. III','Public Policy Masterclass Series No. II','Policy Writing & Legislative Drafting Workshop','Inaugural PPPSK Public Policy Masterclass','International Conference on Public Policy and Innovation (ICPPI-2027)','Professional Certificate in Public Policy Analysis','Certificate in Public Policy Practice'];
const subThemes=['Public Policy, Governance & Institutional Transformation','Research, Knowledge Systems & Evidence-Informed Decision Making','Digital Transformation, Artificial Intelligence & Future Governance','Climate Action, Sustainability & Resilient Development','Leadership, Ethics & Public Value','Innovation, Technology Transfer & Commercialization','Entrepreneurship & Inclusive Economic Development','International Cooperation & Strategic Partnerships'];
const highlights=['International keynote speakers','Research paper presentations','Policy dialogue forums','Innovation and technology showcases','Networking and partnership sessions','Youth leadership engagement','Publication opportunities for accepted papers'];
const attend=['Engage with leading policymakers and governance experts from around the world.','Present research and innovative solutions addressing today\'s public policy challenges.','Connect with academia, government, development partners, and the private sector.','Explore emerging trends in digital governance, artificial intelligence, climate action, and institutional transformation.','Build strategic partnerships that translate ideas into measurable public impact.'];
function ConfigPage(){
 const off=(t:string)=><button type="submit" className="ap-primary" disabled title="Requires the PPPSK data service">{t}</button>;
 return <div className="ppsk-page"><header className="ppsk-head"><h2>Configuration</h2><p className="ap-muted">Global settings for this conference cycle. Changes take effect immediately.</p></header>
  <form className="ppsk-form" onSubmit={e=>e.preventDefault()}>
   <label><span className="ap-label">CONFERENCE NAME</span><input defaultValue="International Conference on Public Policy and Innovation"/></label>
   <label><span className="ap-label">THEME</span><input defaultValue="Transforming Governance through Innovation, Evidence, and Inclusive Policy Practice"/></label>
   <label><span className="ap-label">VENUE</span><input defaultValue="KICC & Serena Hotel, Nairobi-Kenya"/></label>
   <label><span className="ap-label">START DATE</span><input type="date" defaultValue="2027-05-17"/></label>
   <label><span className="ap-label">END DATE</span><input type="date" defaultValue="2027-05-21"/></label>
   <label><span className="ap-label">HERO IMAGE</span><input type="file" disabled/><small className="ap-muted">Full-width banner on the public page. Saves immediately on upload.</small></label>
   <label><span className="ap-label">CONFERENCE IMAGES</span><small className="ap-muted">Photos shown in the public page. Saves immediately on upload.</small><button type="button" className="ap-secondary" disabled>Add Image</button></label>
   <div className="ppsk-form-actions">{off('Save Identity')}</div></form>
  <form className="ppsk-form" onSubmit={e=>e.preventDefault()}><p className="ap-label">CONCEPT NOTE</p><p className="ap-muted">Displayed summary on the public conference page.</p>
   <div className="ap-filters" aria-label="Formatting">{['B','I','H2','H3','• List','1. List','Clear'].map(b=><button key={b} type="button" disabled>{b}</button>)}</div>
   <div className="ppsk-note" role="note"><p><em>We invite submissions of original research papers, abstracts, and policy briefs…</em></p>
    <h3>International Conference on Public Policy &amp; Innovation (ICPPI 2027)</h3><h4>Transforming Governance through Innovation, Evidence, and Inclusive Policy Practice</h4>
    <p>The International Conference on Public Policy &amp; Innovation (ICPPI 2027) is a premier global platform that brings together policymakers, government institutions, academia, researchers, innovators, development partners, private sector leaders, and emerging professionals to explore practical solutions for the future of governance.</p>
    <p>Hosted in Nairobi, Kenya, the conference will foster meaningful dialogue, showcase innovative ideas, promote evidence-informed policymaking, and strengthen strategic partnerships that drive sustainable development across Africa and beyond. Whether you are a policymaker, researcher, practitioner, entrepreneur, student, or development partner, ICPPI 2027 offers a unique opportunity to exchange knowledge, present research, build networks, and contribute to shaping more resilient, inclusive, and future-ready public institutions.</p>
    <h4>Why Attend ICPPI 2027?</h4><ul>{attend.map(x=><li key={x}>{x}</li>)}</ul>
    <h4>Conference Highlights</h4><ul>{highlights.map(x=><li key={x}>{'=> '+x}</li>)}</ul>
    <p><strong>Conference Theme:</strong> Transforming Governance through Innovation, Evidence, and Inclusive Policy Practice</p>
    <h4>Selected Sub-Themes</h4><ul>{subThemes.map(x=><li key={x}>{x}</li>)}</ul><p>View all conference tracks in the Conference Brief.</p>
    <h4>Call for Papers</h4><p>Researchers, practitioners, policymakers, innovators, and emerging scholars are invited to submit original research papers, policy papers, case studies, and implementation experiences aligned with the conference theme and sub-themes. Accepted papers will be considered for publication in the official Conference Proceedings, Policy Brief Series, Knowledge and Learning Products, and selected journal publication opportunities.</p>
    <p>Abstract Deadline: To be announced</p><p>Conference Dates: 17 - 21 May 2027</p>
    <h4>Be Part of the Conversation</h4><p>Join a diverse community of leaders, researchers, innovators, and practitioners committed to transforming governance through evidence, collaboration, and innovation. Whether you are attending as a delegate, presenting your research, exhibiting innovative solutions, or partnering with the conference, ICPPI 2027 provides a platform to influence policy, inspire change, and contribute to a more inclusive and sustainable future.</p>
    <p>Download the Conference Brief · Submit Your Paper · Register as a Delegate · Become a Partner or Sponsor</p></div>
   <p className="ap-label">DOWNLOADABLE PDF</p><p className="ap-muted">Shown as a download link alongside the concept note. Saves immediately on upload.</p><p><a href="/conference">View current PDF</a> <button type="button" className="ap-secondary" disabled>Replace</button></p>
   <p className="ap-label">CONFERENCE DOCUMENTS</p><p className="ap-muted">PDFs and resources linked from the conference page.</p><button type="button" className="ap-secondary" disabled>Add Document</button><p className="ap-muted">No documents yet, click to add</p>
   <div className="ppsk-form-actions">{off('Save Content')}</div></form>
  <form className="ppsk-form" onSubmit={e=>e.preventDefault()}><p className="ap-label">SUBMISSIONS</p><p className="ap-muted">Controls the public submission window and fee requirements.</p>
   <label><span className="ap-label">OPENS AT</span><input type="datetime-local"/><small className="ap-muted">Schedules the toggle below to auto-open at this date, only takes effect if the toggle is currently off.</small></label>
   <label className="ppsk-check"><input type="checkbox"/> Accept submissions</label><small className="ap-muted">This is the live gate, the API blocks or allows submissions based on this toggle alone.</small>
   <label><span className="ap-label">SUBMISSION DEADLINE</span><input type="datetime-local"/><small className="ap-muted">Leave blank to show “To be announced” on the landing page.</small></label>
   <p className="ap-label">REQUIRE REVIEW FEE</p><p className="ap-muted">Authors must pay before entering review.</p>
   <label><span className="ap-label">KES</span><input type="number" defaultValue="2500.00"/></label><label><span className="ap-label">USD</span><input type="number" defaultValue="20.00"/></label>
   <div className="ppsk-form-actions">{off('Save Submissions')}</div></form>
  <form className="ppsk-form" onSubmit={e=>e.preventDefault()}><p className="ap-label">REVIEW ROUNDS &amp; EVENT</p><p className="ap-muted">Set at the start of the review cycle. Rarely changed.</p>
   <label><span className="ap-label">REVIEWERS PER ROUND</span><input type="number" defaultValue="2"/><small className="ap-muted">Shown as a guideline when assigning reviewers, not a hard limit.</small></label>
   <p className="ap-label">SCORING RUBRIC</p><p className="ap-muted">Rubric criteria are not yet defined. Reviewers submit comments and a recommendation (ADVANCE / REVISE / REJECT). Contact the technical team to configure scoring criteria.</p>
   <label><span className="ap-label">LINKED EVENT</span><small className="ap-muted">Finalists automatically receive a Presenter ticket for this event.</small><select defaultValue=""><option value="">, No linked event, </option>{linkedEvents.map((e,i)=><option key={i}>{e}</option>)}</select><small className="ap-muted">Leave unset if no event is linked yet.</small></label>
   <div className="ppsk-form-actions">{off('Save Review & Event')}</div></form>
  <p className="ap-muted">Last updated 22 November 2026</p></div>;
}
export function PppskPage({path,values={}}:{path:string;values?:Record<string,string|number>}){
 const s=specs[path];const [tab,setTab]=useState(s?.tabs?.[0]??'');
 if(!s)return null;
 if(path==='/admin/conference/categories')return <CategoriesPage/>;
 if(path==='/admin/conference/config')return <ConfigPage/>;
 const live=Object.keys(values).length>0;
 return <div className="ppsk-page">
  {s.back&&<Link prefetch={false} className="ppsk-back" href={s.back.href}>{s.back.label}</Link>}
  {(s.eyebrow||s.heading)&&<header className="ppsk-head">{s.eyebrow&&<p className="ap-label">{s.eyebrow}</p>}{s.heading&&<h2>{s.heading}</h2>}{s.sub&&<p className="ap-label">{s.sub}</p>}{s.intro&&<p className="ap-muted">{s.intro}</p>}</header>}
  {s.links&&<div className="ppsk-links">{s.links.map(l=><Link prefetch={false} key={l.href} href={l.href} className="ap-secondary">{l.title}</Link>)}</div>}
  {s.warning&&<div className="ppsk-warning" role="note"><strong>{s.warning.title}</strong><p>{s.warning.text}</p></div>}
  {s.note&&<div className="ppsk-note" role="note"><strong>NOTE</strong><p>{s.note}</p></div>}
  {s.action&&(s.action.href?<Link prefetch={false} href={s.action.href} className="ap-primary ppsk-action">{s.action.label}</Link>:<button type="button" className="ap-primary ppsk-action" disabled title="Requires the PPPSK data service">{s.action.label}</button>)}
  {s.tiles?.map(g=><section key={g.title} className="ppsk-group">{g.title&&<p className="ap-label">{g.title}</p>}<div className="ap-metrics">{g.items.map(t=>{const inner=<><span className="ap-label">{t.label}</span><strong className="ap-metric-number"><span className="ap-metric-value">{t.key&&values[t.key]!==undefined?values[t.key]:t.value??'-'}</span></strong>{t.caption&&<span className="ap-muted">{t.caption}</span>}</>;return t.href?<Link prefetch={false} className="ap-metric" key={t.label} href={t.href}>{inner}</Link>:<div className="ap-metric" key={t.label}>{inner}</div>;})}</div></section>)}
  {s.select&&<label className="ppsk-select"><span className="ap-label">{s.select.label}</span><select disabled>{s.select.options.map(o=><option key={o}>{o}</option>)}</select></label>}
  {s.tabs&&<div className="ap-filters" role="tablist" aria-label="Status filter">{s.tabs.map(t=><button type="button" role="tab" key={t} aria-selected={tab===t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t.toUpperCase()}{s.parens?' ('+(s.counts?.[t]??0)+')':<> <span className="ppsk-count">{s.counts?.[t]??0}</span></>}</button>)}</div>}
  {s.form&&<form className="ppsk-form" onSubmit={e=>e.preventDefault()}>{s.form.title&&<p className="ap-label">{s.form.title.toUpperCase()}</p>}
   {s.form.fields.map(f=><label key={f.name}><span className="ap-label">{f.label}{f.required?' *':''}</span>{f.type==='textarea'?<textarea name={f.name} rows={5}/>:f.type==='select'?<select name={f.name} required={f.required}>{f.options?.map(o=><option key={o}>{o}</option>)}</select>:<input name={f.name} defaultValue={f.value} type={f.type??'text'} required={f.required} maxLength={f.max}/>}{f.hint&&<small className="ap-muted">{f.hint}</small>}</label>)}
   {s.form.extra?.map(x=><label key={x} className="ppsk-check"><input type="checkbox" defaultChecked={x==='Active'}/> {x}</label>)}
   <div className="ppsk-form-actions"><button type="submit" className="ap-primary" disabled title="Requires the PPPSK data service">{s.form.submit}</button>{s.form.cancel&&<Link prefetch={false} className="ap-secondary" href={s.form.cancel}>Cancel</Link>}</div>
   {s.form.footer&&<p className="ap-muted">{s.form.footer}</p>}</form>}
  {s.rows&&<ul className="ppsk-rows">{s.rows.map(r=><li key={r.title}><span>{r.title}</span><span className="ap-status ap-status-paid">ACTIVE</span></li>)}</ul>}
  {s.table&&<div className="ap-invoice-table-wrap"><table className="ap-invoice-table"><thead><tr>{s.table.map((h,i)=><th key={h+i}>{h.toUpperCase()}</th>)}</tr></thead><tbody>{s.data?.map((r,i)=><tr key={i}>{r.map((c,j)=><td key={j}>{c}</td>)}</tr>)}{s.docs?.map(d=><tr key={d.href}><td>{d.name}</td><td>{d.category}</td><td>{d.order}</td><td>{d.added}</td><td><a className="ap-secondary" href={d.href} download>Download</a> <button type="button" className="ap-secondary" disabled>Edit</button> <button type="button" className="ap-secondary" disabled>Delete</button></td></tr>)}</tbody></table></div>}{s.table&&s.foot&&<p className="ap-muted">{s.foot.toUpperCase()}</p>}
  {s.cards&&<section className="ppsk-group">{s.cards.title&&<p className="ap-label">{s.cards.title}</p>}<div className="ap-quick-grid">{s.cards.items.map(c=><Link prefetch={false} className="ap-module-card ap-quick" href={c.href} key={c.href}><div><h3>{c.title}</h3><p>{c.text}</p></div></Link>)}</div></section>}
  {s.filter&&<label className="ppsk-select"><span className="ap-label">{s.filter.label}</span><select disabled><option>{s.filter.value}</option></select></label>}
  {s.comingSoon&&<div className="ap-empty" role="status"><p className="ap-label">COMING SOON</p><h3>{s.comingSoon.title}</h3><p>{s.comingSoon.text}</p></div>}
  {s.empty&&!s.data&&!s.comingSoon&&!s.cards&&<div className="ap-empty" role="status"><h3>{s.empty.split(', ')[0]}</h3>{s.empty.includes(', ')&&<p>{s.empty.split(', ').slice(1).join(', ')}</p>}</div>}
  {!s.table&&s.foot&&<p className="ap-muted">{s.foot}</p>}
 </div>;
}

const submission={slug:'b3cb33d2-6844-4565-a36a-b207827ac4c8',kind:'PAPER',category:'Climate Action, Sustainability and Resilient Development',title:'public policy today',status:'Submitted',fee:'PAID',summary:'fhhhh yhhuh hyhuu ujjj',keywords:'devolutio',version:{n:1,note:'thanks',date:'7 Jul 2026',file:'PPPSK-INV-2026-000005.pdf'}};
export function ConferenceSubmissionsList(){
 const tabs:[string,number][]=[['All',1],['Submitted',1],['In Review',0],['Revision',0],['Advanced',0],['Finalist',0],['Rejected',0]];
 const [tab,setTab]=useState('All');const show=tab==='All'||tab==='Submitted';
 return <div className="ppsk-page"><header className="ppsk-head"><h2>Submissions</h2><p className="ap-muted">All paper submissions. Click a row to manage rounds, assign reviewers, and record outcomes.</p></header>
  <div className="ap-filters" role="tablist">{tabs.map(([t,n])=><button key={t} type="button" role="tab" aria-selected={tab===t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}<span className="ppsk-count">{n}</span></button>)}</div>
  <div className="ap-invoice-table-wrap"><table className="ap-invoice-table"><thead><tr>{['Title','Category','Type','Status','Fee','Submitted',''].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{show&&<tr><td><strong>{submission.title}</strong><br/><small className="ap-muted">{submission.summary}…</small></td><td>{submission.category}</td><td>Paper</td><td><span className="ap-status ap-status-issued">{submission.status}</span></td><td>Paid</td><td>{submission.version.date}</td><td><Link prefetch={false} href={'/admin/conference/submissions/'+submission.slug}>View →</Link></td></tr>}</tbody></table></div>
  <p className="ap-muted">Showing {show?1:0} of 1 submissions</p></div>;
}
export function ConferenceSubmissionDetail({slug}:{slug:string}){
 const [tab,setTab]=useState('details');
 if(slug!==submission.slug)return <div className="ppsk-page"><Link prefetch={false} className="ppsk-back" href="/admin/conference/submissions">← All Submissions</Link><div className="ap-empty" role="status"><h3>Submission not found</h3></div></div>;
 return <div className="ppsk-page"><Link prefetch={false} className="ppsk-back" href="/admin/conference/submissions">← All Submissions</Link>
  <header className="ppsk-head"><p className="ap-label">{submission.kind}·{submission.category}</p><h2>{submission.title}</h2><p><span className="ap-status ap-status-issued">{submission.status}</span> <span className="ap-status ap-status-paid">Fee: {submission.fee}</span></p></header>
  <div className="ap-filters" role="tablist">{['details','reviews','rounds'].map(t=><button key={t} type="button" role="tab" aria-selected={tab===t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</div>
  {tab==='details'&&<><section className="ppsk-group"><p className="ap-label">SUMMARY</p><p>{submission.summary}</p><p className="ap-muted">{submission.keywords}</p></section>
   <section className="ppsk-group"><p className="ap-label">VERSIONS ({1})</p><ul className="ppsk-rows"><li><span>v{submission.version.n} · {submission.version.note}</span><span>{submission.version.date} · {submission.version.file}</span></li></ul></section></>}
  {tab==='reviews'&&<div className="ap-empty" role="status"><h3>No reviews yet.</h3></div>}
  {tab==='rounds'&&<><form className="ppsk-form" onSubmit={e=>e.preventDefault()}><p className="ap-label">OPEN NEW REVIEW ROUND</p><button type="submit" className="ap-primary" disabled title="Requires the PPPSK data service">Open Round</button></form><div className="ap-empty" role="status"><h3>No rounds yet. Open the first round above.</h3></div></>}
 </div>;
}
