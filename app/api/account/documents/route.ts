import {compressPdf} from '../../../server/compress';
import {sameSiteRequest} from '../../../server/site-origin.mjs';
import {NextResponse} from 'next/server';
import {createHash} from 'node:crypto';
import {documentFileName,classifyDocument,validCategory} from '../../../server/member-document-category.mjs';
import {currentSession,getRestoredRows,memberDocumentStorage,type Session} from '../../../server/session';
import type {MemberRecord,MemberProfile} from '../../../server/restored-types';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const bucket='ppps-private-documents';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const filePattern=/^[0-9a-f]{64}-[A-Za-z0-9._-]{1,100}\.pdf$/;
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers});
const path=(s:string)=>s.split('/').map(encodeURIComponent).join('/');
// Original application documents imported into the member's CV / academic slots (read-only for members).
const slotPattern=/^(?:cv|academic-[1-9][0-9]?)$/,originalPattern=/^[0-9a-f-]{36}\.pdf$/;
async function originals(session:Session,id:string){
 const rows=await getRestoredRows<Pick<MemberProfile,'supporting_documents'>>(session,'ppps_member_profiles','select=supporting_documents&member_id=eq.'+encodeURIComponent(id)+'&limit=1');
 const slots=(rows?.[0]?.supporting_documents??[]).filter(d=>slotPattern.test(d.slot));
 const found=await Promise.all(slots.map(async d=>{
  const r=await memberDocumentStorage(session,'object/list/'+bucket,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefix:'supporting/'+id+'/'+d.slot,limit:10,offset:0})});
  if(!r.ok)return null;const list=await r.json();const file=Array.isArray(list)?list.find(x=>typeof x?.name==='string'&&originalPattern.test(x.name)):null;
  return file?{key:file.name as string,slot:d.slot,name:d.filename.replace(/\.(docx?|jpe?g|png)$/i,'.pdf'),label:d.label,category:d.slot==='cv'?'cv':'academic',original:true}:null;
 }));
 return found.filter(Boolean);
}
async function member(session:Session,id:string|null){
 if(session.admin&&(!id||!uuid.test(id)))return null;
 if(!session.admin&&id&&!uuid.test(id))return null;
 const rows=await getRestoredRows<MemberRecord>(session,'ppps_members','select=source_record_id,archived_at,owner_user_id&archived_at=is.null&limit=2'+(session.admin?'&source_record_id=eq.'+encodeURIComponent(id!):'&owner_user_id=eq.'+encodeURIComponent(session.user.id)));
 return rows?.length===1&&(!id||rows[0].source_record_id===id)?rows[0].source_record_id:null;
}
export async function GET(req:Request){
 const session=await currentSession();if(!session)return reply({error:'Unauthorized'},403);
 const q=new URL(req.url).searchParams;const id=await member(session,q.get('member'));if(!id)return reply({error:'No authorized membership'},404);
 const prefix='member-uploads/'+id,file=q.get('file'),slot=q.get('slot');
 try{if(slot&&file){if(!slotPattern.test(slot)||!originalPattern.test(file))return reply({error:'Not found'},404);const r=await memberDocumentStorage(session,'object/authenticated/'+bucket+'/'+path('supporting/'+id+'/'+slot+'/'+file));if(!r.ok)return reply({error:'Not found'},404);return new Response(r.body,{headers:{...headers,'Content-Type':'application/pdf','Content-Disposition':(q.get('download')==='1'?'attachment':'inline')+'; filename="'+(slot==='cv'?'cv':slot)+'.pdf"','Content-Security-Policy':'sandbox'}});}
 if(file){if(!filePattern.test(file))return reply({error:'Not found'},404);const r=await memberDocumentStorage(session,'object/authenticated/'+bucket+'/'+path(prefix+'/'+file));if(!r.ok)return reply({error:'Not found'},404);return new Response(r.body,{headers:{...headers,'Content-Type':'application/pdf','Content-Disposition':(q.get('download')==='1'?'attachment':'inline')+'; filename="'+classifyDocument(file).name+'"','Content-Security-Policy':"sandbox"}});}
 const r=await memberDocumentStorage(session,'object/list/'+bucket,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefix,limit:100,offset:0,sortBy:{column:'created_at',order:'desc'}})});if(!r.ok)return reply({error:'Storage unavailable'},502);const d=await r.json();if(!Array.isArray(d))return reply({error:'Storage unavailable'},502);const uploads=d.filter(x=>typeof x.name==='string'&&filePattern.test(x.name)).map(x=>({key:x.name,...classifyDocument(x.name)}));
 const imported=q.get('originals')==='0'?[]:await originals(session,id);
 return reply({files:[...imported,...uploads]});
 }catch{return reply({error:'Storage unavailable'},502);}
}
export async function POST(req:Request){
 const session=await currentSession();if(!session)return reply({error:'Unauthorized'},403);
 if(!sameSiteRequest(req))return reply({error:'Invalid origin'},403);
 const len=Number(req.headers.get('content-length'));if(!Number.isFinite(len)||len<=0||len>21*1024*1024)return reply({error:'Invalid file size'},413);
 try{const form=await req.formData(),id=await member(session,form.get('member')?.toString()??null);if(!id)return reply({error:'No authorized membership'},404);const file=form.get('file');if(!(file instanceof File)||file.size<5||file.size>20*1024*1024||!/\.pdf$/i.test(file.name))return reply({error:'Select a PDF up to 20 MB'},400);
 const raw=await file.arrayBuffer();if(new TextDecoder().decode(raw.slice(0,5))!=='%PDF-')return reply({error:'Invalid PDF'},400);const data=await compressPdf(raw);
 const category=form.get('category')??'other';if(!validCategory(category))return reply({error:'Choose a valid document category'},400);const safe=documentFileName(file.name,category);const hash=createHash('sha256').update(data).digest('hex');
 const key='member-uploads/'+id+'/'+hash+'-'+safe;const r=await memberDocumentStorage(session,'object/'+bucket+'/'+path(key),{method:'POST',headers:{'Content-Type':'application/pdf','x-upsert':'false'},body:data});return r.ok?reply({ok:true},201):reply({error:r.status===409?'File already uploaded':'Upload unavailable'},r.status===409?409:502);
 }catch{return reply({error:'Upload failed'},502);}
}
export async function DELETE(req:Request){
 const session=await currentSession();if(!session)return reply({error:'Unauthorized'},403);if(!sameSiteRequest(req))return reply({error:'Invalid origin'},403);
 const q=new URL(req.url).searchParams,id=await member(session,q.get('member')),file=q.get('file');if(!id||!file||!filePattern.test(file))return reply({error:'Not found'},404);
 try{const r=await memberDocumentStorage(session,'object/'+bucket+'/'+path('member-uploads/'+id+'/'+file),{method:'DELETE'});return r.ok?reply({ok:true}):reply({error:'Unable to delete document'},502);}catch{return reply({error:'Unable to delete document'},502);}
}
