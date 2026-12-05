import type {Metadata} from 'next';
import {AuthBrand} from '../auth/auth-shell';
import {RegistrationPreview} from './registration-preview';
import {currentSession,getRestoredRows} from '../server/session';
import {redirect} from 'next/navigation';
import {validPlanId,planConfirmationPath} from '../server/plan-confirmation';
import {planById} from '../server/plan-catalogue';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Register'};
export default async function RegisterPage({searchParams}:{searchParams:Promise<{plan?:string}>}){
 const {plan:requested}=await searchParams;const session=await currentSession();if(session?.admin)redirect('/admin');
 const saved=session?.user.user_metadata?.ppps_preferred_plan;
 const planId=validPlanId(requested)?requested:validPlanId(saved)?saved:null;
 const plan=planId?planById(planId):null;
 if(session){const members=await getRestoredRows<{source_record_id:string}>(session,'ppps_members','select=source_record_id&owner_user_id=eq.'+encodeURIComponent(session.user.id)+'&limit=1');if(members?.length)redirect(planId?planConfirmationPath(planId):'/account');}
 return <section className="auth-screen auth-register auth-modern"><div className="auth-register-layout"><AuthBrand register/><div className="auth-register-scroll" role="region" aria-label="Membership registration form" tabIndex={0}><RegistrationPreview signedIn={Boolean(session)} email={session?.user.email} plan={plan?{id:plan.id,title:plan.title,fee:plan.fee}:undefined}/></div></div></section>
}
