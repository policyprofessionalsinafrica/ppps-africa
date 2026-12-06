'use server';
import {sanitizeRich} from '../server/rich-text';
import {currentSession,adminWrite,adminRead,adminStorage,adminStorageOrigin,adminRpc} from '../server/session';
import {revalidatePath} from 'next/cache';
import {randomUUID} from 'node:crypto';
export type SaveResult={ok:boolean;message:string};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const text=(f:FormData,k:string,max=500)=>String(f.get(k)??'').trim().slice(0,max);
const slugify=(v:string)=>v.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80);
const dt=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const day=/^\d{4}-\d{2}-\d{2}$/;
async function guard(){const s=await currentSession();return s?.admin?s:null;}
function done(r:{ok:boolean;error?:string},ok:string):SaveResult{if(r.ok){revalidatePath('/admin','layout');return {ok:true,message:ok};}return {ok:false,message:r.error??'Not saved.'};}

export async function saveEventAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const id=text(f,'id',40),title=text(f,'title',200),a=text(f,'starts_at',20),b=text(f,'ends_at',20),venue=text(f,'venue',200),description=sanitizeRich(String(f.get('description')??'').slice(0,40000)),paid=text(f,'pricing',20)==='Paid Event',cap=text(f,'capacity',9);
 if(title.length<3||!dt.test(a)||!dt.test(b)||b<a)return {ok:false,message:'Enter a title and valid start and end date and time (end after start).'};
 if(cap&&!/^\d{1,6}$/.test(cap))return {ok:false,message:'Capacity must be a whole number.'};
 if(!id&&!['Free Event','Paid Event'].includes(text(f,'pricing',20)))return {ok:false,message:'Choose Free Event or Paid Event.'};
 const row:Record<string,unknown>={title,starts_at:a,ends_at:b,starts_on:a.slice(0,10),venue,description:description||null,capacity:cap?Number(cap):null};
 if(id){if(!uuid.test(id))return {ok:false,message:'Invalid event.'};return done(await adminWrite(session,'ppps_events','PATCH','source_id=eq.'+id,row),'Event saved.');}
 const r=await adminWrite(session,'ppps_events','POST','',{...row,source_id:randomUUID(),paid,status:'draft',slug:'/'+slugify(title),list_order:0});
 return done(r,'Event created as Draft. Open it from All Events to manage it.');
}
export async function setEventStatusAction(id:string,status:string):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 if(!uuid.test(id)||!['draft','published','closed','cancelled'].includes(status))return {ok:false,message:'Invalid request.'};
 return done(await adminWrite(session,'ppps_events','PATCH','source_id=eq.'+id,{status}),'Event '+status+'.');
}
export async function updateProgrammeAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const slug=text(f,'slug',200),title=text(f,'title',250),pillar=text(f,'pillar',200),eligibility=text(f,'eligibility',100),certificate_title=text(f,'certificate_title',300),summary=text(f,'summary',2000);
 if(!/^[a-z0-9-]+$/.test(slug)||!title||!pillar||!eligibility)return {ok:false,message:'Title, pillar and eligibility are required.'};
 return done(await adminWrite(session,'ppps_programmes','PATCH','slug=eq.'+encodeURIComponent(slug),{title,pillar,eligibility,certificate_title:certificate_title||null,summary:summary||null}),'Programme saved.');
}
export async function updateOfferingAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const id=text(f,'id',40),a=text(f,'starts_on',12),b=text(f,'ends_on',12),mode=text(f,'mode',80),status=text(f,'status',20),venue=text(f,'venue',200),days=text(f,'session_days',300);
 const num=(k:string)=>{const v=text(f,k,12);return v===''?null:Number(v)};const usd=num('fee_usd'),kes=num('fee_kes'),cap=num('capacity');
 if(!uuid.test(id)||!day.test(a)||!day.test(b)||b<a||!mode||!['published','draft','closed','completed','cancelled'].includes(status))return {ok:false,message:'Check the dates, mode and status.'};
 for(const v of [usd,kes,cap])if(v!==null&&(!Number.isInteger(v)||v<0))return {ok:false,message:'Fees and capacity must be whole numbers.'};
 return done(await adminWrite(session,'ppps_offerings','PATCH','source_id=eq.'+id,{starts_on:a,ends_on:b,mode,status,venue:venue||null,session_days:days||null,fee_usd:usd,fee_kes:kes,capacity:cap}),'Offering saved.');
}
export async function setOfferingStatusAction(id:string,status:string):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 if(!uuid.test(id)||!['published','draft','closed','completed','cancelled'].includes(status))return {ok:false,message:'Invalid status.'};
 return done(await adminWrite(session,'ppps_offerings','PATCH','source_id=eq.'+id,{status}),'Status updated.');
}
export async function categoryAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const op=text(f,'op',10),id=text(f,'id',40),name=text(f,'name',50),active=f.get('active')==='on';
 if(op==='delete'){if(!uuid.test(id))return {ok:false,message:'Invalid category.'};return done(await adminWrite(session,'ppps_conference_categories','DELETE','id=eq.'+id),'Category deleted.');}
 if(op==='toggle'){if(!uuid.test(id))return {ok:false,message:'Invalid category.'};return done(await adminWrite(session,'ppps_conference_categories','PATCH','id=eq.'+id,{active:f.get('to')==='1'}),'Category updated.');}
 if(!name)return {ok:false,message:'Enter a category name.'};
 if(op==='edit'){if(!uuid.test(id))return {ok:false,message:'Invalid category.'};return done(await adminWrite(session,'ppps_conference_categories','PATCH','id=eq.'+id,{name:text(f,'name',200)}),'Category saved.');}
 return done(await adminWrite(session,'ppps_conference_categories','POST','',{name,slug:slugify(name)||randomUUID().slice(0,8),active,position:99}),'Category added.');
}
export async function agencyAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const op=text(f,'op',10),id=text(f,'id',40);
 if(op==='toggle'){if(!uuid.test(id))return {ok:false,message:'Invalid agency.'};return done(await adminWrite(session,'ppps_agencies','PATCH','id=eq.'+id,{active:f.get('to')==='1'}),'Agency updated.');}
 if(op==='delete'){if(!uuid.test(id))return {ok:false,message:'Invalid agency.'};
  const used=await adminRead(session,'ppps_promo_codes','select=id&agency_id=eq.'+id+'&limit=1');if(used&&used.length)return {ok:false,message:'This agency still has promo codes. Delete or move them first, or deactivate the agency instead.'};
  return done(await adminWrite(session,'ppps_agencies','DELETE','id=eq.'+id),'Agency deleted.');}
 if(op==='edit'){const n=text(f,'name',120),e=text(f,'email',200),ph=text(f,'phone',40);if(!uuid.test(id)||!n||e&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e))return {ok:false,message:'Enter a name and a valid email (optional).'};
  return done(await adminWrite(session,'ppps_agencies','PATCH','id=eq.'+id,{name:n,contact_email:e||null,contact_phone:ph||null}),'Agency saved.');}
 const name=text(f,'name',120),email=text(f,'email',200),phone=text(f,'phone',40);
 if(!name||email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return {ok:false,message:'Enter a name and a valid email (optional).'};
 return done(await adminWrite(session,'ppps_agencies','POST','',{name,contact_email:email||null,contact_phone:phone||null,active:f.get('active')==='on'}),'Agency added.');
}
export async function promoAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const op=text(f,'op',10),id=text(f,'id',40);
 if(op==='toggle'){if(!uuid.test(id))return {ok:false,message:'Invalid code.'};return done(await adminWrite(session,'ppps_promo_codes','PATCH','id=eq.'+id,{active:f.get('to')==='1'}),'Code updated.');}
 if(op==='delete'){if(!uuid.test(id))return {ok:false,message:'Invalid code.'};return done(await adminWrite(session,'ppps_promo_codes','DELETE','id=eq.'+id),'Code deleted.');}
 if(op==='edit'){const c=text(f,'code',40).toUpperCase(),a=text(f,'from',12),b=text(f,'until',12);if(!uuid.test(id)||!/^[A-Z0-9_-]{2,40}$/.test(c)||!day.test(a)||!day.test(b)||b<a)return {ok:false,message:'Enter a code (letters, numbers, - or _) and valid dates.'};return done(await adminWrite(session,'ppps_promo_codes','PATCH','id=eq.'+id,{code:c,valid_from:a,valid_until:b}),'Code saved.');}
 const agency=text(f,'agency',40),code=text(f,'code',40).toUpperCase(),from=text(f,'from',12),until=text(f,'until',12);
 if(!uuid.test(agency)||!/^[A-Z0-9_-]{2,40}$/.test(code)||!day.test(from)||!day.test(until)||until<from)return {ok:false,message:'Choose an agency, a code (letters, numbers, - or _) and valid dates.'};
 return done(await adminWrite(session,'ppps_promo_codes','POST','',{agency_id:agency,code,valid_from:from,valid_until:until,active:f.get('active')==='on'}),'Code added.');
}
export async function createProgrammeAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const title=text(f,'title',250),pillar=text(f,'pillar',200),eligibility=text(f,'eligibility',100)||'Open';
 if(!title||!pillar)return {ok:false,message:'Title and pillar are required.'};
 return done(await adminWrite(session,'ppps_programmes','POST','',{slug:slugify(title),title,pillar,eligibility,mode:text(f,'mode',20)==='e_learning'?'e_learning':'physical_hybrid'}),'Programme created.');
}
export async function createOfferingAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const t=text(f,'programme',250),a=text(f,'starts_on',12),b=text(f,'ends_on',12),mode=text(f,'mode',80)||'Physical Training';
 if(!t||!day.test(a)||!day.test(b)||b<a)return {ok:false,message:'Choose a programme and valid dates.'};
 return done(await adminWrite(session,'ppps_offerings','POST','',{source_id:randomUUID(),programme_title:t,starts_on:a,ends_on:b,mode,status:'draft'}),'Offering created as Draft.');
}

