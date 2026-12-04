import {createHash} from 'node:crypto';
import {originalDocumentRegistry} from '../../../server/original-document-registry.mjs';
import {NextResponse} from 'next/server';
import {currentSession,adminStorage,getInvoice,getRestoredRows,readReleasedPdf,releasedDocuments,releaseDocument} from '../../../server/session';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export const maxDuration=120;
const bucket='ppps-private-documents';
const digest=(v:Buffer|string)=>createHash('sha256').update(v).digest('hex');
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
type Match={serial:string;member_id:string|null;match_status:string};
function objectId(hex:string){return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20,32)].join('-');}
export async function GET(){const s=await currentSession();return s?.admin?reply({ok:true,version:'progress-v2'}):reply({error:'Sign in again as super admin'},403);}
export async function POST(req:Request){
 const s=await currentSession();if(!s?.admin)return reply({error:'Sign in as super admin'},403);
 if(req.headers.get('origin')!==new URL(req.url).origin)return reply({error:'Invalid origin'},403);
 const length=req.headers.get('content-length');if(length!==null&&(!Number.isFinite(Number(length))||Number(length)<=0||Number(length)>21*1024*1024))return reply({error:'File too large or invalid length'},413);
 let stage='reading PDF';
 try{
  let bytes:Buffer;
  if(req.headers.get('content-type')?.split(';')[0].trim()==='application/pdf'){
   if(!req.body)return reply({error:'Missing PDF body'},400);
   const reader=req.body.getReader(),chunks:Uint8Array[]=[];let size=0;try{for(;;){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>20*1024*1024){await reader.cancel();return reply({error:'File exceeds 20 MB'},413);}chunks.push(value);}}finally{reader.releaseLock();}bytes=Buffer.concat(chunks);
  }else{const form=await req.formData(),file=form.get('file');if(!(file instanceof File)||file.size<5||file.size>20*1024*1024)return reply({error:'Select an original PDF up to 20 MB'},400);bytes=Buffer.from(await file.arrayBuffer());}
  if(bytes.length<5)return reply({error:'Missing PDF content'},400);
  stage='validating original';if(bytes.subarray(0,5).toString()!=='%PDF-')return reply({error:'PDF required'},400);
  const entry=originalDocumentRegistry().get(digest(bytes));if(!entry)return reply({error:'Not one of the verified original PDFs'},400);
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
  if(!existing.ok){stage='writing private storage';const result=await adminStorage(s,'object/'+bucket+'/'+key.split('/').map(encodeURIComponent).join('/'),{method:'POST',headers:{'Content-Type':'application/pdf','x-upsert':'false'},body:new Uint8Array(bytes)});if(!result.ok)return reply({error:'Storage write failed (HTTP '+result.status+')'},502);}
  stage='verifying stored checksum';
  const stored=await readReleasedPdf(s,key);if(!stored.ok||digest(Buffer.from(await stored.arrayBuffer()))!==entry.sha256)return reply({error:'Stored original could not be verified'},502);
  let released=false;
  if(eligible&&kind){stage='checking document approval';const approved=await releasedDocuments(s,kind,kind==='invoice'?entry.identifier:undefined);if(approved===null)return reply({error:'File saved; release service unavailable'},502);
   released=approved.some(d=>d.object_key===key);if(!released&&!(kind==='invoice'&&approved.length))released=await releaseDocument(s,key);
  }
  return reply({ok:true,attached:prefix!=='review',released,review:!eligible||!released});
 }catch(error){console.warn('Original transfer failed',stage,error instanceof Error?error.name:'unknown');return reply({error:'Transfer failed while '+stage+'. Retry this original PDF.'},502);}
}
