import 'server-only';
import {randomUUID} from 'node:crypto';
import {authConfig} from './auth-config';
import {requestPasswordRecovery,type Session} from './session';
import {siteOrigin,validSiteSender} from './site-origin.mjs';

// Admin-initiated password reset emails.
// With the service key and Resend configured, a one-time recovery link is generated server-side
// (no Supabase email rate limit) and sent from the site's sender; the link opens /login/recover,
// where the member chooses a new password. Without them it falls back to the standard recovery
// request, which Supabase sends through the existing auth email hook (subject to its rate limits).

export type ResetResult='sent'|'no_account'|'rate_limited'|'failed';
const emailPattern=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const hashPattern=/^(?:pkce_)?[a-f0-9]{56,64}$/i;

function serviceKey(){const key=process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();if(!key)return null;if(/^sb_secret_[A-Za-z0-9_-]+$/.test(key))return key;try{const p=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString('utf8'));return p.role==='service_role'?key:null;}catch{return null;}}
function mailer(){const apiKey=process.env.RESEND_API_KEY?.trim(),from=process.env.PPPS_RESEND_FROM?.trim();return apiKey&&from&&validSiteSender(from)?{apiKey,from}:null;}
export function resetDeliveryMode():'direct'|'standard'{return serviceKey()&&mailer()?'direct':'standard';}

async function recoveryHash(key:string,email:string):Promise<string|'no_account'|null>{
 const headers=new Headers({apikey:key,'Content-Type':'application/json'});if(!key.startsWith('sb_secret_'))headers.set('Authorization','Bearer '+key);
 const r=await fetch(authConfig().url+'/auth/v1/admin/generate_link',{method:'POST',headers,body:JSON.stringify({type:'recovery',email}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
 if(r.status===404||r.status===422){const d=await r.json().catch(()=>({}));const msg=String(d?.msg??d?.message??d?.error_description??'').toLowerCase();return msg.includes('not found')||r.status===404?'no_account':null;}
 if(!r.ok)return null;
 const d=await r.json().catch(()=>null);const hash=d?.hashed_token??d?.properties?.hashed_token;
 return typeof hash==='string'&&hashPattern.test(hash)?hash:null;
}

function message(name:string,link:string){
 const greeting=name?'Dear '+name+',':'Hello,';
 const text=greeting+'\n\nThe PPPSK Secretariat has sent you a secure link to set a new password for your member account:\n\n'+link+'\n\nOpen the link, choose a new password and you will be signed in to your account. The link can be used once and expires after a short time; if it has expired, request a new one at '+siteOrigin()+'/login/recover.\n\nIf you were not expecting this email, you can ignore it — your current password stays the same. Do not forward or share this link.\n\nPublic Policy Professionals Society of Kenya';
 const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
 const html='<div style="font-family:Arial,Helvetica,sans-serif;color:#1f2a1e;font-size:15px;line-height:1.55;max-width:560px">'
  +'<p>'+esc(greeting)+'</p><p>The PPPSK Secretariat has sent you a secure link to set a new password for your member account.</p>'
  +'<p style="margin:26px 0"><a href="'+esc(link)+'" style="background:#24543c;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:6px;font-weight:bold;display:inline-block">Set a new password</a></p>'
  +'<p style="font-size:13px;color:#55635a">If the button does not work, copy this link into your browser:<br><span style="word-break:break-all">'+esc(link)+'</span></p>'
  +'<p style="font-size:13px;color:#55635a">The link can be used once and expires after a short time. If it has expired, request a new one at '+esc(siteOrigin())+'/login/recover. If you were not expecting this email, ignore it — your current password stays the same. Do not forward or share this link.</p>'
  +'<p>Public Policy Professionals Society of Kenya</p></div>';
 return {text,html};
}

export async function sendAdminPasswordReset(session:Session,email:string,name:string):Promise<ResetResult>{
 if(!session.admin)return 'failed';
 email=email.trim();if(!emailPattern.test(email)||email.length>254)return 'failed';
 const key=serviceKey(),mail=mailer();
 if(!key||!mail)return await requestPasswordRecovery(email)?'sent':'rate_limited';
 try{
  const hash=await recoveryHash(key,email);
  if(hash==='no_account')return 'no_account';
  if(!hash)return 'failed';
  const link=siteOrigin()+'/login/recover#recovery='+encodeURIComponent(hash);
  const {text,html}=message(name.trim().slice(0,120),link);
  for(let attempt=0;attempt<3;attempt++){
   const send=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+mail.apiKey,'Content-Type':'application/json','Idempotency-Key':'ppps-admin-reset-'+randomUUID()},body:JSON.stringify({from:mail.from,to:[email],subject:'Set a new password — PPPSK',text,html}),signal:AbortSignal.timeout(8000)});
   if(send.ok)return 'sent';
   if(send.status!==429)return 'failed';
   await new Promise(r=>setTimeout(r,1100*(attempt+1)));
  }
  return 'rate_limited';
 }catch{return 'failed';}
}