export async function trainingAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const op=text(f,'op',10),id=text(f,'id',40);
 if(op==='delete'){if(!uuid.test(id))return {ok:false,message:'Invalid resource.'};
  const url=text(f,'url',500);const m=/\/ppps-training-resources\/([A-Za-z0-9._-]+)$/.exec(url);if(m)try{await adminStorage(session,'object/ppps-training-resources/'+m[1],{method:'DELETE'});}catch{}
  return done(await adminWrite(session,'ppps_training_resources','DELETE','id=eq.'+id),'Resource deleted.');}
 const name=text(f,'name',250),category=text(f,'category',100),order=Number(text(f,'order',6)||0);
 if(!name||!Number.isInteger(order))return {ok:false,message:'Enter a file name and a whole-number order.'};
 if(op==='edit'){if(!uuid.test(id))return {ok:false,message:'Invalid resource.'};return done(await adminWrite(session,'ppps_training_resources','PATCH','id=eq.'+id,{name,category:category||null,position:order}),'Resource saved.');}
 const file=f.get('file');if(!(file instanceof File)||!file.size)return {ok:false,message:'Choose a file to upload.'};
 if(file.size>25*1024*1024)return {ok:false,message:'File is larger than 25 MB.'};
 const ext=(file.name.split('.').pop()??'').toLowerCase();if(!['pdf','pptx','docx','xlsx','zip','png','jpg','jpeg'].includes(ext))return {ok:false,message:'Allowed files: PDF, PPTX, DOCX, XLSX, ZIP, PNG, JPG.'};
 const key=randomUUID()+'-'+(slugify(name)||'file')+'.'+ext;
 try{const up=await adminStorage(session,'object/ppps-training-resources/'+key,{method:'POST',headers:{'Content-Type':file.type||'application/octet-stream'},body:Buffer.from(await file.arrayBuffer())});if(!up.ok)return {ok:false,message:'Upload failed.'};}catch{return {ok:false,message:'Upload failed.'};}

 return done(await adminWrite(session,'ppps_training_resources','POST','',{name,category:category||null,position:order,file_url:adminStorageOrigin(session)+'/storage/v1/object/public/ppps-training-resources/'+key}),'Resource added.');
}
export async function refundAction(id:string,to:string):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 if(!uuid.test(id)||!['approved','declined','processed'].includes(to))return {ok:false,message:'Invalid request.'};
 const from=to==='processed'?'approved':'requested';
 return done(await adminWrite(session,'ppps_refunds','PATCH','id=eq.'+id+'&status=eq.'+from,{status:to,decided_at:new Date().toISOString()}),'Refund '+to+'.');
}
export async function nominationAction(id:string,to:string):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 if(!uuid.test(id)||!['under_review','awarded','declined'].includes(to))return {ok:false,message:'Invalid request.'};
 if(to==='awarded'){
  const r=await adminRpc(session,'ppps_admin_award_nomination',{p_id:id});
  if(!r.ok)return {ok:false,message:r.error??'The change was not saved.'};
  if(!r.data)return {ok:false,message:'Nothing was changed. Only nominations under review can be awarded.'};
  const m=r.data.member?String(r.data.member):null;
  return {ok:true,message:m?'Nomination awarded. '+m+' is now an Honorary member (lifetime), number '+String(r.data.membership_number)+'.':'Nomination awarded. No member record matches the nominee, so no tier was set. Add the nominee as a member to grant Honorary status.'};
 }
 const from=to==='under_review'?'submitted':'submitted,under_review';
 return done(await adminWrite(session,'ppps_nominations','PATCH','id=eq.'+id+'&status=in.('+from+')',{status:to,decided_at:new Date().toISOString()}),'Nomination '+to.replace('_',' ')+'.');
}

