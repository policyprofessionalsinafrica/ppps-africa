import 'server-only';
import {getInvoice,getInvoiceDispatch,issueMembershipInvoice,confirmOwnInvoice,type Session} from './session';
import {paymentDetailsConfigured} from './invoice-payment-details';
import {renderInvoice} from './invoice-pdf.mjs';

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
 return {ok:false,message:'Invoice generation is temporarily unavailable. Check My Account before trying again.'};
}
async function readDownloadableInvoice(session:Session,invoice:string):Promise<InvoiceResult>{
 const [row,dispatch]=await Promise.all([getInvoice(session,invoice),getInvoiceDispatch(session,invoice)]);
 if(!row||!dispatch||row.status!=='issued'||row.source!=='new_platform_issued'||!row.owner_user_id||(!session.admin&&row.owner_user_id!==session.user.id))return {ok:false,message:'Invoice issued. Check My Account for download availability.'};
 return {ok:true,invoice,message:'Membership invoice generated. Download your invoice in My Account.'};
}

/** Best-effort copy of the issued invoice (PDF attached) to the applicant's own email address. */
export async function emailMemberInvoice(session:Session,invoice:string,name:string,planTitle:string):Promise<boolean>{
 const apiKey=process.env.RESEND_API_KEY?.trim(),sender=process.env.PPPS_RESEND_FROM?.trim();
 if(!apiKey||!sender||session.admin)return false;
 try{
  const [row,dispatch]=await Promise.all([getInvoice(session,invoice),getInvoiceDispatch(session,invoice)]);
  if(!row||!dispatch||row.owner_user_id!==session.user.id)return false;
  const pdf=Buffer.from(await renderInvoice(row,dispatch.payment_details)).toString('base64');
  const esc=(v:string)=>v.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c] as string));
  const amount='KSh '+new Intl.NumberFormat('en-KE',{maximumFractionDigits:0}).format(row.amount_minor/100);
  const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},body:JSON.stringify({
   from:sender,to:[row.billed_to_email],reply_to:'info@pppsk.org',subject:'Your PPPSK membership invoice '+invoice,
   html:'<p>Dear '+esc(name)+',</p><p>Thank you for applying for <strong>'+esc(planTitle)+'</strong> with the Public Policy Professionals Society of Kenya.</p><p>Your invoice <strong>'+esc(invoice)+'</strong> for <strong>'+amount+'</strong> is attached. The payment instructions are on the invoice. Your membership is activated once payment is received and reconciled.</p><p>To sign in to your account later, open <a href="https://www.pppsafrica.org/login/recover">Reset password</a> and enter this email address.</p><p>PPPSK Secretariat<br/>info@pppsk.org</p>',
   attachments:[{filename:invoice+'.pdf',content:pdf}]}),signal:AbortSignal.timeout(20000)});
  return r.ok;
 }catch{return false;}
}
