'use server';
import {redirect} from 'next/navigation';
import {currentSession,submitRegistration,selectMembershipPlan} from '../server/session';
import {sectors,experience,expertiseOptions,counties} from './options';
import {planById} from '../server/plan-catalogue';
import {confirmMemberInvoice} from '../server/membership-invoice-email';
import {validPlanId,planConfirmationPath} from '../server/plan-confirmation';
export type RegistrationState={ok:boolean;message:string;email?:string};
export async function submitApplicationAction(_state:RegistrationState,form:FormData):Promise<RegistrationState>{
 const session=await currentSession();if(!session||session.admin)return {ok:false,message:'Sign in with your verified member account to continue.'};
 const read=(key:string)=>String(form.get(key)??'').trim();
 if(read('expected_email').toLowerCase()!==session.user.email?.trim().toLowerCase())return {ok:false,message:'Sign in with the same verified email address before submitting your application.'};
 const first=read('first_name'),last=read('last_name'),name=[first,last].join(' ').trim(),birth=read('date_of_birth'),phone=read('phone');
 const choice=read('country_choice'),country=choice==='Other'?read('other_country'):choice,county=read('county_region');
 const now=new Date(),cutoff=new Date(Date.UTC(now.getUTCFullYear()-18,now.getUTCMonth(),now.getUTCDate())).toISOString().slice(0,10);
 if(!first||!last||first.length>100||last.length>100||name.length>200||!/^\d{4}-\d{2}-\d{2}$/.test(birth)||Number.isNaN(Date.parse(birth))||new Date(birth).toISOString().slice(0,10)!==birth||birth>cutoff||phone.length<5||phone.length>40||!['Kenya','Other'].includes(choice)||!country||country.length>100||form.get('declare')!=='yes')return {ok:false,message:'Complete the required personal and location details, age eligibility and declaration.'};
 if(choice==='Kenya'&&county&&!counties.some(x=>x===county))return {ok:false,message:'Choose a valid county.'};
 const profile:Record<string,unknown>={date_of_birth:birth,phone,country,county_region:county||null};
 for(const key of ['gender','id_type','brief_profile','organisation','position','sector','years_experience','motivation']){const v=read(key);if(v.length>(['brief_profile','motivation'].includes(key)?10000:500))return {ok:false,message:'One of the profile fields is too long.'};profile[key]=v||null;}
 const expertise=[...new Set(form.getAll('expertise').map(v=>String(v).trim()))];
 if(!profile.gender||!profile.brief_profile||!profile.position||!profile.motivation||!sectors.some(v=>v===profile.sector)||!experience.some(v=>v===profile.years_experience)||!expertise.length||expertise.some(v=>!expertiseOptions.some(x=>x===v)))return {ok:false,message:'Complete your required professional details and select at least one area of expertise.'};
 profile.expertise=expertise;
 const preferred=read('preferred_plan');const saved=session.user.user_metadata?.ppps_preferred_plan;const planId=validPlanId(preferred)?preferred:validPlanId(saved)?saved:null;const plan=planId?planById(planId):undefined;
 const result=await submitRegistration(session,name,profile);
 if(result==='created'){if(plan){const invoice=await confirmMemberInvoice(session,plan.tier);if(!invoice.ok)await selectMembershipPlan(session,plan.tier);redirect(planConfirmationPath(plan.id));}redirect('/plans');}
 if(result==='already_linked')redirect('/account');
 if(result==='existing_record')return {ok:false,message:'An existing membership record requires administrator assignment. Please contact the Secretariat via your account request page. No duplicate application was created.'};
 return {ok:false,message:'Application could not be saved. Please check your details, sign in again if necessary, or contact support.'};
}