export async function cohortAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const op=text(f,'op',10),id=text(f,'id',40);
 if(op==='status'){if(!uuid.test(id)||!['active','closed'].includes(text(f,'to',10)))return {ok:false,message:'Invalid request.'};return done(await adminWrite(session,'ppps_cohorts','PATCH','id=eq.'+id,{status:text(f,'to',10)}),'Cohort updated.');}
 const name=text(f,'name',200),slots=Number(text(f,'slots',4)||3);
 if(!name||!Number.isInteger(slots)||slots<0)return {ok:false,message:'Enter a cohort name and slots per stage.'};
 return done(await adminWrite(session,'ppps_cohorts','POST','',{name,slots_per_stage:slots}),'Cohort created.');
}
export async function bookingAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const bop=text(f,'op',10),bid=text(f,'id',40);
 if(bop==='delete'){if(!uuid.test(bid))return {ok:false,message:'Invalid booking.'};return done(await adminWrite(session,'ppps_bookings','DELETE','id=eq.'+bid),'Booking deleted.');}
 if(bop==='edit'){const o=text(f,'organisation',200),n=Number(text(f,'seats',5));if(!uuid.test(bid)||!o||!Number.isInteger(n)||n<1||n>10000)return {ok:false,message:'Enter the organisation and a seat count.'};return done(await adminWrite(session,'ppps_bookings','PATCH','id=eq.'+bid,{organisation:o,seats:n}),'Booking saved.');}
 const org=text(f,'organisation',200),offering=text(f,'offering',250),seats=Number(text(f,'seats',5));
 if(!org||!offering||!Number.isInteger(seats)||seats<1||seats>10000)return {ok:false,message:'Enter the organisation, choose an offering and a seat count.'};
 return done(await adminWrite(session,'ppps_bookings','POST','',{organisation:org,offering_title:offering,seats}),'Booking created.');
}
export async function conferenceConfigAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const section=text(f,'section',12);const patch:Record<string,unknown>={};
 if(section==='identity'){const a=text(f,'start',12),b=text(f,'end',12);if(!text(f,'name',200)||!day.test(a)||!day.test(b)||b<a)return {ok:false,message:'Enter a name and valid dates (end on or after start).'};Object.assign(patch,{name:text(f,'name',200),theme:text(f,'theme',300),venue:text(f,'venue',200),start:a,end:b});}
 else if(section==='content'){patch.concept=text(f,'concept',20000);}
 else if(section==='submissions'){const kes=text(f,'fee_kes',12),usd=text(f,'fee_usd',12);if(!/^\d+(\.\d{1,2})?$/.test(kes)||!/^\d+(\.\d{1,2})?$/.test(usd))return {ok:false,message:'Fees must be valid amounts.'};Object.assign(patch,{accept:f.get('accept')==='on',opens_at:text(f,'opens_at',20),deadline:text(f,'deadline',20),fee_kes:kes,fee_usd:usd});}
 else if(section==='review'){const n=Number(text(f,'reviewers',3));if(!Number.isInteger(n)||n<1||n>20)return {ok:false,message:'Reviewers per round must be 1–20.'};Object.assign(patch,{reviewers:n,linked_event:text(f,'linked_event',250)});}
 else return {ok:false,message:'Invalid request.'};
 const cur=await adminRead(session,'ppps_conference_config','select=data&id=eq.1');
 const data={...(cur?.[0]?.data??{}),...patch};
 return done(await adminWrite(session,'ppps_conference_config','POST','on_conflict=id',{id:1,data,updated_at:new Date().toISOString()},'resolution=merge-duplicates'),'Saved.');
}

