'use server';
import {redirect} from 'next/navigation';
import {signIn,signOut} from '../server/session';
export async function loginAction(data:FormData){
 const next=data.get('next')==='plans'?'/plans':'/account';
 const email=String(data.get('email')??'').trim();const password=String(data.get('password')??'');
 if(!email||!email.includes('@')||email.length>254||!password||password.length>1024)redirect('/login?error=1');
 const session=await signIn(email,password,data.get('remember')==='yes');
 if(!session)redirect('/login?error=1');
 redirect(session.admin?'/admin':next);
}
export async function logoutAction(){await signOut();redirect('/login');}
