import {sameSiteRequest} from '../../../../server/site-origin.mjs';
import {NextResponse} from 'next/server';
import {currentSession,adminStorage,adminMemberMutation,createAdminMember,createAdminLogin,linkVerifiedMember,getRestoredRows} from '../../../../server/session';
export const dynamic='force-dynamic';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fields=['gender','date_of_birth','phone','id_type','country','county_region','brief_profile','organisation','position','sector','years_experience','expertise','motivation','applied_on','active_from','expires_on'] as const;
const dates=new Set(['date_of_birth','applied_on','active_from','expires_on']);
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
export async function POST(req:Request){
 const session=await currentSession();if(!session?.admin)return reply({error:'Unauthorized'},403);
 if(!sameSiteRequest(req))return reply({error:'Invalid origin'},403);
 const len=Number(req.headers.get('content-length'));if(!Number.isFinite(len)||len<=0||len>65536)return reply({error:'Invalid request size'},413);
 try{
 const b=await req.json();
 if(b.action==='create'){
  if(typeof b.name!=='string'||!b.name.trim()||b.name.length>200||typeof b.email!=='string'||b.email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email.trim())||b.confirmation!=='CREATE')return reply({error:'Invalid name, email or confirmation'},400);
  const id=await createAdminMember(session,b.name.trim(),b.email.trim().toLowerCase());return id?reply({ok:true,id},201):reply({error:'Could not create member. Check for an existing profile with this email.'},409);
 }
 if(b.action==='create-login'||b.action==='assign-login'){
  if(typeof b.member!=='string'||!uuid.test(b.member)||b.confirmation!=='ASSIGN')return reply({error:'Invalid account request'},400);
  const rows=await getRestoredRows<{email:string}>(session,'ppps_members','select=email&source_record_id=eq.'+encodeURIComponent(b.member)+'&owner_user_id=is.null&archived_at=is.null&limit=1');
  if(rows?.length!==1)return reply({error:'An unarchived, unlinked profile is required'},409);
  if(b.action==='create-login'){
   if(typeof b.password!=='string'||b.password.length<12||b.password.length>128)return reply({error:'Use a password of 12–128 characters'},400);
   const result=await createAdminLogin(session,rows[0].email,b.password);
   if(result!=='created')return reply({error:result==='unconfigured'?'Server-only Supabase service role configuration is missing.':'Account creation failed. If this email already exists, assign the existing account.'},409);
  }
  const ok=await linkVerifiedMember(session,{p_member:b.member,p_evidence:b.action==='create-login'?'Administrator provisioned and confirmed the account using the stored member email.':'Administrator explicitly assigned the existing confirmed account matching the stored member email.',p_acknowledged:true});
  if(!ok)return reply({error:b.action==='create-login'?'Login account created, but profile assignment failed. Use Assign existing account to retry.':'No unique confirmed, unassigned account matches this email.'},409);
  return reply({ok:true});
 }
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
 if(b.action==='delete'){
  if(!Array.isArray(b.ids)||!b.ids.length||b.ids.length>200||b.ids.some((x:unknown)=>typeof x!=='string'||!uuid.test(x))||b.confirmation!=='DELETE')return reply({error:'Invalid selection or confirmation. Type DELETE to confirm; at most 200 members at a time.'},400);
  const result=await adminMemberMutation(session,'ppps_admin_delete_members',{p_ids:[...new Set(b.ids)]});
  if(!result.ok)return reply({error:'Unable to delete the selected members. Nothing was changed.'},409);
  // Best effort: remove the members' private files. Invoices and receipts are kept for accounting.
  for(const id of result.ids??[])for(const prefix of ['member-uploads/'+id,'certificates/'+id]){try{const l=await adminStorage(session,'object/list/ppps-private-documents',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefix,limit:200,offset:0})});const files=l.ok?await l.json():[];const paths=(Array.isArray(files)?files:[]).filter((f:{name?:string;id?:string|null})=>typeof f.name==='string'&&f.id).map((f:{name:string})=>prefix+'/'+f.name);if(paths.length)await adminStorage(session,'object/ppps-private-documents',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefixes:paths})});}catch{}}
  return reply({ok:true,count:result.count});
 }
 return reply({error:'Unknown action'},400);
 }catch{return reply({error:'Invalid request'},400);}
}