const kinds:Record<string,string>={news:'ppps_news',journal:'ppps_journal_issues',campaigns:'ppps_campaigns'};
export async function contentAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const table=kinds[text(f,'kind',12)];const op=text(f,'op',10),id=text(f,'id',40);if(!table)return {ok:false,message:'Invalid request.'};
 if(op==='delete'){if(!uuid.test(id))return {ok:false,message:'Invalid item.'};return done(await adminWrite(session,table,'DELETE','id=eq.'+id),'Deleted.');}
 if(op==='publish'||op==='unpublish'){if(!uuid.test(id))return {ok:false,message:'Invalid item.'};return done(await adminWrite(session,table,'PATCH','id=eq.'+id,op==='publish'?{status:'published',published_at:new Date().toISOString()}:{status:'draft',published_at:null}),op==='publish'?'Published.':'Moved back to draft.');}
 const title=text(f,'title',250),body=text(f,'body',50000);if(!title)return {ok:false,message:'Enter a title.'};
 if(op==='edit'){if(!uuid.test(id))return {ok:false,message:'Invalid item.'};return done(await adminWrite(session,table,'PATCH','id=eq.'+id,{title,body}),'Saved.');}
 return done(await adminWrite(session,table,'POST','',{title,body}),'Saved as draft.');
}
export async function galleryAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const op=text(f,'op',10),id=text(f,'id',40);
 if(op==='edit'){const c=text(f,'caption',300),cat=text(f,'category',20);if(!uuid.test(id)||!['events','partnerships','programs'].includes(cat))return {ok:false,message:'Choose a category.'};return done(await adminWrite(session,'ppps_gallery','PATCH','id=eq.'+id,{caption:c,category:cat}),'Photo saved.');}
 if(op==='delete'){if(!uuid.test(id))return {ok:false,message:'Invalid photo.'};const m=/\/ppps-gallery\/([A-Za-z0-9._-]+)$/.exec(text(f,'url',500));if(m)try{await adminStorage(session,'object/ppps-gallery/'+m[1],{method:'DELETE'});}catch{}return done(await adminWrite(session,'ppps_gallery','DELETE','id=eq.'+id),'Photo deleted.');}
 const file=f.get('file'),caption=text(f,'caption',300),category=text(f,'category',20);
 if(!(file instanceof File)||!file.size||!['events','partnerships','programs'].includes(category))return {ok:false,message:'Choose a photo and a category.'};
 if(file.size>8*1024*1024)return {ok:false,message:'Photo is larger than 8 MB.'};
 const ext=(file.name.split('.').pop()??'').toLowerCase();if(!['jpg','jpeg','png','webp'].includes(ext))return {ok:false,message:'Use a JPG, PNG or WEBP photo.'};
 const key=randomUUID()+'.'+ext;
 try{const up=await adminStorage(session,'object/ppps-gallery/'+key,{method:'POST',headers:{'Content-Type':file.type||'image/jpeg'},body:Buffer.from(await file.arrayBuffer())});if(!up.ok)return {ok:false,message:'Upload failed.'};}catch{return {ok:false,message:'Upload failed.'};}
 return done(await adminWrite(session,'ppps_gallery','POST','',{caption,category,image_url:adminStorageOrigin(session)+'/storage/v1/object/public/ppps-gallery/'+key}),'Photo uploaded.');
}
export async function orderAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const op=text(f,'op',10),id=text(f,'id',40);
 if(op==='pay'){
  if(!uuid.test(id))return {ok:false,message:'Invalid order.'};
  const kes=Number(text(f,'amount',14).replace(/,/g,'')),email=text(f,'email',200).toLowerCase(),method=text(f,'method',10),reference=text(f,'reference',160);
  if(!Number.isFinite(kes)||kes<=0||kes>100000000)return {ok:false,message:'Enter the amount paid in KES.'};
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return {ok:false,message:'Enter a valid billing email.'};
  if(!['bank','mpesa','card','other'].includes(method)||reference.length<3)return {ok:false,message:'Choose a payment method and enter the payment reference.'};
  const r=await adminRpc(session,'ppps_admin_pay_institutional_order',{p_order:id,p_amount_minor:Math.round(kes*100),p_email:email,p_method:method,p_reference:reference});
  if(!r.ok)return {ok:false,message:r.error??'The change was not saved.'};
  return {ok:true,message:'Order marked paid. Invoice '+String(r.data?.invoice)+', receipt '+String(r.data?.receipt)+'.'};
 }
 if(op==='delete'){if(!uuid.test(id))return {ok:false,message:'Invalid order.'};return done(await adminWrite(session,'ppps_institutional_orders','DELETE','id=eq.'+id+'&status=eq.unpaid'),'Order deleted.');}
 if(op==='edit'){const o=text(f,'organisation',200),n=Number(text(f,'seats',5));if(!uuid.test(id)||!o||!Number.isInteger(n)||n<1)return {ok:false,message:'Enter the organisation and a seat count.'};return done(await adminWrite(session,'ppps_institutional_orders','PATCH','id=eq.'+id+'&status=eq.unpaid',{organisation:o,seats:n}),'Order saved.');}
 const org=text(f,'organisation',200),ev=text(f,'event',250),seats=Number(text(f,'seats',5));
 if(!org||!ev||!Number.isInteger(seats)||seats<1)return {ok:false,message:'Enter the organisation, choose an event and a seat count.'};
 return done(await adminWrite(session,'ppps_institutional_orders','POST','',{organisation:org,event_title:ev,seats}),'Order created.');
}
export async function finaliseAttendanceAction(eventId:string):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 if(!uuid.test(eventId))return {ok:false,message:'Invalid event.'};
 const r=await adminRpc(session,'ppps_admin_finalise_attendance',{p_event:eventId});
 if(!r.ok)return {ok:false,message:r.error??'The change was not saved.'};
 return {ok:true,message:'Attendance finalised: '+String(r.data?.attended)+' attended, '+String(r.data?.no_show)+' no-show.'};
}

