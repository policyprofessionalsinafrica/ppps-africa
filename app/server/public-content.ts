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
