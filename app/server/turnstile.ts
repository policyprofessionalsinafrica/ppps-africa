import 'server-only';
import {clientIp} from './rate-limit';
/** Cloudflare Turnstile. Enforced only when TURNSTILE_SECRET_KEY is configured, so the site keeps working until keys are added. */
export const turnstileEnabled=()=>Boolean(process.env.TURNSTILE_SECRET_KEY?.trim());
export async function humanCheck(form:FormData):Promise<boolean>{
 const secret=process.env.TURNSTILE_SECRET_KEY?.trim();if(!secret)return true;
 const token=String(form.get('cf-turnstile-response')??'');if(!token||token.length>4096)return false;
 try{
  const body=new URLSearchParams({secret,response:token,remoteip:await clientIp()});
  const r=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body,signal:AbortSignal.timeout(8000)});
  const d=await r.json();return d?.success===true;
 }catch{return false;}
}
export const HUMAN_ERROR='Please complete the "I am human" check and try again.';
