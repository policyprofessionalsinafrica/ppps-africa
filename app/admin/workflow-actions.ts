'use server';
import {currentSession,adminStorage,workflowRpc,memberHistory,paymentSubmissions,internalNotes,getInvoice,getRestoredRows,type StatusHistoryRow,type PaymentSubmission} from '../server/session';
import type {MemberRecord} from '../server/restored-types';
import {emailAdmitted,emailActionRequired,emailRejected} from '../server/membership-emails';
import {revalidatePath} from 'next/cache';
import {markInvoicesPaidAction} from './payment-actions';
export type WorkflowResult={ok:boolean;message:string;membershipNumber?:string;name?:string};
export type WorkflowData={history:StatusHistoryRow[];notes:{id:string;note:string;actor_label:string;created_at:string}[];submissions:PaymentSubmission[]};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const errors:Record<string,string>={not_in_queue:'This application is not in a state that allows that action (it may already have been decided).',payment_not_acknowledged:'Payment has not been acknowledged yet. Acknowledge the payment under Payments first.',no_tier:'The application has no membership category.',comment_required:'A comment is required for this decision.',unavailable:'The service is unavailable. Try again.',invalid:'Invalid request.'};
const refresh=(m:string)=>{revalidatePath('/admin/members/'+m);revalidatePath('/admin/members');revalidatePath('/admin/members/pending');revalidatePath('/admin','layout');};
export async function loadWorkflowAction(member:string):Promise<WorkflowData|null>{
 const s=await currentSession();if(!s?.admin||!uuid.test(member))return null;
 const [history,notes,submissions]=await Promise.all([memberHistory(s,member),internalNotes(s,member),paymentSubmissions(s,'&member_id=eq.'+member)]);
 if(!history)return null;return {history,notes:notes??[],submissions:submissions??[]};
}
export async function startReviewAction(member:string):Promise<WorkflowResult>{
 const s=await currentSession();if(!s?.admin||!uuid.test(member))return {ok:false,message:'Not authorized.'};
 const r=await workflowRpc(s,'ppps_admin_start_review',{p_member:member});refresh(member);
 return r.ok?{ok:true,message:'Review started. Status is now UNDER REVIEW.'}:{ok:false,message:errors[String(r.error)]??'Could not start the review.'};
}
export async function addNoteAction(member:string,note:string):Promise<WorkflowResult>{
 const s=await currentSession();if(!s?.admin||!uuid.test(member))return {ok:false,message:'Not authorized.'};
 const r=await workflowRpc(s,'ppps_admin_add_internal_note',{p_member:member,p_note:note});
 return r.ok?{ok:true,message:'Internal note saved.'}:{ok:false,message:errors[String(r.error)]??'Note not saved.'};
}
/** Admits the applicant. The client then issues and releases the certificate and calls sendAdmittedEmailAction. */
export async function admitAction(member:string,note:string):Promise<WorkflowResult>{
 const s=await currentSession();if(!s?.admin||!uuid.test(member))return {ok:false,message:'Not authorized.'};
 const r=await workflowRpc(s,'ppps_admin_admit_member',{p_member:member,p_note:note});refresh(member);
 return r.ok?{ok:true,message:'Admitted. Membership number '+String(r.membership_number)+'.',membershipNumber:String(r.membership_number),name:String(r.name)}:{ok:false,message:errors[String(r.error)]??'Admission failed.'};
}
export async function sendAdmittedEmailAction(member:string):Promise<WorkflowResult>{
 const s=await currentSession();if(!s?.admin||!uuid.test(member))return {ok:false,message:'Not authorized.'};
 const rows=await getRestoredRows<MemberRecord>(s,'ppps_members','select=source_record_id,full_name,email,membership_tier,annual_fee_minor,legacy_status,membership_number,joined_on&source_record_id=eq.'+member+'&limit=1');
 const m=rows?.[0];if(!m||m.legacy_status!=='active'||!m.membership_number)return {ok:false,message:'Member is not admitted.'};
 let certificate:{filename:string;content:string}|undefined;
 try{
  const prefix='certificates/'+member;
  const list=await adminStorage(s,'object/list/ppps-private-documents',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefix,limit:20,offset:0,sortBy:{column:'created_at',order:'desc'}})});
  const files=list.ok?await list.json():[];const newest=Array.isArray(files)?files.find((f:{name?:string})=>typeof f.name==='string'&&f.name.endsWith('.pdf')):null;
  if(newest){const file=await adminStorage(s,'object/authenticated/ppps-private-documents/'+prefix+'/'+newest.name);
   if(file.ok){const buf=Buffer.from(await file.arrayBuffer());if(buf.length<4*1024*1024)certificate={filename:'PPPSK-Membership-Certificate-'+m.membership_number.replace(/[^A-Za-z0-9._-]/g,'-')+'.pdf',content:buf.toString('base64')};}}
 }catch{}
 const sent=await emailAdmitted(m.email,m.full_name,m.membership_tier??'Member',m.membership_number,certificate);
 return {ok:sent,message:sent?'Admission email sent to '+m.email+(certificate?' with the certificate attached.':' (certificate not attached; it is available on the member dashboard).'):'Admission email could not be sent. Check the email service configuration.'};
}
export async function pendAction(member:string,comment:string):Promise<WorkflowResult>{
 const s=await currentSession();if(!s?.admin||!uuid.test(member))return {ok:false,message:'Not authorized.'};
 const r=await workflowRpc(s,'ppps_admin_pend_member',{p_member:member,p_comment:comment});refresh(member);
 if(!r.ok)return {ok:false,message:errors[String(r.error)]??'Could not send the application back.'};
 const sent=await emailActionRequired(String(r.email),String(r.name),comment.trim());
 return {ok:true,message:'Application sent back to the applicant (ACTION REQUIRED).'+(sent?' Email sent.':' The email could not be sent; the applicant will still see your comments on their dashboard.')};
}
export async function rejectAction(member:string,reason:string):Promise<WorkflowResult>{
 const s=await currentSession();if(!s?.admin||!uuid.test(member))return {ok:false,message:'Not authorized.'};
 const r=await workflowRpc(s,'ppps_admin_reject_member',{p_member:member,p_reason:reason});refresh(member);
 if(!r.ok)return {ok:false,message:errors[String(r.error)]??'Could not reject the application.'};
 const sent=await emailRejected(String(r.email),String(r.name),reason.trim());
 return {ok:true,message:'Application rejected.'+(sent?' Email sent.':' The email could not be sent.')};
}

