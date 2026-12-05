import {sameSiteRequest} from '../../../../server/site-origin.mjs';
import {NextResponse} from 'next/server';
import {currentSession,getRestoredRows} from '../../../../server/session';
export const dynamic='force-dynamic';
const reply=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}});
type Result={source_record_id:string;full_name:string;membership_tier:string|null;legacy_status:string;membership_number:string|null};
export async function POST(req:Request){
 const session=await currentSession();if(!session?.admin)return reply({error:'Unauthorized'},403);
 if(!sameSiteRequest(req))return reply({error:'Invalid origin'},403);
 try{
  const body=await req.text();if(body.length>1024)return reply({error:'Invalid search'},400);
  const b=JSON.parse(body);const field=b.field,query=typeof b.query==='string'?b.query.trim():'';
  if(!['full_name','email','membership_number'].includes(field)||query.length<3||query.length>200||/[\r\n\u0000-\u001f*%\\]/.test(query))return reply({error:'Enter a complete name, email or membership number.'},400);
  const filter=field==='membership_number'?'eq.':'ilike.';
  const params=new URLSearchParams({select:'source_record_id,full_name,membership_tier,legacy_status,membership_number',archived_at:'is.null',limit:'10',order:'full_name.asc'});
  params.set(field,filter+query);
  const rows=await getRestoredRows<Result>(session,'ppps_members',params.toString());
  if(rows===null)return reply({error:'Member search unavailable'},502);
  return reply({rows});
 }catch{return reply({error:'Search unavailable'},502);}
}
