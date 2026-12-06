'use server';
import {redirect} from 'next/navigation';
import {applicationAttachments,saveApplicationAttachments} from '../server/application-documents';
import {currentSession,submitRegistration,selectMembershipPlan,getRestoredRows,memberSelfMutation} from '../server/session';
import {sectors,experience,expertiseOptions,counties} from './options';
import {validConferenceReference} from '../server/conference-reference';
import {planById} from '../server/plan-catalogue';
import {needsPlanSelection} from '../server/membership-plan';
import type {MemberRecord,MemberProfile} from '../server/restored-types';
import {idTypes,validIdNumber,idHashKey,protectIdNumber} from '../server/id-number';
import {confirmMemberInvoice} from '../server/membership-invoice-email';
import {validPlanId,planConfirmationPath} from '../server/plan-confirmation';
export type RegistrationState={ok:boolean;message:string;email?:string};
export async function submitApplicationAction(_state:RegistrationState,form:FormData):Promise<RegistrationState>{
 const session=await currentSession();if(!session||session.admin)return {ok:false,message:'Sign in with your verified member account to continue.'};
 const read=(key:string)=>String(form.get(key)??'').trim();
 if(read('expected_email').toLowerCase()!==session.user.email?.trim().toLowerCase())return {ok:false,message:'Sign in with the same verified email address before submitting your application.'};
 const editing=read('edit_existing')==='yes';let saved:MemberProfile|null=null;
 if(editing){
  const members=await getRestoredRows<MemberRecord>(session,'ppps_members','select=source_record_id,membership_tier,legacy_status,membership_number,archived_at&owner_user_id=eq.'+encodeURIComponent(session.user.id)+'&limit=2');
  if(members?.length!==1||members[0].archived_at||needsPlanSelection(members[0]))return {ok:false,message:'No editable linked membership. Choose your plan or contact the Secretariat.'};
  const rows=await getRestoredRows<MemberProfile>(session,'ppps_member_profiles','select=county_region,sector,years_experience,expertise&member_id=eq.'+encodeURIComponent(members[0].source_record_id)+'&limit=1');
  if(rows===null)return {ok:false,message:'Saved profile is unavailable. Try again before editing.'};
  saved=rows[0]??null;
 }
 const first=read('first_name'),last=read('last_name'),name=[first,last].join(' ').trim(),birth=read('date_of_birth'),phone=read('phone');
 const choice=read('country_choice'),country=choice==='Other'?read('other_country'):choice,county=read('county_region');
 const now=new Date(),cutoff=new Date(Date.UTC(now.getUTCFullYear()-18,now.getUTCMonth(),now.getUTCDate())).toISOString().slice(0,10);
 if(!first||!last||first.length>100||last.length>100||name.length>200||!/^\d{4}-\d{2}-\d{2}$/.test(birth)||Number.isNaN(Date.parse(birth))||new Date(birth).toISOString().slice(0,10)!==birth||birth>cutoff||phone.length<5||phone.length>40||!['Kenya','Other'].includes(choice)||!country||country.length>100||form.get('declare')!=='yes')return {ok:false,message:'Complete the required personal and location details, age eligibility and declaration.'};
 if(choice==='Kenya'&&county&&!counties.some(x=>x===county)&&!(editing&&saved?.county_region===county))return {ok:false,message:'Choose a valid county.'};
 const conferenceReference=read('conference_reference');if(!validConferenceReference(conferenceReference))return {ok:false,message:'Enter a PPPSK-issued conference reference in the indicated format, or leave it blank.'};
 const profile:Record<string,unknown>={date_of_birth:birth,phone,country,county_region:county||null,...(form.has('conference_reference')?{conference_reference:conferenceReference||null}:{})};
 for(const key of ['gender','id_type','brief_profile','organisation','position','sector','years_experience','motivation']){const v=read(key);if(v.length>(['brief_profile','motivation'].includes(key)?10000:500))return {ok:false,message:'One of the profile fields is too long.'};profile[key]=v||null;}
 const expertise=[...new Set(form.getAll('expertise').map(v=>String(v).trim()))];
 if(!profile.gender||!profile.brief_profile||!profile.position||!profile.motivation||(!sectors.some(v=>v===profile.sector)&&!(editing&&saved?.sector===profile.sector))||(!experience.some(v=>v===profile.years_experience)&&!(editing&&saved?.years_experience===profile.years_experience))||!expertise.length||expertise.length>50||expertise.some(v=>v.length>100||!expertiseOptions.some(x=>x===v)&&!(editing&&saved?.expertise?.includes(v))))return {ok:false,message:'Complete your required professional details and select at least one area of expertise.'};
 profile.expertise=expertise;
 if(profile.id_type!==null&&!(idTypes as readonly string[]).includes(String(profile.id_type)))return {ok:false,message:'Choose a valid document type.'};
 // The raw ID number is hashed here and never leaves the server or reaches the database.
 const idNumber=read('id_number');
 if(!editing&&(!profile.id_type||!idNumber))return {ok:false,message:'Select your identity document type and enter its number.'};
 if(idNumber){
  if(!profile.id_type||!validIdNumber(String(profile.id_type),idNumber))return {ok:false,message:'Enter a valid National ID or passport number (letters and digits only).'};
  const key=idHashKey();if(!key)return {ok:false,message:'Identity verification is temporarily unavailable. Please try again later or contact the Secretariat.'};
  Object.assign(profile,protectIdNumber(profile.id_type as typeof idTypes[number],idNumber,key));
 }
 const attachments=await applicationAttachments(form);if(attachments.error)return {ok:false,message:attachments.error};
 if(editing){const ok=await memberSelfMutation(session,'ppps_member_self_edit',{p_name:name,p_profile:profile});if(ok){const uploaded=await saveApplicationAttachments(session,attachments.files);redirect(uploaded?'/account?profile_saved=1':'/account?document_upload=failed#documents');}return {ok:false,message:'Could not save your profile. Your existing membership is unchanged.'};}
 const preferred=read('preferred_plan');const savedPlan=session.user.user_metadata?.ppps_preferred_plan;const planId=validPlanId(preferred)?preferred:validPlanId(savedPlan)?savedPlan:null;const plan=planId?planById(planId):undefined;
 const result=await submitRegistration(session,name,profile);
 if(result==='created'){const uploaded=await saveApplicationAttachments(session,attachments.files);if(!uploaded){if(plan){const invoice=await confirmMemberInvoice(session,plan.tier);if(!invoice.ok)await selectMembershipPlan(session,plan.tier);}redirect('/account?document_upload=failed#documents');}if(plan){const invoice=await confirmMemberInvoice(session,plan.tier);if(!invoice.ok)await selectMembershipPlan(session,plan.tier);redirect(planConfirmationPath(plan.id));}redirect('/plans');}
 if(result==='already_linked')redirect('/account');
 if(result==='existing_record')return {ok:false,message:'An existing membership record requires administrator assignment. Please contact the Secretariat via your account request page. No duplicate application was created.'};
 return {ok:false,message:'Application could not be saved. Please check your details, sign in again if necessary, or contact support.'};
}
