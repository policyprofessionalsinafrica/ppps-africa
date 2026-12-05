import {sameSiteRequest} from '../../../../server/site-origin.mjs';
import {NextResponse} from 'next/server';
import {currentSession,adminStorage,adminStorageOrigin,getRestoredRows} from '../../../../server/session';
import type {MemberProfile} from '../../../../server/restored-types';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const bucket='ppps-private-documents';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const slotPattern=/^(?:cv|academic-[1-9][0-9]?)$/;
const objectPattern=/^[0-9a-f-]{36}\.pdf$/;
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers});

// Same stable per-slot object name as POST /api/admin/documents, so a slot can only ever hold one original.
async function slotObjectId(prefix:string){
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(prefix));
 const hex=Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,'0')).join('');
 return hex.slice(0,8)+'-'+hex.slice(8,12)+'-4'+hex.slice(13,16)+'-a'+hex.slice(17,20)+'-'+hex.slice(20,32);
}

// Bulk import of supporting documents: authorizes a direct, private upload into a member's existing
// CV / academic slot. Large PDFs go straight to storage instead of through the app server.
export async function POST(req:Request){
 const s=await currentSession();if(!s?.admin)return reply({error:'Unauthorized'},403);
 if(!sameSiteRequest(req))return reply({error:'Invalid origin'},403);
 try{
  const b=await req.json();
  if(!b||b.action!=='prepare'||typeof b.member!=='string'||!uuid.test(b.member)||typeof b.slot!=='string'||!slotPattern.test(b.slot))return reply({error:'Invalid member or slot'},400);
  if(!Number.isInteger(b.size)||b.size<5||b.size>20*1024*1024)return reply({error:'PDF must be 20 MB or smaller'},413);
  const rows=await getRestoredRows<Pick<MemberProfile,'member_id'|'supporting_documents'>>(s,'ppps_member_profiles','select=member_id,supporting_documents&member_id=eq.'+encodeURIComponent(b.member)+'&limit=1');
  if(rows===null)return reply({error:'Member profiles unavailable'},502);
  const slot=rows[0]?.supporting_documents?.find(d=>d.slot===b.slot);
  if(!slot)return reply({error:'This member has no '+b.slot+' document slot'},404);
  const prefix='supporting/'+b.member+'/'+b.slot;
  const list=await adminStorage(s,'object/list/'+bucket,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefix,limit:100,offset:0})});
  if(!list.ok)return reply({error:'Storage unavailable'},502);
  const existing=await list.json();
  if(Array.isArray(existing)&&existing.some(x=>typeof x?.name==='string'&&objectPattern.test(x.name)))return reply({error:'Already uploaded',exists:true},409);
  const key=prefix+'/'+await slotObjectId(prefix)+'.pdf',path='object/upload/sign/'+bucket+'/'+key;
  const signed=await adminStorage(s,path,{method:'POST',headers:{'Content-Type':'application/json','x-upsert':'false'},body:'{}'});
  if(!signed.ok)return reply({error:'Cannot authorize private upload (HTTP '+signed.status+')'},502);
  const value=await signed.json();
  if(typeof value.url!=='string'||!value.url.startsWith('/object/upload/sign/'))return reply({error:'Storage returned an invalid upload authorization'},502);
  const url=new URL(adminStorageOrigin(s)+'/storage/v1'+value.url);
  if(url.origin!==adminStorageOrigin(s)||url.pathname!=='/storage/v1/'+path||!url.searchParams.get('token'))return reply({error:'Storage returned an invalid upload path'},502);
  return reply({ok:true,uploadUrl:url.toString(),label:slot.label});
 }catch{return reply({error:'Import request failed'},502);}
}
