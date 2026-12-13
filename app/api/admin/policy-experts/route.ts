import {NextResponse} from 'next/server';
import {sameSiteRequest} from '../../../server/site-origin.mjs';
import {authConfig} from '../../../server/auth-config';
import {currentSession,adminWrite} from '../../../server/session';
export const dynamic='force-dynamic';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
const text=(v:unknown,max:number)=>typeof v==='string'?v.trim().slice(0,max):'';
export async function POST(req:Request){
 const session=await currentSession();if(!session?.admin)return reply({error:'Unauthorized'},403);if(!sameSiteRequest(req))return reply({error:'Invalid origin'},403);
 const len=Number(req.headers.get('content-length'));if(!Number.isFinite(len)||len<=0||len>32768)return reply({error:'Request is too large'},413);
 try{const b=await req.json();const id=String(b.id??'');
  if(b.action==='batch'){
   if(!['nominate','approve','suspend'].includes(b.operation)||!Array.isArray(b.items)||!b.items.length||b.items.length>100||
    b.items.some((v:{id?:string;updated_at?:string})=>!uuid.test(v?.id??'')||(b.operation!=='nominate'&&!Number.isFinite(Date.parse(v.updated_at??'')))))return reply({error:'Choose up to 100 valid records.'},400);
   const {url,key}=authConfig();
   const r=await fetch(url+'/rest/v1/rpc/ppps_directory_batch',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+session.token,'Content-Type':'application/json'},body:JSON.stringify({p_action:b.operation,p_items:b.items}),cache:'no-store',signal:AbortSignal.timeout(15000)});
   if(!r.ok)return reply({error:'No confirmation received. Refresh the directory before retrying.'},409);
   return reply({ok:true,count:await r.json()});
  }
  if(b.action==='review'){
   const status=String(b.status??'');if(!uuid.test(id)||!['approved','rejected','changes_requested','suspended','removed'].includes(status))return reply({error:'Invalid review decision'},400);
   const {url,key}=authConfig();const r=await fetch(url+'/rest/v1/rpc/ppps_admin_review_policy_expert',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+session.token,'Content-Type':'application/json'},body:JSON.stringify({p_profile:id,p_status:status,p_note:text(b.note,2000)}),cache:'no-store',signal:AbortSignal.timeout(12000)});
   return r.ok&&await r.json()===true?reply({ok:true}):reply({error:'Profile decision was not saved'},409);
  }
  if(b.action==='edit'){
   if(!uuid.test(id)||!b.profile||typeof b.profile!=='object'||Array.isArray(b.profile))return reply({error:'Invalid profile'},400);
   const p=b.profile,expertise=[...new Set((Array.isArray(p.expertise)?p.expertise:typeof p.expertise==='string'?p.expertise.split(/\n/):[]).filter((x:unknown)=>typeof x==='string').map((x:string)=>x.trim()).filter(Boolean))];
   if(expertise.length>10)return reply({error:'Choose no more than ten areas'},400);
   const values={sector:text(p.sector,160),organisation:text(p.organisation,200),professional_designation:text(p.professional_designation,200),academic_qualifications:text(p.academic_qualifications,3000),expertise,professional_experience:p.professional_experience===''||p.professional_experience==null?null:Number(p.professional_experience),biography:text(p.biography,4000),country:text(p.country,100)||'Kenya',professional_email:text(p.professional_email,254)||null,professional_contact:text(p.professional_contact,80)||null,linkedin_url:text(p.linkedin_url,500)||null,photo_url:text(p.photo_url,1000)||null};
   if(values.professional_experience!==null&&(!Number.isInteger(values.professional_experience)||values.professional_experience<0||values.professional_experience>70))return reply({error:'Invalid years of experience'},400);
   if(values.linkedin_url&&!/^https:\/\/(www\.)?linkedin\.com\//i.test(values.linkedin_url))return reply({error:'Use a LinkedIn profile URL.'},400);
   const result=await adminWrite(session,'ppps_policy_expert_profiles','PATCH','id=eq.'+id,{...values,updated_at:new Date().toISOString()});return result.ok?reply({ok:true}):reply({error:result.error??'Profile was not saved'},409);
  }
  if(b.action==='category'){
   const op=String(b.op??''),name=text(b.name,160),slug=text(b.slug,180).toLowerCase();
   if(op==='toggle'){if(!uuid.test(id))return reply({error:'Invalid category'},400);const active=b.active===true;const result=await adminWrite(session,'ppps_expertise_categories','PATCH','id=eq.'+id,{active});return result.ok?reply({ok:true}):reply({error:'Category was not updated'},409);}
   if(name.length<3||!/^[a-z0-9-]{3,180}$/.test(slug))return reply({error:'Enter a category name and a lowercase hyphenated slug'},400);
   if(op==='edit'){
    if(!uuid.test(id))return reply({error:'Invalid category'},400);const {url,key}=authConfig();const r=await fetch(url+'/rest/v1/rpc/ppps_admin_rename_expertise_category',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+session.token,'Content-Type':'application/json'},body:JSON.stringify({p_id:id,p_name:name,p_slug:slug}),cache:'no-store',signal:AbortSignal.timeout(12000)});
    return r.ok&&await r.json()===true?reply({ok:true}):reply({error:'Category was not saved'},409);
   }
   if(op==='add'){const result=await adminWrite(session,'ppps_expertise_categories','POST','',{name,slug,position:99,active:true});return result.ok?reply({ok:true},201):reply({error:'Category may already exist'},409);}
  }
  return reply({error:'Unknown action'},400);
 }catch{return reply({error:'Invalid request'},400);}
}
