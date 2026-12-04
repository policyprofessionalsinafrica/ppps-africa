'use server';
import {currentSession,submitIntake,linkVerifiedMember} from '../../server/session';
import {revalidatePath} from 'next/cache';
export type IntakeState={ok:boolean;message:string};
export async function intakeAction(_state:IntakeState,form:FormData):Promise<IntakeState>{
 const session=await currentSession();if(!session)return {ok:false,message:'Sign in with a verified account first.'};
 const type=String(form.get('type')??''),topic=String(form.get('topic')??'').trim(),message=String(form.get('message')??'').trim(),ack=form.get('acknowledged')==='yes';
 if(!['account_access','membership_interest','conference_interest'].includes(type)||!topic||topic.length>120||!message||message.length>2000||!ack)return {ok:false,message:'Complete the request and consent field.'};
 if(type==='membership_interest'&&form.get('adult')!=='yes')return {ok:false,message:'Membership applicants must meet the original age eligibility requirement (18 or older).'};
 const ok=await submitIntake(session,{p_type:type,p_topic:topic,p_message:message,p_acknowledged:ack});if(ok)revalidatePath('/account/request');
 return {ok,message:ok?'Your request has been received. This is not a membership approval or confirmed event registration.':'Unable to submit. Check your session or daily request limit and try again.'};
}
export async function linkMemberAction(_state:IntakeState,form:FormData):Promise<IntakeState>{
 const session=await currentSession();if(!session?.admin)return {ok:false,message:'Not authorized.'};
 const member=String(form.get('member')??''),evidence=String(form.get('evidence')??'').trim(),ack=form.get('acknowledged')==='yes';
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(member)||evidence.length<8||evidence.length>500||!ack)return {ok:false,message:'Independent identity verification is required.'};
 const ok=await linkVerifiedMember(session,{p_member:member,p_evidence:evidence,p_acknowledged:ack});if(ok)revalidatePath('/admin/members/'+member);
 return {ok,message:ok?'Verified member account linked. Historical invoice ownership requires separate verification.':'No unique verified account matched this record, or the record is already linked.'};
}
