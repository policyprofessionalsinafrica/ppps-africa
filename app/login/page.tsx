import {TurnstileWidget} from '../turnstile-widget';
import type {Metadata} from 'next';
import Link from 'next/link';
import {redirect} from 'next/navigation';
import {currentSession} from '../server/session';
import {loginAction} from './actions';
import {AuthShell} from '../auth/auth-shell';
import {PasswordField} from '../auth/password-field';
import {SignInButton} from './sign-in-button';
import {loginDestination,registrationPath} from '../server/plan-confirmation';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Login'};
export default async function LoginPage({searchParams}:{searchParams:Promise<{error?:string;next?:string}>}){
 const {error,next}=await searchParams;
 const enrolOffering=typeof next==='string'?/^\/academy\/enrol\?offering=([0-9a-f-]{36})/i.exec(next)?.[1]:undefined;
 const session=await currentSession();if(session)redirect(session.admin?'/admin':loginDestination(next));
 return <AuthShell><div className="auth-card-mark"><i className="bi bi-person-circle" aria-hidden="true"/></div><p className="auth-kicker">MEMBER PORTAL</p><h1>Welcome back.</h1><p className="auth-subtitle">Sign in to access your PPPSK account.</p>{error&&<p className="auth-notice" role="alert">Unable to sign in. Check your email and password or reset your password below.</p>}<form className="auth-fields" action={loginAction}><input type="hidden" name="next" value={typeof next==='string'&&loginDestination(next)!=='/account'?next:'account'}/><label>Email address<input name="email" type="email" placeholder="name@example.com" required autoComplete="username" maxLength={254}/></label><PasswordField/><TurnstileWidget/><div className="auth-options"><label className="auth-remember"><input type="checkbox" name="remember" value="yes"/> Remember me</label><Link href="/login/recover">Forgot password?</Link></div><SignInButton/></form><p className="auth-bottom">New to PPPSK? <Link href={enrolOffering?'/academy/enrol/signup?offering='+enrolOffering:registrationPath(typeof next==='string'&&next.startsWith('plan:')?next.slice(5):null)}>Create an account</Link></p><p className="auth-bottom auth-help">Need help? <Link href="/contact">Contact the Secretariat</Link></p></AuthShell>;
}
