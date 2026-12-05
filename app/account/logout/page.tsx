import Link from 'next/link';
import {redirect} from 'next/navigation';
import {currentSession} from '../../server/session';
import {logoutAction} from '../../login/actions';
import {AuthShell} from '../../auth/auth-shell';
export const dynamic='force-dynamic';
export const metadata={title:'Sign out',robots:{index:false,follow:false}};
export default async function LogoutPage(){
 const session=await currentSession();if(!session)redirect('/login');
 return <AuthShell><div className="auth-card-mark"><i className="bi bi-box-arrow-right" aria-hidden="true"/></div><h1>Sign out?</h1><p className="auth-subtitle">End your session on this device.</p><form action={logoutAction} className="auth-fields"><button type="submit" className="auth-primary">Sign out</button><Link className="auth-secondary" href={session.admin?'/admin':'/account'}>Cancel</Link></form></AuthShell>;
}
