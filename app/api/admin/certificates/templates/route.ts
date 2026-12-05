import {NextResponse} from 'next/server';
import {currentSession,certificateAdminRequest,adminStorage,releasedDocuments,getRestoredRows} from '../../../../server/session';
import type {ProgrammeRecord} from '../../../../server/restored-types';
import {plans} from '../../../../server/plan-catalogue';
import {validateLayout} from '../../../../server/certificate-preview-layout';
import {validateDesign} from '../../../../server/certificate-design.mjs';
import {artworkBackgroundImage} from '../../../../server/artwork-image.mjs';
import {validateFieldLayout} from '../../../../server/certificate-fields.mjs';
import {validateLayoutV3} from '../../../../server/certificate-layout.mjs';
import {builtinBackground} from '../../../../server/certificate-background.mjs';
import {allowedSiteOrigin} from '../../../../server/site-origin.mjs';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const keyPattern=/^certificate-templates\/[0-9a-f-]{36}\.pdf$/;
const fields='id,title,category,assignment,active,artwork_key,created_at,updated_at,preview_layout';
const tiers=[...plans.map(p=>p.tier),'Corporate','Honorary'];
type Template={id:string;title:string;category:'membership'|'academy';assignment:string;active:boolean;artwork_key:string;updated_at:string;preview_layout:unknown};
type AdminSession=NonNullable<Awaited<ReturnType<typeof currentSession>>>;
async function list(session:AdminSession,id?:string){
 const res=await certificateAdminRequest(session,'/ppps_certificate_templates?select='+fields+(id?'&id=eq.'+encodeURIComponent(id)+'&limit=1':'&order=updated_at.desc&limit=500'));
 if(!res.ok)throw Error('Template catalogue unavailable');const data=await res.json();if(!Array.isArray(data))throw Error('Template catalogue unavailable');return data as Template[];
}
async function programmes(session:AdminSession){return getRestoredRows<Pick<ProgrammeRecord,'slug'|'title'>>(session,'ppps_programmes','select=slug,title&order=title&limit=1000');}
async function assignmentValid(session:AdminSession,category:string,assignment:string){
 if(category==='membership')return tiers.includes(assignment);
 if(category!=='academy')return false;
 if(assignment==='Shared default')return true;
 const rows=await programmes(session);return rows?.some(x=>x.slug===assignment)??false;
}
function sameOrigin(req:Request){const origin=req.headers.get('origin');return Boolean(origin&&(origin===new URL(req.url).origin||allowedSiteOrigin(origin)));}
export async function GET(req:Request){
 const session=await currentSession();if(!session?.admin)return reply({error:'Unauthorized'},403);
 try{
  const q=new URL(req.url).searchParams,id=q.get('preview'),art=q.get('artwork');
  // Background image for the click-to-edit design editor (largest JPEG on page 1 of the private artwork).
  if(q.get('background')==='builtin')return new Response(new Uint8Array(builtinBackground()),{headers:{...headers,'Cache-Control':'private, max-age=3600','Content-Type':'image/jpeg','Content-Security-Policy':'sandbox'}});
  if(art){if(!uuid.test(art))return reply({error:'Not found'},404);const row=(await list(session,art))[0];if(!row||!keyPattern.test(row.artwork_key))return reply({error:'Not found'},404);
   const r=await adminStorage(session,'object/authenticated/ppps-private-documents/'+row.artwork_key);if(!r.ok)return reply({error:'Artwork unavailable'},404);
   const img=await artworkBackgroundImage(new Uint8Array(await r.arrayBuffer())).catch(()=>null);if(!img)return reply({error:'Artwork has no supported background image'},415);
   return new Response(new Uint8Array(img.bytes),{headers:{...headers,'Content-Type':img.type,'Content-Security-Policy':'sandbox'}});
  }
  if(id){if(!uuid.test(id))return reply({error:'Not found'},404);const row=(await list(session,id))[0];if(!row||!keyPattern.test(row.artwork_key))return reply({error:'Not found'},404);
   const r=await adminStorage(session,'object/authenticated/ppps-private-documents/'+row.artwork_key);if(!r.ok)return reply({error:'Artwork unavailable'},404);
   return new Response(r.body,{headers:{...headers,'Content-Type':'application/pdf','Content-Disposition':'inline; filename="template-preview.pdf"','Content-Security-Policy':'sandbox'}});
  }
  const [rows,issued,programmesList]=await Promise.all([list(session),releasedDocuments(session,'certificate'),programmes(session)]);
  return reply({templates:rows.map(({artwork_key,...row})=>row),issued:issued?.map(({id,member_id,approved_at})=>({id,member_id,approved_at}))??null,programmes:programmesList??[],programmeUnavailable:programmesList===null,tiers});
 }catch{return reply({error:'Certificate service unavailable'},502);}
}
export async function POST(req:Request){
 const session=await currentSession();if(!session?.admin||!sameOrigin(req))return reply({error:'Unauthorized'},403);
 const len=Number(req.headers.get('content-length')??0);if(!Number.isFinite(len)||len<=0||len>21*1024*1024)return reply({error:'File too large'},413);
 try{
  const form=await req.formData(),title=String(form.get('title')??'').trim(),category=String(form.get('category')??''),assignment=String(form.get('assignment')??''),file=form.get('file'),replace=form.get('replace');
  // Replace the artwork of an existing template (the previous file stays in private storage).
  if(replace!==null){
   if(typeof replace!=='string'||!uuid.test(replace)||!(file instanceof File)||file.size<5||file.size>20*1024*1024||!/\.pdf$/i.test(file.name))return reply({error:'Choose a PDF up to 20 MB.'},400);
   const row=(await list(session,replace))[0];if(!row)return reply({error:'Template not found'},404);
   const bytes=await file.arrayBuffer();if(new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')return reply({error:'PDF required'},400);
   const key='certificate-templates/'+crypto.randomUUID()+'.pdf';
   const uploaded=await adminStorage(session,'object/ppps-private-documents/'+key,{method:'POST',headers:{'Content-Type':'application/pdf','x-upsert':'false'},body:bytes});
   if(!uploaded.ok)return reply({error:'Artwork upload failed'},502);
   const res=await certificateAdminRequest(session,'/ppps_certificate_templates?id=eq.'+encodeURIComponent(row.id),{method:'PATCH',headers:{'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify({artwork_key:key,updated_at:new Date().toISOString()})});
   const changed=res.ok?await res.json():null;
   return Array.isArray(changed)&&changed.length===1?reply({ok:true}):reply({error:'Artwork stored privately, but the template was not updated.'},502);
  }
  if(!title||title.length>100||assignment.length>200||!await assignmentValid(session,category,assignment)||!(file instanceof File)||file.size<5||file.size>20*1024*1024||!/\.pdf$/i.test(file.name))return reply({error:'Choose a title, valid assignment and PDF up to 20 MB.'},400);
  const bytes=await file.arrayBuffer();if(new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')return reply({error:'PDF required'},400);
  const id=crypto.randomUUID(),key='certificate-templates/'+id+'.pdf';
  const uploaded=await adminStorage(session,'object/ppps-private-documents/'+key,{method:'POST',headers:{'Content-Type':'application/pdf','x-upsert':'false'},body:bytes});
  if(!uploaded.ok)return reply({error:'Artwork upload failed'},502);
  const saved=await certificateAdminRequest(session,'/ppps_certificate_templates',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,title,category,assignment,artwork_key:key,active:false})});
  return saved.ok?reply({ok:true},201):reply({error:'Artwork stored privately, but catalogue registration failed. Contact the administrator before retrying.'},502);
 }catch{return reply({error:'Template could not be saved'},502);}
}
export async function PATCH(req:Request){
 const session=await currentSession();if(!session?.admin||!sameOrigin(req))return reply({error:'Unauthorized'},403);
 const len=Number(req.headers.get('content-length')??0);if(!Number.isFinite(len)||len<=0||len>32768)return reply({error:'Invalid request'},413);
 try{
  const b=await req.json();if(typeof b.id!=='string'||!uuid.test(b.id))return reply({error:'Invalid template'},400);
  const row=(await list(session,b.id))[0];if(!row)return reply({error:'Template not found'},404);
  const title=String(b.title??row.title).trim(),assignment=String(b.assignment??row.assignment);
  if(!title||title.length>100||assignment.length>200||!await assignmentValid(session,row.category,assignment))return reply({error:'Invalid title or assignment'},400);
  if(b.active!==undefined&&typeof b.active!=='boolean')return reply({error:'Invalid status'},400);
  if(b.preview_layout!==undefined&&!validateLayoutV3(b.preview_layout)&&!validateFieldLayout(b.preview_layout)&&!validateLayout(b.preview_layout)&&!validateDesign(b.preview_layout))return reply({error:'Invalid preview field layout'},400);
  const active=b.active??row.active;
  if(active&&!row.active){const art=await adminStorage(session,'object/authenticated/ppps-private-documents/'+row.artwork_key,{method:'HEAD'});if(!art.ok)return reply({error:'Artwork is unavailable'},409);}
  const res=await certificateAdminRequest(session,'/ppps_certificate_templates?id=eq.'+encodeURIComponent(row.id),{method:'PATCH',headers:{'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify({title,assignment,active,updated_at:new Date().toISOString(),...(b.preview_layout!==undefined?{preview_layout:b.preview_layout}:{})})});
  if(!res.ok)return reply({error:res.status===409?'Another template is active for this assignment. Deactivate it first.':'Template update failed'},res.status===409?409:502);
  const changed=await res.json();return Array.isArray(changed)&&changed.length===1?reply({ok:true}):reply({error:'No template changed'},409);
 }catch{return reply({error:'Template update failed'},502);}
}
