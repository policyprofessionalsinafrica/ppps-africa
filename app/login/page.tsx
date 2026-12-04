import type {Metadata} from 'next';
import Link from 'next/link';
import {CoreIcon} from '../coreui-icon';
import {loginAction} from './actions';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Login'};
export default async function LoginPage({searchParams}:{searchParams:Promise<{error?:string}>}){const {error}=await searchParams;return <section className="auth-screen auth-login"><div className="auth-card"><Link className="auth-back" href="/"><CoreIcon name="arrow" size={14}/> Back to Home</Link><h1>Welcome back</h1><p>Sign in to your PPPSK account.</p>{error&&<p className="auth-notice" role="alert">Unable to sign in. Check your email and password and try again.</p>}<form className="auth-fields" action={loginAction}><label>Email address<input name="email" type="email" placeholder="Email address" required autoComplete="username" maxLength={254}/></label><label>Password<input name="password" type="password" placeholder="Password" required autoComplete="current-password" maxLength={1024}/></label><button className="auth-primary" type="submit">Login</button></form><p className="auth-bottom">Not yet a member? <Link href="/register">Register</Link></p><p className="auth-bottom">Need help? <Link href="/contact">Contact us</Link></p></div></section>}
