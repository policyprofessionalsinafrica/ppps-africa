import {limitHit,requestIp} from '../../server/rate-limit';
import {NextResponse} from 'next/server';
import {allowedSiteOrigin,siteOrigin,validSiteSender} from '../../server/site-origin.mjs';
import {normalizedEmail,issueToken,readToken,emailDigest} from '../../server/newsletter-token.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const segment='4a1872d2-df49-4a3b-8291-9e566251943b';
const reply=(status:number,message:string,ok=false)=>NextResponse.json({ok,message},{status,headers:{'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}});
const recent=new Map<string,number>();let windowStart=0,requests=0;
function permit(digest:string,now:number){
 if(now-windowStart>=60000){windowStart=now;requests=0;}
 if(requests>=20)return false;
 for(const [key,until] of recent)if(until<=now)recent.delete(key);
 if(recent.has(digest)||recent.size>=5000)return false;
 requests++;recent.set(digest,now+86400000);return true;
}
async function call(key:string,path:string,method='GET',body?:unknown,idempotency?:string){
 const headers:Record<string,string>={Authorization:'Bearer '+key,'Content-Type':'application/json'};
 if(idempotency)headers['Idempotency-Key']=idempotency;
 return fetch('https://api.resend.com/'+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
}
export async function POST(req:Request){
 if(limitHit('newsletter:'+requestIp(req),5,600000))return NextResponse.json({ok:false,error:'Too many requests. Please wait a few minutes and try again.',message:'Too many requests. Please wait a few minutes and try again.'},{status:429,headers:{'Cache-Control':'private, no-store','Retry-After':'600'}});
 const origin=req.headers.get('origin'),local=process.env.CI==='true'&&process.env.PPPS_TEST_PREVIEW==='1'&&origin==='http://127.0.0.1:3100';
 if(!local&&!allowedSiteOrigin(origin))return reply(403,'Invalid subscription request.');
 if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length')??0)>4096)return reply(400,'Invalid subscription request.');
 const raw=await req.text();if(raw.length>4096)return reply(400,'Invalid subscription request.');
 let b;try{b=JSON.parse(raw);}catch{return reply(400,'Invalid subscription request.');}
 if(!b||typeof b!=='object')return reply(400,'Invalid subscription request.');
 const email=b.action==='request'?normalizedEmail(b.email):null;
 if(b.action==='request'&&(!email||b.consent!==true))return reply(400,'Enter a valid email and agree to receive the newsletter.');
 if(b.action!=='request'&&b.action!=='confirm')return reply(400,'Invalid subscription request.');
 // Explicit deployment gate; configure durable edge throttling before enabling public email requests.
 const key=process.env.RESEND_NEWSLETTER_API_KEY?.trim(),secret=process.env.PPPS_NEWSLETTER_SECRET?.trim(),from=process.env.PPPS_RESEND_FROM?.trim();
 if(process.env.PPPS_NEWSLETTER_ENABLED!=='1'||!key||!secret||secret.length<32||!from||!validSiteSender(from))return reply(503,'Newsletter subscriptions are not available yet. Please try again later.');
 try{
  if(b.action==='request'&&email){
   if(b.website)return reply(400,'Invalid subscription request.');
   const now=Date.now(),digest=emailDigest(email,secret);
   if(!permit(digest,now))return reply(429,'A subscription request was recently made. Check your email or try again later.');
   const token=issueToken(email,secret,now),url=siteOrigin()+'/newsletter#confirm='+token;
   const r=await call(key,'emails','POST',{from,to:[email],subject:'Confirm your PPPSK newsletter subscription',text:'You requested PPPSK newsletter updates. Confirm your email using this link (valid for 24 hours):\n\n'+url+'\n\nIf you did not request this, ignore this email. No subscription will be created without confirmation.'},'pppsk-newsletter/'+digest+'/'+Math.floor(now/86400000));
   if(!r.ok){if(r.status!==409)recent.delete(digest);return reply(502,'Unable to confirm the email request. Please try again later.');}
   return reply(200,'Check your inbox for a confirmation link. You will be subscribed only after confirming.',true);
  }
  const confirmed=readToken(b.token,secret);if(!confirmed)return reply(400,'This confirmation link is invalid or expired.');
  const contactPath='contacts/'+encodeURIComponent(confirmed);
  let existing=await call(key,contactPath);
  if(existing.status===404){
   const created=await call(key,'contacts','POST',{email:confirmed,segments:[{id:segment}]});
   if(created.ok)return reply(200,'Thank you! You are subscribed to the PPPSK newsletter.',true);
   // A concurrent request may have created the contact; re-read without overwriting opt-outs.
   existing=await call(key,contactPath);
  }
  if(!existing.ok)return reply(502,'Subscription could not be confirmed. Please try again later.');
  const contact=await existing.json();
  if(contact.unsubscribed!==false)return reply(409,'This address has opted out or is unavailable. Contact PPPSK to manage your preferences.');
  const joined=await call(key,contactPath+'/segments/'+segment,'POST');
  if(!joined.ok){
   const list=await call(key,contactPath+'/segments');
   const data=list.ok?await list.json():null;
   if(!Array.isArray(data?.data)||!data.data.some((x:{id?:string})=>x.id===segment))return reply(502,'Subscription could not be confirmed. Please try again later.');
  }
  return reply(200,'Thank you! You are subscribed to the PPPSK newsletter.',true);
 }catch{return reply(502,'Newsletter service is temporarily unavailable. Please try again later.');}
}
