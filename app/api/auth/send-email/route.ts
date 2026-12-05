import {Webhook} from 'standardwebhooks';
import {createHash} from 'node:crypto';
import {siteOrigin,validSiteSender} from '../../../server/site-origin.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const reply=(status:number,message?:string)=>new Response(JSON.stringify(message?{error:{http_code:status,message}}:{}),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const esc=(v:string)=>v.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
// Plain-text body → matching branded HTML (multipart mail with a real button scores far better with spam filters).
function htmlMail(heading:string,text:string,link:string|null){
 const paras=text.split('\n\n').filter(p=>p.trim()&&p.trim()!==link).map(p=>'<p style="margin:0 0 14px;font-size:15px;line-height:1.55;color:#202822">'+esc(p).replace(/\n/g,'<br>')+'</p>').join('');
 const button=link?'<p style="margin:22px 0"><a href="'+esc(link)+'" style="background:#193e2b;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:12px 22px;border-radius:4px;display:inline-block">'+esc(heading)+'</a></p><p style="margin:0 0 14px;font-size:12px;line-height:1.5;color:#69756f">If the button does not work, copy this address into your browser:<br>'+esc(link)+'</p>':'';
 return '<!doctype html><html><body style="margin:0;background:#f4f6f4;font-family:Arial,Helvetica,sans-serif"><div style="max-width:560px;margin:0 auto;padding:28px 16px"><div style="background:#ffffff;border-top:4px solid #193e2b;padding:26px 28px"><p style="margin:0 0 18px;font-size:13px;font-weight:700;letter-spacing:.06em;color:#193e2b">PUBLIC POLICY PROFESSIONALS SOCIETY OF KENYA</p>'+paras+button+'</div><p style="margin:14px 0 0;font-size:11px;color:#69756f;text-align:center">PPPSK · pppsafrica.org · This is an automated account message.</p></div></body></html>';
}
export async function POST(req:Request){
 const apiKey=process.env.RESEND_API_KEY?.trim(),from=process.env.PPPS_RESEND_FROM?.trim(),secret=process.env.SEND_EMAIL_HOOK_SECRET?.trim();
 if(!apiKey||!from||!secret||!validSiteSender(from)){console.warn('[auth-email] required runtime configuration missing or invalid',{apiKeyPresent:Boolean(apiKey),senderValid:Boolean(from&&validSiteSender(from)),hookSecretPresent:Boolean(secret)});return reply(503,'Email service not configured');}
 const length=Number(req.headers.get('content-length'));if(length>65536)return reply(413,'Payload too large');
 try{
 const raw=await req.text();if(raw.length>65536)return reply(413,'Payload too large');
 const h=Object.fromEntries(req.headers);const wh=new Webhook(secret.replace(/^v1,whsec_/,''));const payload=wh.verify(raw,h) as {user?:{email?:string};email_data?:{token?:string;token_hash?:string;email_action_type?:string}};
 const to=payload.user?.email,code=payload.email_data?.token,action=payload.email_data?.email_action_type;
 const subjects:Record<string,string>={signup:'Verify your email',invite:'Your account invitation',magiclink:'Your sign-in code',recovery:'Reset your password',reauthentication:'Confirm your identity'};
 if(!to||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)||!code||!/^\d{6,10}$/.test(code)||!action||!Object.hasOwn(subjects,action))return reply(400,'Unsupported email action');
 const subject=subjects[action]+' — PPPSK';const hash=payload.email_data?.token_hash;const resetLink=action==='recovery'&&typeof hash==='string'&&/^(?:pkce_)?[a-f0-9]{56,64}$/i.test(hash)?siteOrigin()+'/login/recover#recovery='+encodeURIComponent(hash):null;if(action==='recovery'&&!resetLink)return reply(400,'Recovery token unavailable');const signupLink=action==='signup'&&typeof hash==='string'&&/^(?:pkce_)?[a-f0-9]{56,64}$/i.test(hash)?siteOrigin()+'/register/confirm#signup='+encodeURIComponent(hash):null;if(action==='signup'&&!signupLink)return reply(400,'Signup token unavailable');const body=signupLink?'Welcome to PPPSK. Confirm your email using this one-time link:\n\n'+signupLink+'\n\nIf you did not request this account, ignore this email. Do not forward or share this link.':resetLink?'Reset your PPPSK password using this one-time link:\n\n'+resetLink+'\n\nChoose a new password and sign in to your account. If you did not request this, ignore this email. Do not forward or share this link.\n\n':subjects[action]+'. Your one-time code is '+code+'. '+(action==='invite'?'Activate your account at '+siteOrigin()+'/login/recover and choose Account invitation. ':action==='signup'?'Enter this code at '+siteOrigin()+'/register to continue your registration. ':'')+'Do not share this code. If you did not request this, ignore this email.';
 const id=String(req.headers.get('webhook-id')??'');if(!id)return reply(400,'Missing event identifier');
 const key='ppps-auth-'+createHash('sha256').update(id+':'+action+':'+to).digest('hex');
 const send=await fetch('https://api.resend.com/emails',{method:'POST',headers:{'Authorization':'Bearer '+apiKey,'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify({from,to:[to],subject,text:body,html:htmlMail(resetLink?'Reset password':signupLink?'Confirm email':subjects[action],body,resetLink??signupLink),reply_to:from}),signal:AbortSignal.timeout(4500)});
 if(!send.ok){console.warn('[auth-email] Resend rejected request',{status:send.status});return reply(502,'Email provider unavailable');}return reply(200);
 }catch(error){console.warn('[auth-email] hook request failed',{category:error instanceof Error&&error.name==='TimeoutError'?'timeout':'verification_or_processing'});return reply(401,'Invalid email hook request');}
}
