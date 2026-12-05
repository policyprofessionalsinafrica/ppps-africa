import 'server-only';
import {getInvoice,getInvoiceDispatch,issueMembershipInvoice,confirmOwnInvoice,type Session} from './session';
import {paymentDetailsConfigured} from './invoice-payment-details';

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
