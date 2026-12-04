import {createHash} from 'node:crypto';
import {NextResponse} from 'next/server';
import {currentSession,adminStorage,getInvoice,getRestoredRows,readReleasedPdf,releasedDocuments,releaseDocument} from '../../../server/session';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const manifestDigest='4d43f608927f59b74f67c1b1b85305168dcd92e61fb03199aba25e04577ab55c';
const bucket='ppps-private-documents';
const digest=(v:Buffer|string)=>createHash('sha256').update(v).digest('hex');
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
type Entry={path:string;identifier:string;sha256:string;bytes:number;status:string};
type Match={serial:string;member_id:string|null;match_status:string};
function objectId(hex:string){return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20,32)].join('-');}
export async function POST(req:Request){
 const s=await currentSession();if(!s?.admin)return reply({error:'Sign in as super admin'},403);
 if(req.headers.get('origin')!==new URL(req.url).origin)return reply({error:'Invalid origin'},403);
 const len=Number(req.headers.get('content-length'));if(!Number.isFinite(len)||len<=0||len>21*1024*1024)return reply({error:'File too large or missing length'},413);
 try{
  const form=await req.formData(),manifest=String(form.get('manifest')??''),path=String(form.get('path')??''),file=form.get('file');
  if(manifest.length>64000||digest(manifest)!==manifestDigest||!(file instanceof File))return reply({error:'Original archive manifest required'},400);
  const rows=JSON.parse(manifest) as Entry[];if(!Array.isArray(rows)||rows.length!==104)return reply({error:'Invalid archive'},400);
  const entry=rows.find(x=>x.path===path);if(!entry||file.size!==entry.bytes||file.size<5||file.size>20*1024*1024)return reply({error:'File does not match original archive'},400);
  const bytes=Buffer.from(await file.arrayBuffer());if(bytes.subarray(0,5).toString()!=='%PDF-'||digest(bytes)!==entry.sha256)return reply({error:'Original PDF checksum mismatch'},400);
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
  const existing=await readReleasedPdf(s,key);
  if(!existing.ok){const result=await adminStorage(s,'object/'+bucket+'/'+key.split('/').map(encodeURIComponent).join('/'),{method:'POST',headers:{'Content-Type':'application/pdf','x-upsert':'false'},body:new Uint8Array(bytes)});if(!result.ok)return reply({error:'Storage write failed'},502);}
  const stored=await readReleasedPdf(s,key);if(!stored.ok||digest(Buffer.from(await stored.arrayBuffer()))!==entry.sha256)return reply({error:'Stored original could not be verified'},502);
  let released=false;
  if(eligible&&kind){const approved=await releasedDocuments(s,kind,kind==='invoice'?entry.identifier:undefined);if(approved===null)return reply({error:'File saved; release service unavailable'},502);
   released=approved.some(d=>d.object_key===key);if(!released&&!(kind==='invoice'&&approved.length))released=await releaseDocument(s,key);
  }
  return reply({ok:true,attached:prefix!=='review',released,review:!eligible||!released});
 }catch{return reply({error:'Transfer could not be completed'},502);}
}
