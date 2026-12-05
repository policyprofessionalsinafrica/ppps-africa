import 'server-only';
import {authConfig} from './auth-config';
import {getInvoice,getInvoiceDispatch,issueMembershipInvoice,type Session} from './session';
import {paymentDetailsConfigured} from './invoice-payment-details';
import {renderInvoice} from './invoice-pdf.mjs';
function serviceKey(){const key=process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();if(!key)return null;if(/^sb_secret_[A-Za-z0-9_-]+$/.test(key))return key;try{const p=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString('utf8'));return p.role==='service_role'&&p.ref==='tenvmxndkloegzqqtyzo'?key:null;}catch{return null;}}
function emailConfig(){const key=process.env.RESEND_API_KEY?.trim(),from=process.env.PPPS_RESEND_FROM?.trim();return key&&from&&/@pppsafrica\.org>?$/i.test(from)&&serviceKey()?{key,from}:null;}
async function patch(reference:string,fromStatus:string,payload:Record<string,unknown>){
 const key=serviceKey();if(!key)throw Error('Missing server configuration');
 const headers=new Headers({apikey:key,'Content-Type':'application/json',Prefer:'return=representation'});if(!key.startsWith('sb_secret_'))headers.set('Authorization','Bearer '+key);
 const r=await fetch(authConfig().url+'/rest/v1/ppps_invoice_dispatch?invoice_number=eq.'+encodeURIComponent(reference)+'&status=eq.'+fromStatus,{method:'PATCH',headers,body:JSON.stringify(payload),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error('Delivery state unavailable');const data=await r.json();return Array.isArray(data)&&data.length===1;
}
export type InvoiceResult={ok:boolean;message:string;invoice?:string;emailSent?:boolean};
export async function issueAndEmailMembershipInvoice(session:Session,member:string):Promise<InvoiceResult>{
 if(!session.admin)return {ok:false,message:'Not authorized.'};
 const details=paymentDetailsConfigured();
 if(!details)return {ok:false,message:'Invoice not issued: approved payment details are required.'};
 const invoice=await issueMembershipInvoice(session,member,details);if(!invoice)return {ok:false,message:'Invoice unavailable. Check approved membership, verified login, amount and existing billing records.'};
 return deliverMembershipInvoice(session,invoice);
}
export async function confirmMemberInvoice(session:Session,tier:string):Promise<InvoiceResult>{
 if(session.admin||session.user.app_metadata?.ppps_role==='super_admin')return {ok:false,message:'Use your verified member account.'};
 const details=paymentDetailsConfigured(),key=serviceKey();
 if(!details||!key)return {ok:false,message:'Invoice issuance is not yet configured. Contact the Secretariat.'};
 try{
  const headers=new Headers({apikey:key,'Content-Type':'application/json'});if(!key.startsWith('sb_secret_'))headers.set('Authorization','Bearer '+key);
  const r=await fetch(authConfig().url+'/rest/v1/rpc/ppps_confirm_member_invoice',{method:'POST',headers,body:JSON.stringify({p_actor:session.user.id,p_tier:tier,p_details:details}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!r.ok)return {ok:false,message:'Invoice generation is temporarily unavailable. Do not submit another payment.'};
  const invoice=await r.json();if(typeof invoice!=='string'||!/^PPPSK-INV-\d{4}-\d+$/.test(invoice))return {ok:false,message:'Your invoice could not be issued. Complete the required membership application, or contact the Secretariat about an existing invoice.'};
  return await deliverMembershipInvoice(session,invoice);
 }catch{return {ok:false,message:'Invoice generation could not be confirmed. Check My Account before trying again.'};}
}
async function deliverMembershipInvoice(session:Session,invoice:string):Promise<InvoiceResult>{
 const row=await getInvoice(session,invoice),dispatch=await getInvoiceDispatch(session,invoice);
 if(!row||!dispatch||row.status!=='issued'||row.source!=='new_platform_issued'||!row.owner_user_id||(!session.admin&&row.owner_user_id!==session.user.id))return {ok:true,invoice,emailSent:false,message:'Invoice issued; delivery could not be prepared. Review the invoice.'};
 if(dispatch.status==='accepted')return {ok:true,invoice,emailSent:true,message:'Invoice already sent to the registered email.'};
 const email=emailConfig();if(!email)return {ok:true,invoice,emailSent:false,message:'Invoice generated. Email configuration is unavailable. Download your invoice from My Account.'};
 if(dispatch.status!=='ready')return {ok:true,invoice,emailSent:false,message:'Invoice generated. Email delivery has not been confirmed. Download your invoice; the Secretariat can check delivery.'};
 try{
  const pdf=await renderInvoice(row,dispatch.payment_details);
  if(!await patch(invoice,'ready',{status:'sending',claimed_at:new Date().toISOString()}))return {ok:true,invoice,emailSent:false,message:'Invoice exists; another delivery attempt is being processed.'};
  let accepted=false;
  try{
   const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+email.key,'Content-Type':'application/json','Idempotency-Key':'membership-invoice/'+invoice},body:JSON.stringify({from:email.from,to:[row.billed_to_email],subject:'PPPS Africa membership invoice — '+invoice,text:'Thank you for registering for PPPS Africa membership. Your selected membership type is '+row.membership_category+'. Your membership invoice is attached. The payment instructions are printed on the invoice. You can view your invoice securely in My Account: https://www.pppsafrica.org/account#invoices. Membership activation is subject to membership review and payment reconciliation.',attachments:[{filename:invoice+'.pdf',content:pdf.toString('base64')}]}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(16000)});
   const data=await response.json().catch(()=>null);accepted=response.ok&&typeof data?.id==='string';
   if(accepted){const recorded=await patch(invoice,'sending',{status:'accepted',accepted_at:new Date().toISOString(),provider_id:data.id});return {ok:true,invoice,emailSent:recorded,message:recorded?'Membership invoice sent to the registered email.':'Email accepted by Resend; delivery record requires reconciliation.'};}
   await patch(invoice,'sending',{status:response.status>=400&&response.status<500&&response.status!==409?'failed':'uncertain'});
   return {ok:true,invoice,emailSent:false,message:'Invoice issued, but email was not confirmed. Check Resend and the delivery record.'};
  }catch{if(!accepted)try{await patch(invoice,'sending',{status:'uncertain'});}catch{}return {ok:true,invoice,emailSent:false,message:'Invoice issued. Delivery is uncertain; check Resend before another send.'};}
 }catch{return {ok:true,invoice,emailSent:false,message:'Invoice issued, but email delivery could not be completed.'};}
}
