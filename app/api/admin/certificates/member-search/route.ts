import {sameSiteRequest} from '../../../../server/site-origin.mjs';
import {NextResponse} from 'next/server';
import {currentSession,getRestoredRows,paidInvoiceEmails} from '../../../../server/session';
export const dynamic='force-dynamic';
const reply=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}});
type Result={source_record_id:string;full_name:string;membership_tier:string|null;legacy_status:string;membership_number:string|null};
export async function POST(req:Request){
 const session=await currentSession();if(!session?.admin)return reply({error:'Unauthorized'},403);
 if(!sameSiteRequest(req))return reply({error:'Invalid origin'},403);
 try{
  const body=await req.text();if(body.length>1024)return reply({error:'Invalid search'},400);
  const b=JSON.parse(body);const field=b.field,query=typeof b.query==='string'?b.query.trim():'',scope=b.scope==='paid'?'paid':'all';
  if(!['full_name','email','membership_number'].includes(field)||query.length>200||(query.length<2&&!(scope==='paid'&&query===''))||!/^[\p{L}\p{N} .@_'’+-]*$/u.test(query))return reply({error:'Enter at least 2 letters of a name, an email, or a membership number.'},400);
  const params=new URLSearchParams({select:'source_record_id,full_name,membership_tier,legacy_status,membership_number',archived_at:'is.null',limit:'25',order:'full_name.asc'});
  if(query)params.set(field,field==='membership_number'?'ilike.*'+query+'*':'ilike.*'+query+'*');
  if(scope==='paid'){
   const emails=await paidInvoiceEmails(session,query);
   if(emails===null)return reply({error:'Invoice search unavailable'},502);
   if(!emails.length)return reply({rows:[]});
   params.delete(field);
   params.set('email','in.('+emails.slice(0,200).map(e=>'"'+e.replace(/["\\]/g,'')+'"').join(',')+')');
   if(query&&field==='membership_number')params.set('membership_number','ilike.*'+query+'*');
  }
  const rows=await getRestoredRows<Result>(session,'ppps_members',params.toString());
  if(rows===null)return reply({error:'Member search unavailable'},502);
  return reply({rows});
 }catch{return reply({error:'Search unavailable'},502);}
}
