'use server';
import {currentSession,submitPaymentConfirmation,markInvoicesPaid} from '../server/session';
import {revalidatePath} from 'next/cache';
import {emailPaymentAcknowledged} from '../server/membership-emails';
export type PaymentResult={ok:boolean;message:string};
export async function confirmPaymentAction(_state:PaymentResult,form:FormData):Promise<PaymentResult>{
 const session=await currentSession();if(!session?.admin)return {ok:false,message:'You are not authorized to confirm payments.'};
 const invoice=String(form.get('invoice')??''),receipt=String(form.get('receipt')??'').trim().toUpperCase(),amount=String(form.get('amount')??'').trim(),method=String(form.get('method')??''),reference=String(form.get('reference')??'').trim(),ack=form.get('acknowledged')==='yes';
 if(!/^PPPSK-INV-[0-9]{4}-[0-9]+$/.test(invoice)||!/^PPPSK-RCP-[0-9]{4}-[0-9]{6,}$/.test(receipt)||!/^\d+(?:\.\d{1,2})?$/.test(amount)||!['bank','mpesa','card','other'].includes(method)||reference.length<3||reference.length>160||!ack)return {ok:false,message:'Complete all verified payment details and the acknowledgement.'};
 const minor=Math.round(Number(amount)*100);if(!Number.isSafeInteger(minor)||minor<=0)return {ok:false,message:'Invalid payment amount.'};
 const ok=await submitPaymentConfirmation(session,{p_invoice:invoice,p_receipt:receipt,p_amount_minor:minor,p_method:method,p_reference:reference,p_acknowledged:ack});
 if(!ok)return {ok:false,message:'Payment was not confirmed. Check the current invoice status, exact amount, receipt uniqueness and payment reference.'};
 revalidatePath('/admin','layout');return {ok:true,message:'Payment recorded. Applicants are moved to the verification queue; no membership is activated until the Secretariat admits them.'};
}

export async function markInvoicesPaidAction(invoices:string[],method:string,reference:string,acknowledged:boolean):Promise<PaymentResult>{
 const session=await currentSession();if(!session?.admin)return {ok:false,message:'You are not authorized to mark invoices paid.'};
 const list=[...new Set(invoices)].filter(x=>/^PPPSK-INV-[0-9]{4}-[0-9]+$/.test(x));const ref=reference.trim();
 if(!list.length||list.length>100||!['bank','mpesa','card','other'].includes(method)||ref.length<3||ref.length>160||acknowledged!==true)return {ok:false,message:'Select invoices, choose a payment method, enter the payment reference and tick the acknowledgement.'};
 const res=await markInvoicesPaid(session,{p_invoices:list,p_method:method,p_reference:ref,p_acknowledged:true});
 if(!res)return {ok:false,message:'Not marked paid. Only draft or issued invoices can be marked paid; nothing was changed.'};
 const day=(d:string)=>new Date(d+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
 let message=res.receipts.length+' invoice(s) marked paid. Receipts: '+res.receipts.join(', ')+'.';
 if(res.activated.length)message+=' Membership activated: '+res.activated.map(a=>a.member+' — '+a.tier+', active until '+day(a.expires_on)).join('; ')+'.';
 if(res.not_activated.length)message+=' Paid but not activated: '+res.not_activated.map(a=>a.invoice+' ('+a.reason+')').join('; ')+'.';
 if(res.verification.length){message+=' Moved to the verification queue: '+res.verification.map(v=>v.member).join(', ')+'.';const sent=await Promise.all(res.verification.map(v=>emailPaymentAcknowledged(v.email,v.member)));if(sent.some(x=>!x))message+=' (Some acknowledgement emails could not be sent.)';}
 revalidatePath('/admin','layout');return {ok:true,message};
}
