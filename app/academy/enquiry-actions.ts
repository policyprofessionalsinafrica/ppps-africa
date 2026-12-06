'use server';
import {rateLimited} from '../server/rate-limit';
import {humanCheck,HUMAN_ERROR} from '../server/turnstile';
import {authConfig} from '../server/auth-config';
export type EnquiryState={ok:boolean;message:string};
const email=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;
/** Corporate-training proposal requests and Academy application enquiries land in the admin Messages inbox. */
export async function sendAcademyEnquiry(_s:EnquiryState,form:FormData):Promise<EnquiryState>{
 if(String(form.get('website')??'')!=='')return {ok:true,message:'Thank you.'};
 if(await rateLimited('academy-enquiry',6,600))return {ok:false,message:'Too many requests. Please wait a few minutes and try again.'};
 if(!await humanCheck(form))return {ok:false,message:HUMAN_ERROR};
 const read=(k:string,max:number)=>String(form.get(k)??'').trim().slice(0,max);
 const kind=form.get('kind')==='corporate'?'corporate':'application';
 const org=read('organisation',120),name=read('name',120),from=read('email',254),phone=read('phone',40),programme=read('programme',200),note=read('message',2000);
 if(!name||!email.test(from)||(kind==='corporate'&&!org))return {ok:false,message:kind==='corporate'?'Please enter your organisation, contact name and a valid email address.':'Please enter your name and a valid email address.'};
 const message=[kind==='corporate'?'Corporate training proposal request':'Academy application enquiry',org?'Organisation: '+org:'','Contact: '+name,phone?'Phone: '+phone:'',programme?'Programme of interest: '+programme:'',note?'\n'+note:''].filter(Boolean).join('\n');
 let saved=false;
 try{const {url,key}=authConfig();const r=await fetch(url+'/rest/v1/rpc/ppps_submit_contact',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({p_name:org||name,p_email:from,p_message:message}),cache:'no-store',signal:AbortSignal.timeout(10000)});saved=r.ok&&(await r.json())===true;}catch{saved=false;}
 if(!saved)return {ok:false,message:'We could not send your request right now. You may have reached the daily limit; please try again later or email info@pppsk.org.'};
 const apiKey=process.env.RESEND_API_KEY?.trim(),sender=process.env.PPPS_RESEND_FROM?.trim();
 if(apiKey&&sender)try{await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},body:JSON.stringify({from:sender,to:['info@pppsk.org'],reply_to:from,subject:(kind==='corporate'?'Corporate training request – ':'Academy application – ')+(org||name),text:message}),signal:AbortSignal.timeout(8000)});}catch{/* stored either way */}
 return {ok:true,message:kind==='corporate'?'Thank you. Your proposal request has been received and our team will be in touch within 2 business days.':'Thank you. Your application has been received and the Academy will respond within 2 business days.'};
}
