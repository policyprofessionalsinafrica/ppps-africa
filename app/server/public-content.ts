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