export async function reviewerAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const op=text(f,'op',10),id=text(f,'id',40),kind=text(f,'kind',10);
 if(op==='set'){const to=text(f,'to',10);if(!uuid.test(id)||!['approved','rejected','pending'].includes(to))return {ok:false,message:'Invalid request.'};return done(await adminWrite(session,'ppps_reviewers','PATCH','id=eq.'+id,{status:to}),'Updated.');}
 const name=text(f,'name',200),email=text(f,'email',200).toLowerCase();
 if(!['reviewer','judge'].includes(kind)||!name||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return {ok:false,message:'Enter a name and a valid email.'};
 return done(await adminWrite(session,'ppps_reviewers','POST','',{kind,name,email,status:f.get('approved')==='on'?'approved':'pending'}),'Added.');
}
export async function roundAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const op=text(f,'op',10),id=text(f,'id',40);
 const statusFor:Record<string,string>={advance:'advanced',revise:'revision',reject:'rejected'};
 if(op==='outcome'){const to=text(f,'to',10);if(!uuid.test(id)||!['advance','revise','reject'].includes(to))return {ok:false,message:'Invalid request.'};
  const w=await adminWrite(session,'ppps_review_rounds','PATCH','id=eq.'+id,{outcome:to,notes:text(f,'notes',2000)||null});if(!w.ok)return done(w,'');
  const rr=(await adminRead(session,'ppps_review_rounds','select=submission_id&id=eq.'+id)) as unknown as {submission_id:string|null}[]|null;const sid=rr?.[0]?.submission_id;
  if(sid)await adminWrite(session,'ppps_conference_submissions','PATCH','id=eq.'+sid,{status:statusFor[to]});
  return done(w,'Outcome recorded.');}
 if(op==='delete'){if(!uuid.test(id))return {ok:false,message:'Invalid round.'};return done(await adminWrite(session,'ppps_review_rounds','DELETE','id=eq.'+id+'&outcome=eq.open'),'Round deleted.');}
 if(op==='edit'){if(!uuid.test(id))return {ok:false,message:'Invalid round.'};return done(await adminWrite(session,'ppps_review_rounds','PATCH','id=eq.'+id+'&outcome=eq.open',{stage_name:text(f,'stage',120)||null}),'Round saved.');}
 if(op==='assign'){const rev=text(f,'reviewer',40);if(!uuid.test(id)||(rev&&!uuid.test(rev)))return {ok:false,message:'Invalid request.'};return done(await adminWrite(session,'ppps_review_rounds','PATCH','id=eq.'+id,{reviewer_id:rev||null}),rev?'Reviewer assigned.':'Reviewer removed.');}
 // open a round
 const sid=text(f,'submission',40),stage=text(f,'stage',120),rev=text(f,'reviewer',40);
 if(!uuid.test(sid)||rev&&!uuid.test(rev))return {ok:false,message:'Choose a submission.'};
 const sub=(await adminRead(session,'ppps_conference_submissions','select=title,status&id=eq.'+sid)) as unknown as {title:string;status:string}[]|null;if(!sub?.[0])return {ok:false,message:'Submission not found.'};
 const prev=(await adminRead(session,'ppps_review_rounds','select=round_no&submission_id=eq.'+sid+'&order=round_no.desc&limit=1')) as unknown as {round_no:number}[]|null;
 const w=await adminWrite(session,'ppps_review_rounds','POST','',{submission_slug:sid,submission_title:sub[0].title,submission_id:sid,stage_name:stage||null,round_no:(prev?.[0]?.round_no??0)+1,reviewer_id:rev||null});
 if(w.ok&&['submitted','revision'].includes(sub[0].status))await adminWrite(session,'ppps_conference_submissions','PATCH','id=eq.'+sid,{status:'in_review'});
 return done(w,'Review round opened.');
}
export async function teamAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const op=text(f,'op',10),id=text(f,'id',40);
 if(op==='remove'){if(!uuid.test(id))return {ok:false,message:'Invalid request.'};return done(await adminWrite(session,'ppps_editorial_team','DELETE','id=eq.'+id),'Removed.');}
 if(op==='edit'){const e=text(f,'email',200).toLowerCase();if(!uuid.test(id)||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e))return {ok:false,message:'Enter a valid email.'};return done(await adminWrite(session,'ppps_editorial_team','PATCH','id=eq.'+id,{email:e}),'Saved.');}
 const email=text(f,'email',200).toLowerCase();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return {ok:false,message:'Enter a valid email.'};
 return done(await adminWrite(session,'ppps_editorial_team','POST','',{email}),'Added to the editorial team.');
}

