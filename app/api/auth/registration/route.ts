import {limitHit,requestIp} from '../../../server/rate-limit';
import {NextResponse} from 'next/server';
import {allowedSiteOrigin} from '../../../server/site-origin.mjs';
import {registerEmail,resendRegistrationCode,verifyRegistrationCode,verifyRegistrationLink,currentSession} from '../../../server/session';
import {validPlanId,registrationPath} from '../../../server/plan-confirmation';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const response=(status:number,body:{ok:boolean;message:string;email?:string;next?:string})=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const emailValid=(s:string)=>s.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
async function afterVerification(preferred?:unknown){const session=await currentSession();const saved=session?.user.user_metadata?.ppps_preferred_plan;const id=validPlanId(preferred)?preferred:validPlanId(saved)?saved:null;return id?registrationPath(id):'/account?welcome=1';}
export async function POST(req:Request){
 if(limitHit('registration:'+requestIp(req),30,600))return response(429,{ok:false,message:'Too many requests. Please wait a few minutes and try again.'});
 const origin=req.headers.get('origin');
 const ciOrigin=process.env.CI==='true'&&process.env.PPPS_TEST_PREVIEW==='1'&&origin==='http://127.0.0.1:3100';
 if(!origin||(!ciOrigin&&!allowedSiteOrigin(origin)))return response(403,{ok:false,message:'Registration request could not be verified. Reload the page and try again.'});
 if(!req.headers.get('content-type')?.startsWith('application/json'))return response(415,{ok:false,message:'Refresh the registration page and enable JavaScript before trying again.'});
 try{
  const length=Number(req.headers.get('content-length')||0);
  if(length>8192)return response(413,{ok:false,message:'Registration request is too large.'});
  const raw=await req.text();if(raw.length>8192)return response(413,{ok:false,message:'Registration request is too large.'});
  const b=JSON.parse(raw);
  if(b&&typeof b==='object'&&b.action==='confirm_link'){
   if(typeof b.token_hash!=='string'||!/^(?:pkce_)?[a-f0-9]{56,64}$/i.test(b.token_hash))return response(400,{ok:false,message:'This confirmation link is invalid. Request a new confirmation email.'});
   if(!await verifyRegistrationLink(b.token_hash))return response(400,{ok:false,message:'This confirmation link could not be verified. It may be expired or already used, or you may already be signed in. Sign in or request a new link.'});
   return response(200,{ok:true,message:'Email confirmed. Continuing your registration…',next:await afterVerification()});
  }
  if(!b||typeof b!=='object'||typeof b.email!=='string')return response(400,{ok:false,message:'Enter a valid email address.'});
  const email=b.email.trim().toLowerCase();
  if(!emailValid(email))return response(400,{ok:false,message:'Enter a valid email address.'});
  if(b.action==='check_session'){
   const session=await currentSession();return session&&!session.admin&&session.user.email?.trim().toLowerCase()===email?response(200,{ok:true,message:'Email confirmed. Continue your application.'}):response(401,{ok:false,message:'Sign in with the same verified email address.'});
  }
  if(b.action==='signup'){
   if(typeof b.password!=='string'||b.password.length<12||b.password.length>128||b.password!==b.confirm||b.adult!=='yes')return response(400,{ok:false,email,message:'Enter matching passwords of 12–128 characters and confirm membership eligibility.'});
   const result=await registerEmail(email,b.password,b.plan);
   if(result==='signed_in')return response(200,{ok:true,next:await afterVerification(b.plan),message:'Account ready. Continuing your registration…'});
   if(result==='rate_limit')return response(429,{ok:false,email,message:'Too many requests. Try again later, or sign in if you already registered.'});
   if(result==='invalid')return response(400,{ok:false,email,message:'Signup was not accepted. Check the email and password. Existing users can sign in or reset their password.'});
   if(result==='signup_disabled')return response(503,{ok:false,email,message:'Email registration is disabled in the authentication service. Reference: AUTH-SIGNUP-DISABLED.'});
   if(result==='auth_config')return response(503,{ok:false,email,message:'The authentication service rejected the website connection. Reference: AUTH-CONFIG.'});
   if(result==='email_hook')return response(503,{ok:false,email,message:'The authentication email service could not deliver your confirmation email. Reference: AUTH-EMAIL.'});
   if(result==='auth_dns')return response(503,{ok:false,email,message:'The hosting server could not resolve the authentication service. Reference: AUTH-DNS.'});
   if(result==='auth_timeout')return response(503,{ok:false,email,message:'The authentication service did not respond in time. Reference: AUTH-TIMEOUT. Try signing in before retrying registration.'});
   if(result==='auth_tls')return response(503,{ok:false,email,message:'The hosting server could not establish a secure authentication connection. Reference: AUTH-TLS.'});
   if(result==='auth_connection')return response(503,{ok:false,email,message:'The website could not connect to the authentication service. Reference: AUTH-CONNECTION.'});
   if(result==='unavailable')return response(503,{ok:false,email,message:'Registration or email delivery is unavailable. Account creation could not be confirmed. Reference: AUTH-UPSTREAM.'});
   return response(200,{ok:true,email,message:'Check your email for a confirmation link. If you already have an account, sign in or reset your password instead.'});
  }
  if(b.action==='verify'){
   if(typeof b.code!=='string'||!/^\d{6,10}$/.test(b.code.trim()))return response(400,{ok:false,email,message:'Enter the verification code from your email.'});
   if(!await verifyRegistrationCode(email,b.code.trim()))return response(400,{ok:false,email,message:'Verification failed. Check your code or request a fresh one.'});
   return response(200,{ok:true,message:'Email verified. Continuing your registration…',next:await afterVerification(b.plan)});
  }
  if(b.action==='resend'){
   const ok=await resendRegistrationCode(email);
   return response(ok?200:429,{ok,email,message:ok?'If a pending registration exists, a new confirmation email has been requested.':'Unable to resend the confirmation email. Try again later.'});
  }
  return response(400,{ok:false,message:'Invalid registration request.'});
 }catch{return response(400,{ok:false,message:'Could not process the registration request. Refresh the page and try again.'});}
}
