import {authConfig} from './auth-config';
// Anonymous reads of public content. RLS limits what is returned (published issues only; gallery photos are public by design).
async function rest<T>(table:string,query:string):Promise<T[]|null>{
 try{const {url,key}=authConfig();const r=await fetch(url+'/rest/v1/'+table+'?'+query,{headers:{apikey:key},cache:'no-store',signal:AbortSignal.timeout(10000)});if(!r.ok)return null;const rows=await r.json();return Array.isArray(rows)?rows as T[]:null;}catch{return null;}
}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type GalleryPhoto={id:string;caption:string|null;category:string;image_url:string};
export type JournalIssue={id:string;title:string;body:string;published_at:string|null};
export async function galleryPhotos(){return rest<GalleryPhoto>('ppps_gallery','select=id,caption,category,image_url&order=created_at.desc&limit=200');}
export async function journalIssues(){return rest<JournalIssue>('ppps_journal_issues','select=id,title,body,published_at&status=eq.published&order=published_at.desc.nullslast&limit=100');}
export async function journalIssue(id:string){if(!uuid.test(id))return null;return (await rest<JournalIssue>('ppps_journal_issues','select=id,title,body,published_at&status=eq.published&id=eq.'+id+'&limit=1'))?.[0]??null;}
// Plain-text bodies: blank lines separate paragraphs; consecutive lines starting "- " become a list. Rendered as text, never HTML.
export function textBlocks(body:string){const out:{list:boolean;lines:string[]}[]=[];for(const chunk of body.replace(/\r/g,'').split(/\n\s*\n/)){const lines=chunk.split('\n').map(l=>l.trim()).filter(Boolean);if(!lines.length)continue;const head:string[]=[];let i=0;while(i<lines.length&&!lines[i].startsWith('- '))head.push(lines[i++]);if(head.length)out.push({list:false,lines:[head.join(' ')]});if(i<lines.length)out.push({list:true,lines:lines.slice(i).map(l=>l.replace(/^-\s+/,''))});}return out;}

// Training calendar: published sessions that have not ended yet, joined to their programme page and pillar by title.
export type OfferingRow={programme_title:string;starts_on:string;ends_on:string;mode:string;venue:string;fee_kes:number|null;fee_usd:number|null};
export type ProgrammeRow={slug:string;title:string;pillar:string};
export async function trainingCalendar(){
 const today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Nairobi'});
 const [offerings,programmes]=await Promise.all([
  rest<OfferingRow>('ppps_offerings','select=programme_title,starts_on,ends_on,mode,venue,fee_kes,fee_usd&status=eq.published&ends_on=gte.'+today+'&order=starts_on.asc&limit=500'),
  rest<ProgrammeRow>('ppps_programmes','select=slug,title,pillar&limit=200')]);
 if(offerings===null||programmes===null)return null;
 const byTitle=new Map(programmes.map(p=>[p.title,p]));
 return offerings.map(o=>({title:o.programme_title,slug:byTitle.get(o.programme_title)?.slug??null,pillar:byTitle.get(o.programme_title)?.pillar??'',mode:o.mode,starts_on:o.starts_on,ends_on:o.ends_on,venue:o.venue,fee_kes:o.fee_kes,fee_usd:o.fee_usd}));
}

import catalogue from '../public-catalogue.json';
export type AcademyProgramme={slug:string;title:string;pillar:string;mode:string;next:{starts_on:string;ends_on:string;venue:string}|null};
/** Every programme with its next upcoming published session (if any). */
export async function academyProgrammes(){
 const today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Nairobi'});
 const [programmes,offerings]=await Promise.all([
  rest<ProgrammeRow&{mode:string}>('ppps_programmes','select=slug,title,pillar,mode&order=title.asc&limit=200'),
  rest<OfferingRow>('ppps_offerings','select=programme_title,starts_on,ends_on,mode,venue,fee_kes,fee_usd&status=eq.published&ends_on=gte.'+today+'&order=starts_on.asc&limit=500')]);
 if(programmes===null)return catalogueProgrammes();
 const next=new Map<string,{starts_on:string;ends_on:string;venue:string}>();
 for(const o of offerings??[])if(!next.has(o.programme_title))next.set(o.programme_title,{starts_on:o.starts_on,ends_on:o.ends_on,venue:o.venue});
 return programmes.map(p=>({...p,next:next.get(p.title)??null})) as AcademyProgramme[];
}
// Fallback when the database cannot be reached: the programme list recovered from the original site (no session dates).
function catalogueProgrammes():AcademyProgramme[]{return catalogue.programmes.map(p=>({slug:p.slug,title:p.title,pillar:p.category,mode:'',next:null}));}

