'use server';
import {rateLimited} from '../../server/rate-limit';
import {humanCheck,HUMAN_ERROR} from '../../server/turnstile';
import {redirect} from 'next/navigation';
import {ensureAccountForMember,requestPasswordRecovery,resetPasswordFromLink,completePasswordRecovery,signIn} from '../../server/session';
export type RecoveryState={ok:boolean;message:string};
const validEmail=(s:string)=>s.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
export async function startRecovery(_state:RecoveryState,form:FormData):Promise<RecoveryState>{
 const email=String(form.get('email')??'').trim();if(!validEmail(email))return {ok:false,message:'Enter a valid email address.'};
 if(await rateLimited('recover',5,900))return {ok:false,message:'Too many reset requests. Please wait 15 minutes and try again.'};
 if(!await humanCheck(form))return {ok:false,message:HUMAN_ERROR};
 await ensureAccountForMember(email);await requestPasswordRecovery(email);return {ok:true,message:'If an eligible account exists, a secure password-reset link will arrive by email. Check your inbox and spam folder. If it does not arrive, try again later or contact support.'};
}
export async function finishRecovery(_state:RecoveryState,form:FormData):Promise<RecoveryState>{
 const password=String(form.get('password')??''),confirm=String(form.get('confirm')??''),hash=String(form.get('token_hash')??''),remember=form.get('remember')==='yes';
 if(password.length<12||password.length>128||password!==confirm)return {ok:false,message:'Enter matching passwords of 12–128 characters.'};
 if(hash){
  if(!/^(?:pkce_)?[a-f0-9]{56,64}$/i.test(hash))return {ok:false,message:'Invalid or expired reset link. Request a new one.'};
  const session=await resetPasswordFromLink(hash,password,remember);
  if(!session)return {ok:false,message:'Unable to complete password reset. Request a fresh link, or try signing in with the new password.'};
  redirect(session.admin?'/admin':'/account');
 }
 const email=String(form.get('email')??'').trim(),token=String(form.get('code')??'').trim();
 if(!validEmail(email)||!/^\d{6,10}$/.test(token))return {ok:false,message:'Enter the email and recovery code.'};
 const mode=form.get('mode')==='invite'?'invite':'recovery';
 if(!await completePasswordRecovery(email,token,password,mode))return {ok:false,message:'Code expired or invalid. Request a new reset link.'};
 const session=await signIn(email,password,remember);if(!session)redirect('/login');
 redirect(session.admin?'/admin':'/account');
}
