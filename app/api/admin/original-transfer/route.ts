import {createHash} from 'node:crypto';
import {allowedTransferOrigin} from '../../../server/transfer-origin.mjs';
import {originalDocumentRegistry} from '../../../server/original-document-registry.mjs';
import {NextResponse} from 'next/server';
import {currentSession,adminStorage,adminStorageOrigin,getInvoice,getRestoredRows,readReleasedPdf,releasedDocuments,releaseDocument} from '../../../server/session';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export const maxDuration=120;
const bucket='ppps-private-documents';
const digest=(v:Buffer|string)=>createHash('sha256').update(v).digest('hex');
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
type Match={serial:string;member_id:string|null;match_status:string};
function objectId(hex:string){return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20,32)].join('-');}
export async function GET(){const s=await currentSession();return s?.admin?reply({ok:true,version:'direct-v3'}):reply({error:'Sign in again as super admin'},403);}
export async function POST(req:Request){
 const s=await currentSession();if(!s?.admin)return reply({error:'Sign in as super admin'},403);
 if(!allowedTransferOrigin(req.headers.get('origin'),req.url))return reply({error:'Invalid origin'},403);
 const length=req.headers.get('content-length');if(length!==null&&(!Number.isFinite(Number(length))||Number(length)<=0||Number(length)>8192))return reply({error:'Invalid transfer request size'},413);
 let stage='preparing private transfer';
 try{
  if(req.headers.get('content-type')?.split(';')[0].trim()!=='application/json')return reply({error:'Refresh to use the updated direct transfer'},415);
  const data=await req.json();
  if(!data||typeof data.hash!=='string'||! /^[0-9a-f]{64}$/.test(data.hash))return reply({error:'Invalid original checksum'},400);
  const entry=originalDocumentRegistry().get(data.hash);if(!entry)return reply({error:'Not one of the verified original PDFs'},400);
  if(data.action==='prepare'){
   if(!Number.isInteger(data.size)||data.size<5||data.size>20*1024*1024)return reply({error:'PDF must be 20 MB or smaller'},413);
   const uploadId=crypto.randomUUID(),staged='staging/'+s.user.id+'/'+uploadId+'.pdf';
   const path='object/upload/sign/'+bucket+'/'+staged;
   const signed=await adminStorage(s,path,{method:'POST',headers:{'Content-Type':'application/json','x-upsert':'false'},body:'{}'});
   if(!signed.ok)return reply({error:'Cannot authorize private upload (HTTP '+signed.status+')'},502);
   const value=await signed.json();if(typeof value.url!=='string'||!value.url.startsWith('/object/upload/sign/'))return reply({error:'Storage returned an invalid upload authorization'},502);
   const url=new URL(adminStorageOrigin(s)+'/storage/v1'+value.url);
   if(url.origin!==adminStorageOrigin(s)||url.pathname!=='/storage/v1/'+path||!url.searchParams.get('token'))return reply({error:'Storage returned an invalid upload path'},502);
   return reply({ok:true,uploadId,uploadUrl:url.toString()});
  }
  if(data.action!=='finish'||typeof data.uploadId!=='string'||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(data.uploadId))return reply({error:'Invalid transfer operation'},400);
  const staged='staging/'+s.user.id+'/'+data.uploadId+'.pdf';
  stage='verifying private staged PDF';
  const original=await readReleasedPdf(s,staged);
  if(!original.ok)return reply({error:'Uploaded PDF not found in private storage (HTTP '+original.status+')'},502);
  const bytes=Buffer.from(await original.arrayBuffer());
  if(bytes.length<5||bytes.length>20*1024*1024||bytes.subarray(0,5).toString()!=='%PDF-'||digest(bytes)!==entry.sha256)return reply({error:'Original PDF checksum mismatch; not attached'},400);
  stage='matching document';
  let prefix='review',eligible=false,kind:'invoice'|'certificate'|null=null;
  if((entry.status==='matched'||entry.status==='review_required')&&/^PPPSK-INV-[0-9]{4}-[0-9]+$/.test(entry.identifier)){
   const row=await getInvoice(s,entry.identifier);if(!row||row.status==='draft')return reply({error:'Original invoice record unavailable'},409);
   prefix='invoices/'+entry.identifier;eligible=entry.status==='matched';kind='invoice';
  }else if(entry.status==='member_match_required'&&/^CERT-[0-9]+-[0-9]{4}$/.test(entry.identifier)){
   const matches=await getRestoredRows<Match>(s,'ppps_certificate_attachment_map','select=serial,member_id,match_status&serial=eq.'+encodeURIComponent(entry.identifier)+'&limit=1');
   if(matches===null)return reply({error:'Certificate mapping service unavailable'},502);
   const match=matches[0];if(match?.match_status==='matched'&&match.member_id&&/^[0-9a-f-]{36}$/.test(match.member_id)){prefix='certificates/'+match.member_id;kind='certificate';eligible=true;}
  }
  const key=prefix+'/'+objectId(entry.sha256)+'.pdf';
  stage='checking existing storage object';
  const existing=await readReleasedPdf(s,key);
  if(!existing.ok){stage='copying verified PDF to its record';const result=await adminStorage(s,'object/copy',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({bucketId:bucket,sourceKey:staged,destinationKey:key})});if(!result.ok){const raced=await readReleasedPdf(s,key);if(!raced.ok)return reply({error:'Storage attachment failed (HTTP '+result.status+')'},502);}}else{await existing.body?.cancel();}
  stage='verifying stored checksum';
  const stored=await readReleasedPdf(s,key);if(!stored.ok||digest(Buffer.from(await stored.arrayBuffer()))!==entry.sha256)return reply({error:'Stored original could not be verified'},502);
  let released=false;
  if(eligible&&kind){stage='checking document approval';const approved=await releasedDocuments(s,kind,kind==='invoice'?entry.identifier:undefined);if(approved===null)return reply({error:'File saved; release service unavailable'},502);
   released=approved.some(d=>d.object_key===key);if(!released&&!(kind==='invoice'&&approved.length))released=await releaseDocument(s,key);
  }
  // Only delete the staging copy after the canonical object was read back and verified.
  // A cleanup failure never removes a verified canonical original.
  try{const cleanup=await adminStorage(s,'object/'+bucket+'/'+staged,{method:'DELETE'});if(!cleanup.ok)console.warn('Original staging cleanup failed',cleanup.status);}catch{console.warn('Original staging cleanup unavailable');}
  return reply({ok:true,attached:prefix!=='review',released,review:!eligible||!released});
 }catch(error){console.warn('Original transfer failed',stage,error instanceof Error?error.name:'unknown');return reply({error:'Transfer failed while '+stage+'. Retry this original PDF.'},502);}
}
