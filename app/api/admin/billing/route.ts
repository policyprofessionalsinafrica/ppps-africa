import {sameSiteRequest} from '../../../server/site-origin.mjs';
import {NextResponse} from 'next/server';
import {currentSession,adminStorage,billingAdminRpc,type Session} from '../../../server/session';
import {originalDocumentRegistry} from '../../../server/original-document-registry.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=120;
const bucket='ppps-private-documents';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const invoicePattern=/^PPPSK-INV-[0-9]{4}-[0-9]+$/;
const docPattern=/^(?:(?:invoices\/PPPSK-INV|receipts\/PPPSK-RCP)-[0-9]{4}-[0-9]+|(?:certificates|certificate-drafts)\/[0-9a-f-]{36})\/[0-9a-f-]{36}\.pdf$/;
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
type Result={deleted:number;pending:string[]};
async function clean(session:Session,keys:string[]){
 const list=[...new Set(keys)].filter(x=>docPattern.test(x));
 for(let i=0;i<list.length;i+=20){const group=list.slice(i,i+20);await Promise.allSettled(group.map(key=>adminStorage(session,'object/'+bucket+'/'+key.split('/').map(encodeURIComponent).join('/'),{method:'DELETE',signal:AbortSignal.timeout(15000)})));}
 if(list.length)await billingAdminRpc<number>(session,'ppps_finish_document_cleanup',{p_keys:list});
 const remaining=await billingAdminRpc<string[]>(session,'ppps_deleted_document_pending',{});
 return Array.isArray(remaining)?remaining.length:null;
}
export async function POST(req:Request){
 const session=await currentSession();if(!session?.admin)return reply({error:'Unauthorized'},403);
 if(!sameSiteRequest(req))return reply({error:'Invalid origin'},403);
 const len=Number(req.headers.get('content-length'));if(!Number.isFinite(len)||len<=0||len>131072)return reply({error:'Invalid request size'},413);
 try{const b=await req.json();if(b.confirmation!=='DELETE')return reply({error:'Explicit deletion confirmation required'},400);
 if(b.action==='cleanup'){const keys=await billingAdminRpc<string[]>(session,'ppps_deleted_document_pending',{});if(!Array.isArray(keys))return reply({error:'Cleanup unavailable'},502);return reply({ok:true,deleted:0,pending:await clean(session,keys)});}
 let result:Result|null=null;
 if(b.action==='invoices'){
  if(!Array.isArray(b.ids)||b.ids.length<1||b.ids.length>1000||b.ids.some((x:unknown)=>typeof x!=='string'||!invoicePattern.test(x))||(b.member!==null&&b.member!==undefined&&(typeof b.member!=='string'||!uuid.test(b.member))))return reply({error:'Invalid invoice selection'},400);
  result=await billingAdminRpc<Result>(session,'ppps_delete_selected_invoices',{p_ids:[...new Set(b.ids)],p_member:b.member??null,p_confirm:true});
 }else if(b.action==='certificates'){
  if(typeof b.member!=='string'||!uuid.test(b.member)||!Array.isArray(b.keys)||b.keys.length<1||b.keys.length>100||b.keys.some((x:unknown)=>typeof x!=='string'||!docPattern.test(x)||(!x.startsWith('certificates/'+b.member+'/')&&!x.startsWith('certificate-drafts/'+b.member+'/'))))return reply({error:'Invalid certificate selection'},400);
  const keys=[...new Set<string>(b.keys)];const registry=originalDocumentRegistry();
  const serials=keys.map(key=>{if(!key.startsWith('certificates/'))return null;const object=key.split('/').at(-1)!.replace(/[-.]|pdf/g,'');for(const [hash,entry] of registry){if(hash.slice(0,32)===object&&entry.status==='member_match_required')return entry.identifier;}return null;});
  result=await billingAdminRpc<Result>(session,'ppps_delete_selected_certificates',{p_member:b.member,p_keys:keys,p_serials:serials,p_confirm:true});
 }else return reply({error:'Invalid action'},400);
 if(!result||!Number.isInteger(result.deleted)||!Array.isArray(result.pending))return reply({error:'Deletion not completed. Refresh and verify the selected records.'},409);
 return reply({ok:true,deleted:result.deleted,pending:await clean(session,result.pending)});
 }catch{return reply({error:'Request failed. Refresh to verify database records and use Retry PDF cleanup if necessary.'},502);}
}
