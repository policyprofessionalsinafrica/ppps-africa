'use server';
import {currentSession,submitPaymentConfirmation} from '../server/session';
import {revalidatePath} from 'next/cache';
export type PaymentResult={ok:boolean;message:string};
export async function confirmPaymentAction(_state:PaymentResult,form:FormData):Promise<PaymentResult>{
 const session=await currentSession();if(!session?.admin)return {ok:false,message:'You are not authorized to confirm payments.'};
 const invoice=String(form.get('invoice')??''),receipt=String(form.get('receipt')??'').trim().toUpperCase(),amount=String(form.get('amount')??'').trim(),method=String(form.get('method')??''),reference=String(form.get('reference')??'').trim(),ack=form.get('acknowledged')==='yes';
 if(!/^PPPSK-INV-[0-9]{4}-[0-9]+$/.test(invoice)||!/^PPPSK-RCP-[0-9]{4}-[0-9]{6,}$/.test(receipt)||!/^\d+(?:\.\d{1,2})?$/.test(amount)||!['bank','mpesa','card','other'].includes(method)||reference.length<3||reference.length>160||!ack)return {ok:false,message:'Complete all verified payment details and the acknowledgement.'};
 const minor=Math.round(Number(amount)*100);if(!Number.isSafeInteger(minor)||minor<=0)return {ok:false,message:'Invalid payment amount.'};
 const ok=await submitPaymentConfirmation(session,{p_invoice:invoice,p_receipt:receipt,p_amount_minor:minor,p_method:method,p_reference:reference,p_acknowledged:ack});
 if(!ok)return {ok:false,message:'Payment was not confirmed. Check the current invoice status, exact amount, receipt uniqueness and payment reference.'};
 revalidatePath('/admin','layout');return {ok:true,message:'Payment recorded. Membership invoices enter certificate review; no certificate is issued without verification.'};
}