export async function programmeDocAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const slug=text(f,'slug',200),op=text(f,'op',10);if(!/^[a-z0-9-]+$/.test(slug))return {ok:false,message:'Invalid programme.'};
 const cur=(await adminRead(session,'ppps_programmes','select=documents&slug=eq.'+encodeURIComponent(slug))) as unknown as {documents:(string|{name:string;url?:string})[]|null}[]|null;
 if(!cur||!cur.length)return {ok:false,message:'Programme not found.'};
 const docs=(cur[0].documents??[]).map(d=>typeof d==='string'?{name:d}:d);
 if(op==='remove'){const i=Number(text(f,'index',4));if(!Number.isInteger(i)||i<0||i>=docs.length)return {ok:false,message:'Document not found.'};
  const url=docs[i].url??'';const m=/\/ppps-training-resources\/([A-Za-z0-9._-]+)$/.exec(url);if(m)try{await adminStorage(session,'object/ppps-training-resources/'+m[1],{method:'DELETE'});}catch{}
  docs.splice(i,1);return done(await adminWrite(session,'ppps_programmes','PATCH','slug=eq.'+encodeURIComponent(slug),{documents:docs}),'Document removed.');}
 const file=f.get('file');if(!(file instanceof File)||!file.size)return {ok:false,message:'Choose a file to upload.'};
 if(file.size>25*1024*1024)return {ok:false,message:'File is larger than 25 MB.'};
 const ext=(file.name.split('.').pop()??'').toLowerCase();if(!['pdf','pptx','docx','xlsx','zip','png','jpg','jpeg'].includes(ext))return {ok:false,message:'Allowed files: PDF, PPTX, DOCX, XLSX, ZIP, PNG, JPG.'};
 const name=(text(f,'name',250)||file.name.replace(/\.[^.]+$/,'')).toUpperCase();
 const key=randomUUID()+'-'+(slugify(name)||'file')+'.'+ext;
 try{const up=await adminStorage(session,'object/ppps-training-resources/'+key,{method:'POST',headers:{'Content-Type':file.type||'application/octet-stream'},body:Buffer.from(await file.arrayBuffer())});if(!up.ok)return {ok:false,message:'Upload failed.'};}catch{return {ok:false,message:'Upload failed.'};}
 docs.push({name,url:adminStorageOrigin(session)+'/storage/v1/object/public/ppps-training-resources/'+key});
 return done(await adminWrite(session,'ppps_programmes','PATCH','slug=eq.'+encodeURIComponent(slug),{documents:docs}),'Document uploaded.');
}

export async function cohortDetailAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const op=text(f,'op',12),cohort=text(f,'cohort',40),id=text(f,'id',40);if(!uuid.test(cohort))return {ok:false,message:'Invalid cohort.'};
 if(op==='edit'){const name=text(f,'name',200),slots=Number(text(f,'slots',4)),status=text(f,'status',10);if(!name||!Number.isInteger(slots)||slots<0||!['active','closed'].includes(status))return {ok:false,message:'Check the name, judges per stage and status.'};return done(await adminWrite(session,'ppps_cohorts','PATCH','id=eq.'+cohort,{name,slots_per_stage:slots,status}),'Cohort saved.');}
 if(op==='addcat'){const name=text(f,'name',200),slug=text(f,'slug',100)||slugify(name);if(!name||!/^[a-z0-9-]+$/.test(slug))return {ok:false,message:'Enter a name and a valid slug (lowercase letters, numbers, hyphens).'};return done(await adminWrite(session,'ppps_cohort_categories','POST','',{cohort_id:cohort,name,slug,position:99}),'Category added.');}
 if(op==='delcat'){if(!uuid.test(id))return {ok:false,message:'Invalid category.'};return done(await adminWrite(session,'ppps_cohort_categories','DELETE','id=eq.'+id+'&cohort_id=eq.'+cohort),'Category deleted.');}
 if(op==='openstage'){const name=text(f,'name',100);if(!name)return {ok:false,message:'Enter a stage name, e.g. Screening.'};return done(await adminWrite(session,'ppps_cohort_stages','POST','',{cohort_id:cohort,name}),'Stage opened.');}
 if(op==='closestage'){if(!uuid.test(id))return {ok:false,message:'Invalid stage.'};return done(await adminWrite(session,'ppps_cohort_stages','PATCH','id=eq.'+id+'&cohort_id=eq.'+cohort,{status:'closed'}),'Stage closed.');}
 return {ok:false,message:'Invalid request.'};
}

