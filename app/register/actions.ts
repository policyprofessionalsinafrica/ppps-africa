'use server';
import {redirect} from 'next/navigation';
import {currentSession,registerEmail,resendRegistrationCode,verifyRegistrationCode,submitRegistration} from '../server/session';
export type RegistrationState={ok:boolean;message:string;email?:string};
const emailValid=(v:string)=>v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
export async function createRegistrationAccount(_state:RegistrationState,form:FormData):Promise<RegistrationState>{
 const email=String(form.get('email')??'').trim().toLowerCase(),password=String(form.get('password')??'');
 if(!emailValid(email)||password.length<12||password.length>128||password!==form.get('confirm')||form.get('adult')!=='yes')return {ok:false,message:'Enter a valid email, matching passwords of 12–128 characters, and confirm eligibility.'};
 const result=await registerEmail(email,password);
 if(result==='signed_in')redirect('/account?welcome=1');
 if(result==='rate_limit')return {ok:false,email,message:'Too many attempts. Wait before trying again, or sign in if you already registered.'};
 if(result==='unavailable')return {ok:false,email,message:'Registration or email delivery is temporarily unavailable. Your signup has not been confirmed. Please try again later or contact support.'};
 if(result==='invalid')return {ok:false,email,message:'Signup was not accepted. Check your email and password, or use Sign in or Forgot password if you already have an account.'};
 return {ok:true,email,message:'Check your inbox for a verification code. If you already have an account, sign in or reset your password instead.'};
}
export async function resendCodeAction(_state:RegistrationState,form:FormData):Promise<RegistrationState>{
 const email=String(form.get('email')??'').trim().toLowerCase();
 if(!emailValid(email))return {ok:false,message:'Enter a valid email.'};
 const ok=await resendRegistrationCode(email);return {ok,message:ok?'If a pending registration exists, a new code has been requested.':'Unable to resend. Wait before trying again or contact support.'};
}
export async function verifyCodeAction(_state:RegistrationState,form:FormData):Promise<RegistrationState>{
 const email=String(form.get('email')??'').trim().toLowerCase(),code=String(form.get('code')??'').trim();
 if(!emailValid(email)||!/^\d{6,10}$/.test(code)||!await verifyRegistrationCode(email,code))return {ok:false,message:'Verification failed. Check the code, request a new one, or sign in if already verified.'};
 redirect('/account?welcome=1');
}
export async function submitApplicationAction(_state:RegistrationState,form:FormData):Promise<RegistrationState>{
 const session=await currentSession();if(!session||session.admin)return {ok:false,message:'Sign in with your verified member account to continue.'};
 const name=String(form.get('name')??'').trim(),birth=String(form.get('date_of_birth')??'').trim(),phone=String(form.get('phone')??'').trim(),country=String(form.get('country')??'').trim();
 const now=new Date(),cutoff=new Date(Date.UTC(now.getUTCFullYear()-18,now.getUTCMonth(),now.getUTCDate())).toISOString().slice(0,10);
 if(!name||name.length>200||!/^\d{4}-\d{2}-\d{2}$/.test(birth)||Number.isNaN(Date.parse(birth))||new Date(birth).toISOString().slice(0,10)!==birth||birth>cutoff||phone.length<5||phone.length>40||!country||country.length>100||form.get('declare')!=='yes')return {ok:false,message:'Complete the required fields, eligibility and declaration.'};
 const profile:Record<string,unknown>={date_of_birth:birth,phone,country};
 for(const key of ['gender','id_type','county_region','brief_profile','organisation','position','sector','years_experience','motivation']){const v=String(form.get(key)??'').trim();if(v.length>(['brief_profile','motivation'].includes(key)?10000:500))return {ok:false,message:'One of the profile fields is too long.'};profile[key]=v||null;}
 const expertise=String(form.get('expertise')??'').split('\n').map(x=>x.trim()).filter(Boolean);if(expertise.length>50||expertise.some(x=>x.length>100))return {ok:false,message:'Enter up to 50 expertise items of 100 characters each.'};profile.expertise=[...new Set(expertise)];
 const result=await submitRegistration(session,name,profile);
 if(result==='created'||result==='already_linked')redirect('/account');
 if(result==='existing_record')return {ok:false,message:'An existing membership record requires administrator assignment. Please contact the Secretariat via your account request page. No duplicate application was created.'};
 return {ok:false,message:'Application could not be saved. Please check your details, sign in again if necessary, or contact support.'};
}
