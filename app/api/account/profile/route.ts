import {sameSiteRequest} from '../../../server/site-origin.mjs';
import {NextResponse} from 'next/server';
import {currentSession,memberSelfMutation} from '../../../server/session';
export const dynamic='force-dynamic';
const fields=['gender','date_of_birth','phone','id_type','country','county_region','brief_profile','organisation','position','sector','years_experience','expertise','motivation'] as const;
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
export async function POST(req:Request){
 const session=await currentSession();if(!session||session.admin)return reply({error:'Unauthorized'},403);
 if(!sameSiteRequest(req))return reply({error:'Invalid origin'},403);
 const len=Number(req.headers.get('content-length'));if(!Number.isFinite(len)||len<=0||len>65536)return reply({error:'Invalid request size'},413);
 try{const b=await req.json();
 if(b.action==='archive'){if(b.confirmation!=='ARCHIVE')return reply({error:'Confirmation required'},400);return await memberSelfMutation(session,'ppps_member_self_archive',{p_confirm:true})?reply({ok:true}):reply({error:'Unable to archive profile'},409);}
 if(b.action!=='edit'||typeof b.name!=='string'||!b.name.trim()||b.name.length>200||!b.profile||typeof b.profile!=='object'||Array.isArray(b.profile)||Object.keys(b.profile).length!==fields.length)return reply({error:'Invalid profile'},400);
 const profile:Record<string,unknown>={};
 for(const key of fields){const v=b.profile[key];if(key==='expertise'){if(!Array.isArray(v)||v.length>50||v.some((x:unknown)=>typeof x!=='string'||x.length>100))return reply({error:'Invalid expertise'},400);profile[key]=[...new Set(v.map((x:string)=>x.trim()).filter(Boolean))];continue;}
 if(v!==null&&(typeof v!=='string'||v.length>(['brief_profile','motivation'].includes(key)?10000:500)))return reply({error:'Invalid profile field'},400);
 if(key==='date_of_birth'&&v!==null&&(!/^\d{4}-\d{2}-\d{2}$/.test(v)||Number.isNaN(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v))return reply({error:'Invalid date'},400);
 profile[key]=typeof v==='string'?v.trim()||null:null;}
 return await memberSelfMutation(session,'ppps_member_self_edit',{p_name:b.name.trim(),p_profile:profile})?reply({ok:true}):reply({error:'Could not save profile'},409);
 }catch{return reply({error:'Invalid request'},400);}
}
