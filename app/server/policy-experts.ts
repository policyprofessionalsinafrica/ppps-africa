import {authConfig} from './auth-config';
import type {PolicyExpertProfile,PublicPolicyExpert,Category} from './restored-types';
import type {Session} from './session';

async function rpc<T>(name:string,payload:Record<string,unknown>,token?:string):Promise<T|null>{
 try{const {url,key}=authConfig();const headers:Record<string,string>={apikey:key,'Content-Type':'application/json'};if(token)headers.Authorization='Bearer '+token;
  const r=await fetch(url+'/rest/v1/rpc/'+name,{method:'POST',headers,body:JSON.stringify(payload),cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(!r.ok)return null;return await r.json() as T;
 }catch{return null;}
}
export type ExpertSearch={search?:string;expertise?:string;category?:string;sector?:string;country?:string;institution?:string;limit?:number;offset?:number};
export async function listPublicExperts(input:ExpertSearch={}){return rpc<PublicPolicyExpert[]>('ppps_policy_expert_public_list',{p_search:(input.search??'').slice(0,120),p_expertise:input.expertise??'',p_category:input.category??'',p_sector:input.sector??'',p_country:input.country??'',p_institution:(input.institution??'').slice(0,120),p_limit:input.limit??24,p_offset:input.offset??0});}
export async function getPublicExpert(slug:string){const rows=await rpc<PublicPolicyExpert[]>('ppps_policy_expert_public_detail',{p_slug:slug.slice(0,140)});return rows?.[0]??null;}
export async function getExpertCategories(){try{const {url,key}=authConfig();const r=await fetch(url+'/rest/v1/ppps_expertise_categories?select=id,name,slug,active,position&active=eq.true&order=position,name',{headers:{apikey:key},cache:'no-store',signal:AbortSignal.timeout(12000)});if(!r.ok)return null;return await r.json() as Category[];}catch{return null;}}
export async function getOwnExpertProfile(session:Session,member:string){
 try{const {url,key}=authConfig();const r=await fetch(url+'/rest/v1/ppps_policy_expert_profiles?select=id,member_id,slug,photo_url,organisation,sector,professional_designation,academic_qualifications,expertise,professional_experience,biography,country,professional_email,professional_contact,linkedin_url,show_email,show_contact,consent,consent_at,status,admin_note,reviewed_at,updated_at&member_id=eq.'+encodeURIComponent(member)+'&limit=1',{headers:{apikey:key,Authorization:'Bearer '+session.token},cache:'no-store',signal:AbortSignal.timeout(12000)});if(!r.ok)return null;const rows=await r.json() as PolicyExpertProfile[];return rows[0]??null;}catch{return null;}
}
export async function getAdminExpertProfiles(session:Session){if(!session.admin)return null;return rpc<PolicyExpertProfile[]>('ppps_admin_policy_expert_profiles',{},session.token);}
