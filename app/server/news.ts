import {authConfig} from './auth-config';
export type NewsItem={id:string;title:string;body:string;published_at:string|null};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Anonymous read of published articles only; RLS (ppps_news_public_read) enforces status='published'.
async function rest(query:string):Promise<NewsItem[]|null>{
 try{const {url,key}=authConfig();const r=await fetch(url+'/rest/v1/ppps_news?'+query,{headers:{apikey:key},cache:'no-store',signal:AbortSignal.timeout(10000)});if(!r.ok)return null;const rows=await r.json();return Array.isArray(rows)?rows as NewsItem[]:null;}catch{return null;}
}
export async function publishedNews():Promise<NewsItem[]|null>{return rest('select=id,title,body,published_at&status=eq.published&order=published_at.desc.nullslast&limit=100');}
export async function publishedArticle(id:string):Promise<NewsItem|null>{if(!uuid.test(id))return null;const rows=await rest('select=id,title,body,published_at&status=eq.published&id=eq.'+id+'&limit=1');return rows?.[0]??null;}
export function newsDate(iso:string|null){return iso?new Date(iso).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'Africa/Nairobi'}):'';}
export function newsExcerpt(body:string,n=200){const t=body.replace(/\s+/g,' ').trim();return t.length>n?t.slice(0,n).replace(/\s+\S*$/,'')+'…':t;}
