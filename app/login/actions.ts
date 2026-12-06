'use server';
import {rateLimited} from '../server/rate-limit';
import {humanCheck} from '../server/turnstile';
import {redirect} from 'next/navigation';
import {signIn,signOut} from '../server/session';
import {loginDestination} from '../server/plan-confirmation';
export async function loginAction(data:FormData){
 const nextValue=data.get('next');const next=loginDestination(nextValue);const errorUrl='/login?error=1'+(next!=='/account'?'&next='+encodeURIComponent(String(nextValue)):'');
 if(await rateLimited('login',10,600)||!await humanCheck(data))redirect(errorUrl);
 const email=String(data.get('email')??'').trim();const password=String(data.get('password')??'');
 if(!email||!email.includes('@')||email.length>254||!password||password.length>1024)redirect(errorUrl);
 const session=await signIn(email,password,data.get('remember')==='yes');
 if(!session)redirect(errorUrl);
 redirect(session.admin?'/admin':next);
}
export async function logoutAction(){await signOut();redirect('/login');}
