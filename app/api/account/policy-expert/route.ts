import {NextResponse} from 'next/server';
import {sameSiteRequest} from '../../../server/site-origin.mjs';
import {authConfig} from '../../../server/auth-config';
import {currentSession} from '../../../server/session';
export const dynamic='force-dynamic';
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
const trim=(v:unknown,n:number)=>typeof v==='string'?v.trim().slice(0,n):'';
export async function POST(req:Request){
 const session=await currentSession();if(!session||session.admin)return reply({error:'Unauthorized'},403);
 if(!sameSiteRequest(req))return reply({error:'Invalid origin'},403);
 const length=Number(req.headers.get('content-length'));if(!Number.isFinite(length)||length<=0||length>32768)return reply({error:'Request is too large'},413);
 try{
  const b=await req.json();if(!b||typeof b!=='object')return reply({error:'Invalid request'},400);
  const {url,key}=authConfig();
  if(b.action==='withdraw'){
   const r=await fetch(url+'/rest/v1/rpc/ppps_policy_expert_withdraw',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+session.token,'Content-Type':'application/json'},body:'{}',cache:'no-store',signal:AbortSignal.timeout(12000)});
   if(!r.ok||await r.json()!==true)return reply({error:'Unable to withdraw your directory profile'},409);return reply({ok:true});
  }
  if(b.action!=='submit')return reply({error:'Unknown action'},400);
  const p=b.profile;if(!p||typeof p!=='object'||Array.isArray(p))return reply({error:'Complete the profile form'},400);
  const biography=trim(p.biography,4000),words=biography.split(/\s+/).filter(Boolean).length;
  if(words<80||words>240)return reply({error:'Write a professional biography between 80 and 240 words'},400);
  const expertise=Array.isArray(p.expertise)?[...new Set(p.expertise.filter((x:unknown)=>typeof x==='string').map((x:string)=>x.trim()).filter(Boolean))]:[];
  if(expertise.length<1||expertise.length>10)return reply({error:'Select between 1 and 10 expertise areas'},400);
  const years=p.professional_experience===''||p.professional_experience==null?null:Number(p.professional_experience);
  if(years!==null&&(!Number.isInteger(years)||years<0||years>70))return reply({error:'Enter a valid number of years of experience'},400);
  const values={
   sector:trim(p.sector,160),professional_designation:trim(p.professional_designation,200),organisation:trim(p.organisation,200),academic_qualifications:trim(p.academic_qualifications,3000),expertise,
   professional_experience:years===null?'':String(years),biography,country:trim(p.country,100)||'Kenya',professional_email:trim(p.professional_email,254),professional_contact:trim(p.professional_contact,80),linkedin_url:trim(p.linkedin_url,500),photo_url:trim(p.photo_url,1000),show_email:p.show_email===true,show_contact:p.show_contact===true,consent:p.consent===true
  };
  if(values.sector.length<2||values.professional_designation.length<2||values.organisation.length<2||values.academic_qualifications.length<2)return reply({error:'Sector, designation, organisation and qualifications are required'},400);
  if(!values.consent)return reply({error:'Consent is required to submit a public listing'},400);
  const r=await fetch(url+'/rest/v1/rpc/ppps_policy_expert_upsert',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+session.token,'Content-Type':'application/json'},body:JSON.stringify({p_profile:values}),cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(!r.ok)return reply({error:'Unable to save your directory profile'},409);const result=await r.json();
  if(result?.ok)return reply({ok:true,status:result.status});
  const messages:Record<string,string>={ineligible:'Only active, approved Professional Members, Senior Professional Members and Fellows may join the directory.',incomplete:'Complete all required profile fields and consent before submitting.',expertise:'Choose expertise areas from the approved list.',linkedin:'Enter a valid LinkedIn profile URL.',email:'Enter a valid professional email address.',photo:'Use a secure https photo link.'};
  return reply({error:messages[result?.error]??'Unable to save your directory profile'},409);
 }catch{return reply({error:'Invalid request'},400);}
}
