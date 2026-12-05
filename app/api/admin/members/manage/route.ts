import {NextResponse} from 'next/server';
import {currentSession,adminMemberMutation} from '../../../../server/session';
export const dynamic='force-dynamic';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fields=['gender','date_of_birth','phone','id_type','country','county_region','brief_profile','organisation','position','sector','years_experience','expertise','motivation','applied_on','active_from','expires_on'] as const;
const dates=new Set(['date_of_birth','applied_on','active_from','expires_on']);
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
export async function POST(req:Request){
 const session=await currentSession();if(!session?.admin)return reply({error:'Unauthorized'},403);
 if(req.headers.get('origin')!==new URL(req.url).origin)return reply({error:'Invalid origin'},403);
 const len=Number(req.headers.get('content-length'));if(!Number.isFinite(len)||len<=0||len>65536)return reply({error:'Invalid request size'},413);
 try{
 const b=await req.json();
 if(b.action==='edit'){
  if(typeof b.member!=='string'||!uuid.test(b.member)||typeof b.name!=='string'||!b.name.trim()||b.name.length>200||!b.profile||typeof b.profile!=='object'||Array.isArray(b.profile)||Object.keys(b.profile).length!==fields.length)return reply({error:'Invalid profile'},400);
  const profile:Record<string,unknown>={};
  for(const key of fields){const v=b.profile[key];
   if(key==='expertise'){if(!Array.isArray(v)||v.length>50||v.some((s:unknown)=>typeof s!=='string'||s.length>100))return reply({error:'Invalid expertise'},400);profile[key]=[...new Set(v.map((s:string)=>s.trim()).filter(Boolean))];continue;}
   if(v!==null&&(typeof v!=='string'||v.length>(['brief_profile','motivation'].includes(key)?10000:500)))return reply({error:'Invalid profile field'},400);
   if(dates.has(key)&&v!==null&&(!/^\d{4}-\d{2}-\d{2}$/.test(v)||Number.isNaN(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v))return reply({error:'Invalid date'},400);
   profile[key]=typeof v==='string'?v.trim()||null:null;
  }
  const result=await adminMemberMutation(session,'ppps_admin_edit_profile',{p_member:b.member,p_name:b.name.trim(),p_profile:profile});return result.ok?reply({ok:true}):reply({error:'Could not save profile. No changes committed.'},409);
 }
 if(b.action==='archive'||b.action==='restore'){
  if(!Array.isArray(b.ids)||!b.ids.length||b.ids.length>1000||b.ids.some((x:unknown)=>typeof x!=='string'||!uuid.test(x))||b.confirmation!==(b.action==='archive'?'ARCHIVE':'RESTORE'))return reply({error:'Invalid selection or confirmation'},400);
  const result=await adminMemberMutation(session,'ppps_admin_archive_members',{p_ids:[...new Set(b.ids)],p_archive:b.action==='archive'});return result.ok?reply({ok:true,count:result.count}):reply({error:'Unable to update selected members'},409);
 }
 return reply({error:'Unknown action'},400);
 }catch{return reply({error:'Invalid request'},400);}
}
