import 'server-only';
import {headers} from 'next/headers';
// Per-process sliding-window limiter. It is a second layer behind Cloudflare/WAF rate limits:
// each server instance keeps its own counters, which is enough to blunt scripted floods.
const hits=new Map<string,number[]>();
let sweep=0;
export async function clientIp(){const h=await headers();return (h.get('cf-connecting-ip')||h.get('x-real-ip')||h.get('x-forwarded-for')?.split(',')[0]||'unknown').trim().slice(0,64);}
export function limitHit(key:string,limit:number,windowMs:number){
 const now=Date.now(),list=(hits.get(key)??[]).filter(t=>now-t<windowMs);
 const blocked=list.length>=limit;if(!blocked)list.push(now);hits.set(key,list);
 if(++sweep%500===0)for(const [k,v] of hits)if(!v.length||now-v[v.length-1]>3600000)hits.delete(k);
 return blocked;
}
/** True when this client has exceeded `limit` calls of `scope` within `windowSec` seconds. */
export async function rateLimited(scope:string,limit:number,windowSec:number){return limitHit(scope+':'+await clientIp(),limit,windowSec*1000);}
export function requestIp(req:Request){return (req.headers.get('cf-connecting-ip')||req.headers.get('x-real-ip')||req.headers.get('x-forwarded-for')?.split(',')[0]||'unknown').trim().slice(0,64);}
