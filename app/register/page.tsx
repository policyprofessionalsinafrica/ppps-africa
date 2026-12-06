import type {Metadata} from 'next';
export const maxDuration=60;
import {asset} from '../home-assets';
import {RegistrationPreview} from './registration-preview';
import {currentSession,getRestoredRows} from '../server/session';
import {redirect} from 'next/navigation';
import {validPlanId,planConfirmationPath} from '../server/plan-confirmation';
import {planById,plans} from '../server/plan-catalogue';
import {needsPlanSelection} from '../server/membership-plan';
import type {MemberRecord,MemberProfile} from '../server/restored-types';
import {splitSavedName,type SavedDetails} from './saved-details';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Register',robots:{index:false,follow:false}};
export default async function RegisterPage({searchParams}:{searchParams:Promise<{plan?:string;edit?:string}>}){
 const {plan:requested,edit}=await searchParams;const session=await currentSession();if(session?.admin)redirect('/admin');
 const preference=session?.user.user_metadata?.ppps_preferred_plan;
 const planId=validPlanId(requested)?requested:validPlanId(preference)?preference:null;
 let plan=planId?planById(planId):undefined;let details:SavedDetails|undefined;
 if(session){
  const members=await getRestoredRows<MemberRecord>(session,'ppps_members','select=source_record_id,full_name,membership_tier,annual_fee_minor,legacy_status,membership_number,archived_at&owner_user_id=eq.'+encodeURIComponent(session.user.id)+'&limit=2');
  if(members===null||members.length>1)redirect('/account');
  const member=members[0];
  if(member){
   if(member.archived_at)redirect('/account');
   if(edit!=='1'&&validPlanId(requested))redirect(planConfirmationPath(requested));
   if(needsPlanSelection(member))redirect('/plans');
   const rows=await getRestoredRows<SavedDetails['profile']>(session,'ppps_member_profiles','select=gender,date_of_birth,phone,id_type,id_number_hint,conference_reference,country,county_region,brief_profile,organisation,position,sector,years_experience,expertise,motivation&member_id=eq.'+encodeURIComponent(member.source_record_id)+'&limit=1');
   if(rows===null)redirect('/account');
   details={...splitSavedName(member.full_name),profile:rows[0]??null};
   plan=plans.find(p=>p.tier===member.membership_tier);
   // Existing member's actual fee is authoritative, not a stale signup preference.
   return <section className="auth-screen auth-register auth-modern auth-registration-reference"><RegistrationPreview logo={asset('pppsklogo')} signedIn email={session.user.email} plan={member.membership_tier?{id:plan?.id??'',title:plan?.title??member.membership_tier,fee:member.annual_fee_minor??plan?.fee??0}:undefined} savedDetails={details}/></section>;
  }
 }
 // New applicants choose a membership plan first; /plans links back here with ?plan=.
 if(!plan)redirect('/plans');
 return <section className="auth-screen auth-register auth-modern auth-registration-reference"><RegistrationPreview logo={asset('pppsklogo')} signedIn={Boolean(session)} email={session?.user.email} plan={plan?{id:plan.id,title:plan.title,fee:plan.fee}:undefined}/></section>
}