export async function offeringEventAction(id:string,op:'create'|'link'|'unlink',eventId?:string):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 if(!uuid.test(id))return {ok:false,message:'Invalid offering.'};
 if(op==='unlink')return done(await adminWrite(session,'ppps_offerings','PATCH','source_id=eq.'+id,{linked_event_id:null,linked_event:null}),'Event unlinked.');
 if(op==='link'){if(!eventId||!uuid.test(eventId))return {ok:false,message:'Choose an event.'};
  const ev=(await adminRead(session,'ppps_events','select=title&source_id=eq.'+eventId)) as unknown as {title:string}[]|null;if(!ev||!ev.length)return {ok:false,message:'Event not found.'};
  return done(await adminWrite(session,'ppps_offerings','PATCH','source_id=eq.'+id,{linked_event_id:eventId,linked_event:ev[0].title}),'Event linked.');}
 const off=(await adminRead(session,'ppps_offerings','select=programme_title,starts_on,ends_on,venue,fee_kes&source_id=eq.'+id)) as unknown as {programme_title:string;starts_on:string;ends_on:string;venue:string|null;fee_kes:number|null}[]|null;
 if(!off||!off.length)return {ok:false,message:'Offering not found.'};const o=off[0];const evId=randomUUID();
 const made=await adminWrite(session,'ppps_events','POST','',{source_id:evId,title:o.programme_title,starts_at:o.starts_on+'T09:00',ends_at:o.ends_on+'T17:00',starts_on:o.starts_on,venue:o.venue??'',description:null,capacity:null,paid:(o.fee_kes??0)>0,status:'draft',slug:'/'+slugify(o.programme_title)+'-'+o.starts_on,list_order:0});
 if(!made.ok)return done(made,'');
 return done(await adminWrite(session,'ppps_offerings','PATCH','source_id=eq.'+id,{linked_event_id:evId,linked_event:o.programme_title}),'Draft event created and linked.');
}

const imgExt=(file:File)=>{const e=(file.name.split('.').pop()??'').toLowerCase();return ['jpg','jpeg','png','webp'].includes(e)?e:'';};
export async function eventImageAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const op=text(f,'op',12),eventId=text(f,'event',40);if(!uuid.test(eventId))return {ok:false,message:'Invalid event.'};
 const stored=(url:string)=>/\/ppps-event-images\/([A-Za-z0-9._\/-]+)$/.exec(url);
 const rm=async(url:string)=>{const m=stored(url);if(m)try{await adminStorage(session,'object/ppps-event-images/'+m[1],{method:'DELETE'});}catch{}};
 if(op==='removecover'){const cur=(await adminRead(session,'ppps_events','select=cover_image_url&source_id=eq.'+eventId)) as unknown as {cover_image_url:string|null}[]|null;if(cur?.[0]?.cover_image_url)await rm(cur[0].cover_image_url);return done(await adminWrite(session,'ppps_events','PATCH','source_id=eq.'+eventId,{cover_image_url:null}),'Cover image removed.');}
 if(op==='delete'){const id=text(f,'id',40);if(!uuid.test(id))return {ok:false,message:'Invalid image.'};const cur=(await adminRead(session,'ppps_event_images','select=url&id=eq.'+id)) as unknown as {url:string}[]|null;if(cur?.[0]?.url)await rm(cur[0].url);return done(await adminWrite(session,'ppps_event_images','DELETE','id=eq.'+id),'Image deleted.');}
 const file=f.get('file');if(!(file instanceof File)||!file.size)return {ok:false,message:'Choose an image to upload.'};
 if(file.size>10*1024*1024)return {ok:false,message:'Image is larger than 10 MB.'};const ext=imgExt(file);if(!ext)return {ok:false,message:'Allowed images: JPEG, PNG, WEBP.'};
 const key=eventId+'/'+randomUUID()+'.'+ext;
 try{const up=await adminStorage(session,'object/ppps-event-images/'+key,{method:'POST',headers:{'Content-Type':file.type||'image/'+(ext==='jpg'?'jpeg':ext)},body:Buffer.from(await file.arrayBuffer())});if(!up.ok)return {ok:false,message:'Upload failed.'};}catch{return {ok:false,message:'Upload failed.'};}
 const url=adminStorageOrigin(session)+'/storage/v1/object/public/ppps-event-images/'+key;
 if(op==='cover'){const cur=(await adminRead(session,'ppps_events','select=cover_image_url&source_id=eq.'+eventId)) as unknown as {cover_image_url:string|null}[]|null;if(cur?.[0]?.cover_image_url)await rm(cur[0].cover_image_url);return done(await adminWrite(session,'ppps_events','PATCH','source_id=eq.'+eventId,{cover_image_url:url}),'Cover image updated.');}
 const caption=text(f,'caption',200),ord=text(f,'order',4);
 return done(await adminWrite(session,'ppps_event_images','POST','',{event_id:eventId,url,caption:caption||null,position:ord===''?0:Math.max(0,Number(ord)||0)}),'Image added.');
}
export async function ticketAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const op=text(f,'op',10),eventId=text(f,'event',40),id=text(f,'id',40);if(!uuid.test(eventId))return {ok:false,message:'Invalid event.'};
 if(op==='toggle'){if(!uuid.test(id))return {ok:false,message:'Invalid ticket type.'};const to=text(f,'to',10);if(!['active','inactive'].includes(to))return {ok:false,message:'Invalid status.'};return done(await adminWrite(session,'ppps_event_ticket_types','PATCH','id=eq.'+id,{status:to.toUpperCase()}),to==='active'?'Ticket type activated.':'Ticket type deactivated.');}
 const name=text(f,'name',120),perks=text(f,'perks',600),cap=text(f,'capacity',7),kes=text(f,'price_kes',12),usd=text(f,'price_usd',12);
 if(!name)return {ok:false,message:'Enter a ticket name.'};
 if(!/^\d{1,7}$/.test(cap))return {ok:false,message:'Capacity must be a whole number.'};
 for(const v of [kes,usd])if(v&&!/^\d{1,10}(\.\d{1,2})?$/.test(v))return {ok:false,message:'Prices must be numbers.'};
 const k=kes?Number(kes):null,u=usd?Number(usd):null;const fmt=(n:number)=>n.toLocaleString('en-US',{maximumFractionDigits:2});
 const label=[u!=null?'USD '+fmt(u):'',k!=null?'KES '+fmt(k):''].filter(Boolean).join(' / ')||'Free';
 const row={name,price_label:label,price_kes:k,price_usd:u,capacity:Number(cap),perks:perks||null};
 if(op==='edit'){if(!uuid.test(id))return {ok:false,message:'Invalid ticket type.'};return done(await adminWrite(session,'ppps_event_ticket_types','PATCH','id=eq.'+id,row),'Ticket type saved.');}
 const ex=(await adminRead(session,'ppps_event_ticket_types','select=position&event_id=eq.'+eventId+'&order=position.desc&limit=1')) as unknown as {position:number}[]|null;
 return done(await adminWrite(session,'ppps_event_ticket_types','POST','',{id:randomUUID(),event_id:eventId,position:(ex?.[0]?.position??0)+1,status:'ACTIVE',eligibility:'OPEN',...row}),'Ticket type added.');
}
export async function promoteWaitlistAction(sourceRow:number):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 if(!Number.isInteger(sourceRow)||sourceRow<0)return {ok:false,message:'Invalid registration.'};
 return done(await adminWrite(session,'ppps_event_registration_snapshot','PATCH','source_row=eq.'+sourceRow+'&status=like.waitlist*',{status:'confirmed'}),'Promoted to confirmed.');
}
export async function gateCheckAction(eventId:string,code:string):Promise<{ok:boolean;message:string;scanned?:number}>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const c=code.trim().slice(0,100);if(!uuid.test(eventId)||!c)return {ok:false,message:'Invalid code.'};
 const ev=(await adminRead(session,'ppps_events','select=title&source_id=eq.'+eventId)) as unknown as {title:string}[]|null;if(!ev?.length)return {ok:false,message:'Event not found.'};
 const n=Number(c.replace(/^.*[^0-9]/,''));if(!Number.isInteger(n))return {ok:false,message:'Not a valid ticket code.'};
 const reg=(await adminRead(session,'ppps_event_registration_snapshot','select=attendee,ticket,status,event_title&source_row=eq.'+n)) as unknown as {attendee:string;ticket:string;status:string;event_title:string}[]|null;
 const r=reg?.[0];if(!r||r.event_title!==ev[0].title)return {ok:false,message:'Ticket not found for this event.'};
 if(r.status!=='confirmed')return {ok:false,message:r.attendee+' — ticket is '+r.status+', not valid for entry.'};
 const w=await adminWrite(session,'ppps_gate_scans','POST','',{event_id:eventId,code:String(n)});
 if(!w.ok)return {ok:false,message:r.attendee+' — already scanned.'};
 const cnt=(await adminRead(session,'ppps_gate_scans','select=id&event_id=eq.'+eventId)) as unknown as unknown[]|null;
 return {ok:true,message:'Admitted: '+r.attendee+' ('+r.ticket+')',scanned:cnt?.length};
}

