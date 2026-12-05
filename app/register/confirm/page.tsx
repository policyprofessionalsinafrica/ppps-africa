import type {Metadata} from 'next';
import {AuthBrand} from '../../auth/auth-shell';
import {currentSession} from '../../server/session';
import {ConfirmEmail} from './confirm-email';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Confirm your email',robots:{index:false,follow:false}};
export default async function ConfirmRegistration(){
 const session=await currentSession();
 return <section className="auth-screen auth-register auth-modern"><div className="auth-register-layout"><AuthBrand register/><div className="auth-register-scroll" role="region" aria-label="Confirm email"><ConfirmEmail signedIn={Boolean(session)} admin={Boolean(session?.admin)}/></div></div></section>;
}
