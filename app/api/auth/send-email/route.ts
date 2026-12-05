import {Webhook} from 'standardwebhooks';
import {createHash} from 'node:crypto';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const reply=(status:number,message?:string)=>new Response(JSON.stringify(message?{error:{http_code:status,message}}:{}),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export async function POST(req:Request){
 const apiKey=process.env.RESEND_API_KEY?.trim(),from=process.env.PPPS_RESEND_FROM?.trim(),secret=process.env.SEND_EMAIL_HOOK_SECRET?.trim();
 if(!apiKey||!from||!secret||!/@pppsafrica[.]org>?$/i.test(from)){console.warn('[auth-email] required runtime configuration missing or invalid',{apiKeyPresent:Boolean(apiKey),senderValid:Boolean(from&&/@pppsafrica[.]org>?$/i.test(from)),hookSecretPresent:Boolean(secret)});return reply(503,'Email service not configured');}
 const length=Number(req.headers.get('content-length'));if(length>65536)return reply(413,'Payload too large');
 try{
 const raw=await req.text();if(raw.length>65536)return reply(413,'Payload too large');
 const h=Object.fromEntries(req.headers);const wh=new Webhook(secret.replace(/^v1,whsec_/,''));const payload=wh.verify(raw,h) as {user?:{email?:string};email_data?:{token?:string;token_hash?:string;email_action_type?:string}};
 const to=payload.user?.email,code=payload.email_data?.token,action=payload.email_data?.email_action_type;
 const subjects:Record<string,string>={signup:'Verify your email',invite:'Your account invitation',magiclink:'Your sign-in code',recovery:'Reset your password',reauthentication:'Confirm your identity'};
 if(!to||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)||!code||!/^\d{6,10}$/.test(code)||!action||!Object.hasOwn(subjects,action))return reply(400,'Unsupported email action');
 const subject=subjects[action]+' — PPPS Africa';const hash=payload.email_data?.token_hash;const resetLink=action==='recovery'&&typeof hash==='string'&&/^(?:pkce_)?[a-f0-9]{56,64}$/i.test(hash)?'https://www.pppsafrica.org/login/recover#recovery='+encodeURIComponent(hash):null;if(action==='recovery'&&!resetLink)return reply(400,'Recovery token unavailable');const signupLink=action==='signup'&&typeof hash==='string'&&/^(?:pkce_)?[a-f0-9]{56,64}$/i.test(hash)?'https://www.pppsafrica.org/register/confirm#signup='+encodeURIComponent(hash):null;if(action==='signup'&&!signupLink)return reply(400,'Signup token unavailable');const body=signupLink?'Welcome to PPPS Africa. Confirm your email using this one-time link:\n\n'+signupLink+'\n\nIf you did not request this account, ignore this email. Do not forward or share this link.':resetLink?'Reset your PPPS Africa password using this one-time link:\n\n'+resetLink+'\n\nChoose a new password and sign in to your account. If you did not request this, ignore this email. Do not forward or share this link.\n\n':subjects[action]+'. Your one-time code is '+code+'. '+(action==='invite'?'Activate your account at https://www.pppsafrica.org/login/recover and choose Account invitation. ':action==='signup'?'Enter this code at https://www.pppsafrica.org/register to continue your registration. ':'')+'Do not share this code. If you did not request this, ignore this email.';
 const id=String(req.headers.get('webhook-id')??'');if(!id)return reply(400,'Missing event identifier');
 const key='ppps-auth-'+createHash('sha256').update(id+':'+action+':'+to).digest('hex');
 const send=await fetch('https://api.resend.com/emails',{method:'POST',headers:{'Authorization':'Bearer '+apiKey,'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify({from,to:[to],subject,text:body}),signal:AbortSignal.timeout(4500)});
 if(!send.ok){console.warn('[auth-email] Resend rejected request',{status:send.status});return reply(502,'Email provider unavailable');}return reply(200);
 }catch(error){console.warn('[auth-email] hook request failed',{category:error instanceof Error&&error.name==='TimeoutError'?'timeout':'verification_or_processing'});return reply(401,'Invalid email hook request');}
}