export type ProgrammeSession={source_id:string;starts_on:string;ends_on:string;mode:string;venue:string;fee_kes:number|null;fee_usd:number|null};
/** Upcoming published sessions of one programme (null if the database cannot be reached). */
export async function programmeSessions(title:string){
 const today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Nairobi'});
 return rest<ProgrammeSession>('ppps_offerings','select=source_id,starts_on,ends_on,mode,venue,fee_kes,fee_usd&status=eq.published&ends_on=gte.'+today+'&programme_title=eq.'+encodeURIComponent(title)+'&order=starts_on.asc&limit=50');
}

/** One published, upcoming session by id (used by the corporate booking page). */
export async function offeringById(id:string){
 if(!/^[0-9a-f-]{36}$/i.test(id))return null;
 const rows=await rest<ProgrammeSession&{programme_title:string}>('ppps_offerings','select=source_id,programme_title,starts_on,ends_on,mode,venue,fee_kes,fee_usd&status=eq.published&source_id=eq.'+id+'&limit=1');
 return rows?.[0]??null;
}

/** All upcoming published sessions (Apply Now page). */
export async function upcomingSessions(){
 const today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Nairobi'});
 return rest<ProgrammeSession&{programme_title:string}>('ppps_offerings','select=source_id,programme_title,starts_on,ends_on,mode,venue,fee_kes,fee_usd&status=eq.published&ends_on=gte.'+today+'&order=starts_on.asc&limit=100');
}

export type EventTicket={id:string;name:string;price_label:string|null;capacity:number|null;perks:string|null;price_kes:number|string|null;price_usd:number|string|null;position:number};
export type PublicEvent={source_id:string;title:string;status:string;starts_at:string|null;ends_at:string|null;venue:string|null;description:string|null;capacity:number|null;paid:boolean|null;cover_image_url?:string|null};
/** A published or closed event with its active ticket types, matched by catalogue slug (null when the database cannot be reached). */
export async function eventBySlug(slug:string){
 if(!/^[a-z0-9-]{3,120}$/.test(slug))return null;
 const ev=await rest<PublicEvent>('ppps_events','select=source_id,title,status,starts_at,ends_at,venue,description,capacity,paid,cover_image_url&slug=eq.'+encodeURIComponent('/'+slug)+'&limit=1');
 if(!ev?.[0])return null;
 const tickets=await rest<EventTicket>('ppps_event_ticket_types','select=id,name,price_label,capacity,perks,price_kes,price_usd,position&event_id=eq.'+ev[0].source_id+'&order=position.asc');
 return {event:ev[0],tickets:tickets??[]};
}
export async function ticketById(id:string){
 if(!/^[0-9a-f-]{36}$/i.test(id))return null;
 const t=await rest<EventTicket&{event_id:string}>('ppps_event_ticket_types','select=id,name,price_label,capacity,perks,price_kes,price_usd,position,event_id&id=eq.'+id+'&limit=1');
 if(!t?.[0])return null;
 const ev=await rest<{title:string;starts_at:string|null;venue:string|null}>('ppps_events','select=title,starts_at,venue&source_id=eq.'+t[0].event_id+'&limit=1');
 return ev?.[0]?{ticket:t[0],event:ev[0]}:null;
}

export type ListedEvent={slug:string;title:string;status:string;starts_at:string|null;ends_at:string|null;venue:string|null;capacity:number|null;paid:boolean|null;cover_image_url:string|null;past:boolean};
/** Published and closed events for the public Events list (null when the database cannot be reached). Cancelled events are left out. */
export async function listedEvents():Promise<ListedEvent[]|null>{
 const rows=await rest<Omit<ListedEvent,'past'>>('ppps_events','select=slug,title,status,starts_at,ends_at,venue,capacity,paid,cover_image_url&status=in.(published,closed)&order=starts_at.asc&limit=200');
 if(!rows)return null;
 const today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Nairobi'});
 return rows.filter(r=>r.slug&&r.starts_at).map(r=>({...r,slug:r.slug.replace(/^\//,''),past:(r.ends_at??r.starts_at!).slice(0,10)<today}));
}

export type EventSeats={capacity:number|null;taken:number;tickets:Record<string,number>};
/** Seats taken for an event (registrations plus imported legacy registrations); null when unavailable. */
export async function eventSeats(eventId:string):Promise<EventSeats|null>{
 if(!uuid.test(eventId))return null;
 try{const {url,key}=authConfig();const r=await fetch(url+'/rest/v1/rpc/ppps_event_seats',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({p_event:eventId}),cache:'no-store',signal:AbortSignal.timeout(10000)});if(!r.ok)return null;const d=await r.json();return d&&typeof d==='object'&&typeof d.taken==='number'?d as EventSeats:null;}catch{return null;}
}