/** The ACKNOWLEDGE PAYMENT step from the member page: marks the membership invoice paid and notifies the applicant. */
export async function acknowledgePaymentAction(member:string,invoice:string,method:string,reference:string):Promise<WorkflowResult>{
 const s=await currentSession();if(!s?.admin||!uuid.test(member))return {ok:false,message:'Not authorized.'};
 if(!/^PPPSK-INV-[0-9]{4}-[0-9]+$/.test(invoice))return {ok:false,message:'Invalid invoice number.'};
 const [row,members]=await Promise.all([getInvoice(s,invoice),getRestoredRows<MemberRecord>(s,'ppps_members','select=source_record_id,full_name,email,owner_user_id,archived_at&source_record_id=eq.'+member+'&limit=1')]);
 const m=members?.[0];
 if(!row||!m||m.archived_at||row.subject!=='membership')return {ok:false,message:'Could not verify the membership invoice for this applicant.'};
 if(!row.owner_user_id||row.owner_user_id!==m.owner_user_id)return {ok:false,message:'Link this invoice to the correct applicant account before acknowledging payment.'};
 if(row.status==='paid'&&row.receipt_number){refresh(member);revalidatePath('/account');return {ok:true,message:'Invoice already marked as PAID. Receipt: '+row.receipt_number+'. It is available in the member account under Invoices & receipts.'};}
 if(row.status!=='issued'&&row.status!=='draft')return {ok:false,message:'This invoice cannot be marked paid in its current status.'};
 const r=await markInvoicesPaidAction([invoice],method,reference,true);refresh(member);
 if(!r.ok)return r;
 revalidatePath('/account');
 return {ok:true,message:'Payment acknowledged. Invoice '+invoice+' successfully marked as PAID. '+r.message+' The member can view and download the paid invoice under Invoices & receipts in My Account. Admission remains a separate review decision.'};
}
