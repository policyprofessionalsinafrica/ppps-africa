import type {Metadata} from 'next';
import {AuthBrand} from '../auth/auth-shell';
import {RegistrationPreview} from './registration-preview';
import {currentSession,getRestoredRows} from '../server/session';
import {redirect} from 'next/navigation';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Register'};
export default async function RegisterPage(){const session=await currentSession();if(session?.admin)redirect('/admin');if(session){const members=await getRestoredRows<{source_record_id:string}>(session,'ppps_members','select=source_record_id&owner_user_id=eq.'+encodeURIComponent(session.user.id)+'&limit=1');if(members?.length)redirect('/account');}return <section className="auth-screen auth-register auth-modern"><div className="auth-register-layout"><AuthBrand register/><div className="auth-register-scroll" role="region" aria-label="Membership registration form" tabIndex={0}><RegistrationPreview signedIn={Boolean(session)} email={session?.user.email}/></div></div></section>}
