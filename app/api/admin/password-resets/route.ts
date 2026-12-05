import {NextResponse} from 'next/server';
import {sameSiteRequest} from '../../../server/site-origin.mjs';
import {currentSession,getRestoredRows} from '../../../server/session';
import {sendAdminPasswordReset,resetDeliveryMode,type ResetResult} from '../../../server/password-reset';
import type {MemberRecord} from '../../../server/restored-types';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_PER_REQUEST=10;

export async function GET(){
 const session=await currentSession();if(!session?.admin)return reply({error:'Unauthorized'},403);
 return reply({mode:resetDeliveryMode(),batch:MAX_PER_REQUEST});
}

// POST {members:[source_record_id,…]} (up to 10 per request) → per-member delivery status.
// Emails go only to the address on the member record; link tokens never leave the server.
export async function POST(req:Request){
 const session=await currentSession();if(!session?.admin)return reply({error:'Unauthorized'},403);
 if(!sameSiteRequest(req))return reply({error:'Invalid origin'},403);
 const len=Number(req.headers.get('content-length'));if(!Number.isFinite(len)||len<=0||len>4096)return reply({error:'Invalid request size'},413);
 let ids:string[];
 try{const b=await req.json();ids=Array.isArray(b?.members)?[...new Set(b.members.filter((x:unknown):x is string=>typeof x==='string'&&uuid.test(x)))] as string[]:[];}
 catch{return reply({error:'Invalid request'},400);}
 if(!ids.length||ids.length>MAX_PER_REQUEST)return reply({error:'Select between 1 and '+MAX_PER_REQUEST+' members per request.'},400);
 const rows=await getRestoredRows<MemberRecord>(session,'ppps_members','select=source_record_id,full_name,email,archived_at&archived_at=is.null&source_record_id=in.('+ids.map(encodeURIComponent).join(',')+')&limit='+MAX_PER_REQUEST);
 if(!rows)return reply({error:'Member records unavailable'},502);
 const mode=resetDeliveryMode();const results:Record<string,ResetResult|'not_found'|'no_email'>={};
 for(const id of ids){
  const m=rows.find(r=>r.source_record_id===id);
  if(!m){results[id]='not_found';continue;}
  if(!m.email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email.trim())){results[id]='no_email';continue;}
  results[id]=await sendAdminPasswordReset(session,m.email,m.full_name??'');
  await new Promise(r=>setTimeout(r,mode==='direct'?550:1200)); // stay within the email provider's rate limit
 }
 const counts=Object.values(results).reduce<Record<string,number>>((a,s)=>({...a,[s]:(a[s]??0)+1}),{});
 console.info('[admin-password-reset]',{actor:session.user.id,mode,counts});
 return reply({mode,results});
}