export async function submissionAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const op=text(f,'op',10),id=text(f,'id',40);if(!uuid.test(id))return {ok:false,message:'Invalid submission.'};
 if(op==='delete'){
  const rows=(await adminRead(session,'ppps_conference_submissions','select=title&id=eq.'+id)) as unknown as {title:string}[]|null;
  if(!rows?.[0])return {ok:false,message:'Submission not found.'};
  if(text(f,'confirm',300)!==rows[0].title)return {ok:false,message:'Type the exact submission title to confirm deletion.'};
  return done(await adminWrite(session,'ppps_conference_submissions','DELETE','id=eq.'+id),'Submission deleted along with its review rounds and versions.');}
 const title=text(f,'title',300),category=text(f,'category',200),summary=text(f,'summary',5000),status=text(f,'status',20),fee=text(f,'fee_status',10);
 const keywords=text(f,'keywords',500).split(',').map(x=>x.trim()).filter(Boolean).slice(0,15);
 if(!title||!category||!['submitted','in_review','revision','advanced','finalist','rejected'].includes(status)||!['paid','unpaid'].includes(fee))return {ok:false,message:'Enter a title and category, and choose a status and fee status.'};
 return done(await adminWrite(session,'ppps_conference_submissions','PATCH','id=eq.'+id,{title,category,summary,keywords,status,fee_status:fee}),'Submission saved.');
}
export async function reviewerEditAction(_s:SaveResult|null,f:FormData):Promise<SaveResult>{
 const session=await guard();if(!session)return {ok:false,message:'You are not authorized.'};
 const op=text(f,'op',10),id=text(f,'id',40);if(!uuid.test(id))return {ok:false,message:'Invalid request.'};
 if(op==='delete'){
  const used=await adminRead(session,'ppps_review_rounds','select=id&reviewer_id=eq.'+id+'&limit=1');if(used&&used.length)return {ok:false,message:'This person is assigned to review rounds. Reject them instead, or unassign them first.'};
  return done(await adminWrite(session,'ppps_reviewers','DELETE','id=eq.'+id),'Deleted.');}
 const name=text(f,'name',200),email=text(f,'email',200).toLowerCase();
 if(!name||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return {ok:false,message:'Enter a name and a valid email.'};
 return done(await adminWrite(session,'ppps_reviewers','PATCH','id=eq.'+id,{name,email}),'Saved.');
}
