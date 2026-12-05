'use server';
import {currentSession} from '../server/session';
import {issueDownloadableMembershipInvoice} from '../server/membership-invoice-email';
import {revalidatePath} from 'next/cache';
export async function issueInvoiceAction(_state:{ok:boolean;message:string;invoice?:string},form:FormData){
 const session=await currentSession();if(!session?.admin)return {ok:false,message:'Not authorized.'};
 const member=String(form.get('member')??'');if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(member)||form.get('ack')!=='yes')return {ok:false,message:'Confirm the approved invoice details.'};
 const result=await issueDownloadableMembershipInvoice(session,member);revalidatePath('/admin/members/'+member);revalidatePath('/admin/members/invoices');return result;
}
