import 'server-only';
import {authConfig} from './auth-config';
import {getInvoice,getInvoiceDispatch,issueMembershipInvoice,confirmOwnInvoice,type Session} from './session';
import {paymentDetailsConfigured} from './invoice-payment-details';
function serviceKey(){const key=process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();if(!key)return null;if(/^sb_secret_[A-Za-z0-9_-]+$/.test(key))return key;try{const p=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString('utf8'));return p.role==='service_role'&&p.ref==='tenvmxndkloegzqqtyzo'?key:null;}catch{return null;}}
export type InvoiceResult={ok:boolean;message:string;invoice?:string};
export async function issueDownloadableMembershipInvoice(session:Session,member:string):Promise<InvoiceResult>{
 if(!session.admin)return {ok:false,message:'Not authorized.'};
 const details=paymentDetailsConfigured();
 if(!details)return {ok:false,message:'Invoice not issued: approved payment details are required.'};
 const invoice=await issueMembershipInvoice(session,member,details);if(!invoice)return {ok:false,message:'Invoice unavailable. Check approved membership, verified login, amount and existing billing records.'};
 return readDownloadableInvoice(session,invoice);
}
export async function confirmMemberInvoice(session:Session,tier:string):Promise<InvoiceResult>{
 if(session.admin||session.user.app_metadata?.ppps_role==='super_admin')return {ok:false,message:'Use your verified member account.'};
 const own=await confirmOwnInvoice(session,tier);
 if(own.state==='issued')return {ok:true,invoice:own.invoice,message:'Membership invoice generated. Download your invoice in My Account.'};
 if(own.state==='ineligible')return {ok:false,message:'Complete your membership application, or contact the Secretariat about an existing invoice.'};
 if(own.state==='unavailable')return {ok:false,message:'Invoice generation could not be confirmed. Check My Account before trying again.'};
 // Backwards-compatible deployment path: only explicitly approved environment settings may be used.
 const details=paymentDetailsConfigured(),key=serviceKey();
 if(!details||!key)return {ok:false,message:'Membership payment instructions require one-time approval in Admin → Payments. Contact the Secretariat before paying.'};
 try{
  const headers=new Headers({apikey:key,'Content-Type':'application/json'});if(!key.startsWith('sb_secret_'))headers.set('Authorization','Bearer '+key);
  const r=await fetch(authConfig().url+'/rest/v1/rpc/ppps_confirm_member_invoice',{method:'POST',headers,body:JSON.stringify({p_actor:session.user.id,p_tier:tier,p_details:details}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!r.ok)return {ok:false,message:'Invoice generation is temporarily unavailable. Do not submit another payment.'};
  const invoice=await r.json();if(typeof invoice!=='string'||!/^PPPSK-INV-\d{4}-\d+$/.test(invoice))return {ok:false,message:'Your invoice could not be issued. Complete the required membership application, or contact the Secretariat about an existing invoice.'};
  return {ok:true,invoice,message:'Membership invoice generated. Download your invoice in My Account.'};
 }catch{return {ok:false,message:'Invoice generation could not be confirmed. Check My Account before trying again.'};}
}
async function readDownloadableInvoice(session:Session,invoice:string):Promise<InvoiceResult>{
 const [row,dispatch]=await Promise.all([getInvoice(session,invoice),getInvoiceDispatch(session,invoice)]);
 if(!row||!dispatch||row.status!=='issued'||row.source!=='new_platform_issued'||!row.owner_user_id||(!session.admin&&row.owner_user_id!==session.user.id))return {ok:false,message:'Invoice issued. Check My Account for download availability.'};
 return {ok:true,invoice,message:'Membership invoice generated. Download your invoice in My Account.'};
}
