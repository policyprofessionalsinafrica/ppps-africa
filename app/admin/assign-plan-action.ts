'use server';
import {currentSession,assignRegisteredPlan} from '../server/session';
import {planById} from '../server/plan-catalogue';
import {revalidatePath} from 'next/cache';
export async function assignPlanAction(_state:{ok:boolean;message:string},form:FormData){
 const session=await currentSession();if(!session?.admin)return {ok:false,message:'Not authorized.'};
 const member=String(form.get('member')??''),plan=planById(String(form.get('plan')??''));
 if(!plan||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(member)||form.get('ack')!=='yes')return {ok:false,message:'Choose a plan and confirm assignment.'};
 const ok=await assignRegisteredPlan(session,member,plan.tier);if(ok){revalidatePath('/admin/members/'+member);revalidatePath('/admin/members');}
 return {ok,message:ok?'Membership plan and annual fee assigned. The member can confirm the plan to generate their invoice.':'Plan assignment unavailable. An existing invoice, membership number or payment may require reconciliation first.'};
}
