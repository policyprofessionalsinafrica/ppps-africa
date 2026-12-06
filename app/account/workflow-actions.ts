'use server';
import {currentSession,workflowRpc} from '../server/session';
import {revalidatePath} from 'next/cache';
export type AppResult={ok:boolean;message:string};
export async function submitPaymentAction(_s:AppResult,form:FormData):Promise<AppResult>{
 const s=await currentSession();if(!s||s.admin)return {ok:false,message:'Please sign in.'};
 const invoice=String(form.get('invoice')??''),method=String(form.get('method')??''),reference=String(form.get('reference')??'').trim();
 if(!/^PPPSK-INV-[0-9]{4}-[0-9]+$/.test(invoice)||!['bank','mpesa','card','other'].includes(method)||reference.length<3||reference.length>160)return {ok:false,message:'Choose a payment method and enter the payment reference (at least 3 characters).'};
 const r=await workflowRpc(s,'ppps_member_submit_payment',{p_invoice:invoice,p_method:method,p_reference:reference,p_proof_path:null});
 revalidatePath('/account');
 return r.ok?{ok:true,message:'Payment reference received. The Secretariat will acknowledge your payment and move your application to verification.'}:{ok:false,message:r.error==='limit'?'Too many submissions today. Try again tomorrow.':'We could not record this. Check that the invoice is still pending payment.'};
}
export async function resubmitAction(_s:AppResult,form:FormData):Promise<AppResult>{
 const s=await currentSession();if(!s||s.admin)return {ok:false,message:'Please sign in.'};
 const note=String(form.get('note')??'').trim();
 if(note.length<3||note.length>4000)return {ok:false,message:'Describe what you have corrected or added (at least a few words).'};
 const r=await workflowRpc(s,'ppps_member_resubmit',{p_note:note});revalidatePath('/account');
 return r.ok?{ok:true,message:'Application resubmitted. It is back in the verification queue.'}:{ok:false,message:'This application cannot be resubmitted right now.'};
}
