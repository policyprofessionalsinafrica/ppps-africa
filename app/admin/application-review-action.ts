'use server';
import {currentSession,reviewRegistration} from '../server/session';
import {revalidatePath} from 'next/cache';
import {plans} from '../server/plan-catalogue';
import {issueDownloadableMembershipInvoice} from '../server/membership-invoice-email';
export async function reviewApplicationAction(_state:{ok:boolean;message:string},form:FormData){
 const s=await currentSession();if(!s?.admin)return {ok:false,message:'Not authorized.'};
 const member=String(form.get('member')??''),decision=String(form.get('decision')??''),tier=String(form.get('tier')??'').trim(),fee=Number(form.get('fee'));
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(member)||!['approve','reject'].includes(decision)||form.get('confirm')!=='yes'||(decision==='approve'&&(!tier||tier.length>100||!Number.isFinite(fee)||fee<=0||fee>10000000)))return {ok:false,message:'Confirm the review, decision and approved membership fee.'};
 const plan=plans.find(p=>p.tier===tier);if(decision==='approve'&&((!plan&&tier!=='Corporate')||(plan&&Math.round(fee*100)!==plan.fee)||(tier==='Corporate'&&fee<25000)))return {ok:false,message:'Choose a published tier and its correct fee.'};
 const ok=await reviewRegistration(s,member,decision as 'approve'|'reject',decision==='approve'?tier:null,decision==='approve'?Math.round(fee*100):null);
 if(ok){revalidatePath('/admin/members/'+member);revalidatePath('/admin/members');revalidatePath('/admin/members/pending');}
 if(ok&&decision==='approve'){const delivery=await issueDownloadableMembershipInvoice(s,member);return {ok:true,message:'Application approved. '+delivery.message};}
 return {ok,message:ok?'Application rejected.':'Review failed. Check that the application is still pending and reconcile any conflicting issued invoice before changing the tier or rejecting.'};
}
