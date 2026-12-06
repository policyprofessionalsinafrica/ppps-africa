import {compressPdf} from '../../../server/compress';
import {sameSiteRequest} from '../../../server/site-origin.mjs';
import {NextResponse} from 'next/server';
import {currentSession,adminStorage,getRestoredRows,getInvoices} from '../../../server/session';
import type {MemberRecord} from '../../../server/restored-types';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const bucket='ppps-private-documents',uuid='[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const prefixPattern=new RegExp('^(?:review|invoices/PPPSK-INV-[0-9]{4}-[0-9]+|receipts/PPPSK-RCP-[0-9]{4}-[0-9]+|(?:certificates|certificate-drafts)/'+uuid+'|supporting/'+uuid+'/(?:cv|academic-[1-9][0-9]?)|templates/(?:associate|graduate|professional))$');
const objectPattern=new RegExp('^'+uuid+'[.]pdf$');
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const response=(data:unknown,status=200)=>NextResponse.json(data,{status,headers});
async function checkPrefix(session:NonNullable<Awaited<ReturnType<typeof currentSession>>>,prefix:string){if(!prefixPattern.test(prefix))return false;const [kind,id]=prefix.split('/');
 if(kind==='templates'||kind==='review')return true;
 if(kind==='certificates'||kind==='certificate-drafts'||kind==='supporting'){const rows=await getRestoredRows<MemberRecord>(session,'ppps_members','select=source_record_id&source_record_id=eq.'+encodeURIComponent(id)+'&limit=1');return rows?.length===1;}
 const rows=await getInvoices(session);return rows?.some(x=>kind==='invoices'?x.invoice_number===id:x.receipt_number===id)??false;
}
function objectPath(key:string){return key.split('/').map(encodeURIComponent).join('/');}
export async function GET(req:Request){const session=await currentSession();if(!session?.admin)return response({error:'Unauthorized'},403);
 const query=new URL(req.url).searchParams,key=query.get('key'),prefix=query.get('prefix');
 try{if(key){const parts=key.split('/'),file=parts.pop()??'',p=parts.join('/');if(!objectPattern.test(file)||!await checkPrefix(session,p))return response({error:'Not found'},404);const r=await adminStorage(session,'object/authenticated/'+bucket+'/'+objectPath(key));if(!r.ok)return response({error:'Not found'},404);return new Response(r.body,{headers:{...headers,'Content-Type':'application/pdf','Content-Disposition':(query.get('download')==='1'?'attachment':'inline')+'; filename="'+p.split('/').at(-1)+'-'+file+'"'}});}
 if(!prefix||!await checkPrefix(session,prefix))return response({error:'Not found'},404);
 const r=await adminStorage(session,'object/list/'+bucket,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefix,limit:100,offset:0,sortBy:{column:'created_at',order:'desc'}})});if(!r.ok)return response({error:'Storage unavailable'},502);const list=await r.json();const rows=Array.isArray(list)?list.filter(x=>typeof x.name==='string'&&objectPattern.test(x.name)).map(x=>({name:x.name,created_at:x.created_at})):[];return response({rows});
 }catch{return response({error:'Storage unavailable'},502);}
}
export async function POST(req:Request){const session=await currentSession();if(!session?.admin)return response({error:'Unauthorized'},403);
 if(!sameSiteRequest(req))return response({error:'Invalid origin'},403);
 const size=Number(req.headers.get('content-length'));if(!Number.isFinite(size)||size<=0||size>21*1024*1024)return response({error:'File too large'},413);
 try{const data=await req.formData(),prefix=String(data.get('prefix')??''),file=data.get('file');if(prefix==='review'||!await checkPrefix(session,prefix)||!(file instanceof File)||file.size<5||file.size>20*1024*1024)return response({error:'Invalid file'},400);
 const rawBytes=await file.arrayBuffer();if(new TextDecoder().decode(rawBytes.slice(0,5))!=='%PDF-')return response({error:'PDF required'},400);const bytes=await compressPdf(rawBytes);
 // Supporting-document slots are immutable after the first successful upload.
 let id=crypto.randomUUID();
 if(prefix.startsWith('supporting/')){
   const listResponse=await adminStorage(session,'object/list/'+bucket,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefix,limit:100,offset:0})});
   if(!listResponse.ok)return response({error:'Storage unavailable'},502);
   const list=await listResponse.json();
   if(!Array.isArray(list))return response({error:'Storage unavailable'},502);
   if(list.some(x=>typeof x.name==='string'&&objectPattern.test(x.name)))return response({error:'An original document is already stored for this slot'},409);
   // Stable per-slot object name prevents concurrent requests from creating duplicates.
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(prefix));
   const hex=Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,'0')).join('');
   id=(hex.slice(0,8)+'-'+hex.slice(8,12)+'-4'+hex.slice(13,16)+'-a'+hex.slice(17,20)+'-'+hex.slice(20,32)) as typeof id;
 }
 const key=prefix+'/'+id+'.pdf';const r=await adminStorage(session,'object/'+bucket+'/'+objectPath(key),{method:'POST',headers:{'Content-Type':'application/pdf','x-upsert':'false'},body:bytes});return r.ok?response({ok:true},201):r.status===409?response({error:'An original document is already stored'},409):response({error:'Storage unavailable'},502);
 }catch{return response({error:'Upload failed'},502);}
}
