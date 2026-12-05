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
export async function issueAndEmailMembershipInvoice(session:Session,member:string):Promise<{ok:boolean;message:string;invoice?:string}>{
 if(!session.admin)return {ok:false,message:'Not authorized.'};
 const details=paymentDetailsConfigured(),email=emailConfig();
 if(!details||!email)return {ok:false,message:'Invoice not issued: approved payment details and private email configuration are required.'};
 const invoice=await issueMembershipInvoice(session,member,details);if(!invoice)return {ok:false,message:'Invoice unavailable. Check approved membership, verified login, amount and existing billing records.'};
 const row=await getInvoice(session,invoice),dispatch=await getInvoiceDispatch(session,invoice);
 if(!row||!dispatch||row.status!=='issued'||row.source!=='new_platform_issued'||!row.owner_user_id)return {ok:false,invoice,message:'Invoice issued; delivery could not be prepared. Review the invoice.'};
 if(dispatch.status==='accepted')return {ok:true,invoice,message:'Invoice already sent to the member’s registered email.'};
 if(dispatch.status!=='ready')return {ok:false,invoice,message:'Invoice exists; email delivery requires reconciliation. Check Resend before retrying.'};
 try{
  const pdf=await renderInvoice(row,dispatch.payment_details);
  if(!await patch(invoice,'ready',{status:'sending',claimed_at:new Date().toISOString()}))return {ok:false,invoice,message:'Invoice exists; another delivery attempt is being processed.'};
  let accepted=false;
  try{
   const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+email.key,'Content-Type':'application/json','Idempotency-Key':'membership-invoice/'+invoice},body:JSON.stringify({from:email.from,to:[row.billed_to_email],subject:'PPPS Africa membership invoice — '+invoice,text:'Thank you for registering for PPPS Africa membership. Your approved membership type is '+row.membership_category+'. Your membership invoice is attached. The payment instructions are printed on the invoice. You can view your invoice securely in My Account: https://www.pppsafrica.org/account#invoices. Membership activation follows payment reconciliation.',attachments:[{filename:invoice+'.pdf',content:pdf.toString('base64')}]}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(16000)});
   const data=await response.json().catch(()=>null);accepted=response.ok&&typeof data?.id==='string';
   if(accepted){const recorded=await patch(invoice,'sending',{status:'accepted',accepted_at:new Date().toISOString(),provider_id:data.id});return {ok:recorded,invoice,message:recorded?'Membership invoice sent to the registered email.':'Email accepted by Resend; delivery record requires reconciliation.'};}
   await patch(invoice,'sending',{status:response.status>=400&&response.status<500&&response.status!==409?'failed':'uncertain'});
   return {ok:false,invoice,message:'Invoice issued, but email was not confirmed. Check Resend and the delivery record.'};
  }catch{if(!accepted)try{await patch(invoice,'sending',{status:'uncertain'});}catch{}return {ok:false,invoice,message:'Invoice issued. Delivery is uncertain; check Resend before another send.'};}
 }catch{return {ok:false,invoice,message:'Invoice issued, but email delivery could not be completed.'};}
}
