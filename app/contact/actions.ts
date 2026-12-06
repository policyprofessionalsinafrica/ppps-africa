'use server';
import {authConfig} from '../server/auth-config';
import {rateLimited} from '../server/rate-limit';
import {humanCheck,HUMAN_ERROR} from '../server/turnstile';
export type ContactState={ok:boolean;message:string};
const email=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export async function sendContact(_s:ContactState,form:FormData):Promise<ContactState>{
 if(String(form.get('website')??'')!=='')return {ok:true,message:'Thank you. Your message has been sent.'}; // honeypot: bots fill hidden fields
 if(await rateLimited('contact',5,600))return {ok:false,message:'Too many messages. Please wait a few minutes and try again.'};
 if(!await humanCheck(form))return {ok:false,message:HUMAN_ERROR};
 const name=String(form.get('name')??'').trim(),from=String(form.get('email')??'').trim(),message=String(form.get('message')??'').trim();
 if(!name||name.length>120||!email.test(from)||from.length>254||!message||message.length>3000)return {ok:false,message:'Please enter your name, a valid email and a message (up to 3,000 characters).'};
 let saved=false;
 try{const {url,key}=authConfig();const r=await fetch(url+'/rest/v1/rpc/ppps_submit_contact',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({p_name:name,p_email:from,p_message:message}),cache:'no-store',signal:AbortSignal.timeout(10000)});saved=r.ok&&(await r.json())===true;}catch{saved=false;}
 if(!saved)return {ok:false,message:'We could not send your message. You may have reached the daily limit; please try again later or email info@pppsk.org.'};
 // Best-effort copy to the Secretariat inbox; the message is already stored either way.
 const apiKey=process.env.RESEND_API_KEY?.trim(),sender=process.env.PPPS_RESEND_FROM?.trim();
 if(apiKey&&sender)try{await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},body:JSON.stringify({from:sender,to:['info@pppsk.org'],reply_to:from,subject:'Website contact message from '+name.replace(/[\r\n]+/g,' ').slice(0,80),text:'From: '+name+' <'+from+'>\n\n'+message}),cache:'no-store',signal:AbortSignal.timeout(8000)});}catch{}
 return {ok:true,message:'Thank you. Your message has been sent and we will respond within 2 business days.'};
}
