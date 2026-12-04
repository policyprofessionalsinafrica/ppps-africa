'use server';
import {currentSession,adminReview} from '../server/session';
import {revalidatePath} from 'next/cache';
export type ReviewState={ok:boolean;message:string};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function verifyInvoice(_state:ReviewState,form:FormData):Promise<ReviewState>{
 const s=await currentSession();if(!s?.admin)return {ok:false,message:'Not authorized.'};
 const member=String(form.get('member')??''),invoice=String(form.get('invoice')??''),note=String(form.get('note')??'').trim(),ack=form.get('ack')==='yes';
 if(!uuid.test(member)||!/^PPPSK-INV-[0-9]{4}-[0-9]+$/.test(invoice)||note.length<8||note.length>500||!ack)return {ok:false,message:'Complete independent verification.'};
 const ok=await adminReview(s,'ppps_link_verified_invoice',{p_invoice:invoice,p_member:member,p_evidence:note,p_acknowledged:ack});if(ok){revalidatePath('/admin/members/'+member);revalidatePath('/account');}
 return {ok,message:ok?'Invoice ownership verified and linked.':'Link rejected: check account verification, billing email and existing ownership.'};
}
export async function reviewRequest(_state:ReviewState,form:FormData):Promise<ReviewState>{
 const s=await currentSession();if(!s?.admin)return {ok:false,message:'Not authorized.'};
 const id=String(form.get('request')??''),status=String(form.get('status')??''),note=String(form.get('note')??'').trim();
 if(!uuid.test(id)||!['reviewed','closed'].includes(status)||note.length<5||note.length>500)return {ok:false,message:'Enter a review decision and note.'};
 const ok=await adminReview(s,'ppps_review_intake',{p_request:id,p_status:status,p_note:note});if(ok){revalidatePath('/admin/member-support');revalidatePath('/admin/conference/submissions');}
 return {ok,message:ok?'Review recorded. This does not approve membership or reserve an event place.':'Review could not be recorded. Refresh the record.'};
}
