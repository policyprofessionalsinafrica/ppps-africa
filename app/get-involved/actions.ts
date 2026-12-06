'use server';
import {rateLimited} from '../server/rate-limit';
import {humanCheck,HUMAN_ERROR} from '../server/turnstile';
import {randomUUID} from 'node:crypto';
import {authConfig} from '../server/auth-config';
export type EnquiryState={ok:boolean;message:string};
const kinds=['internship','volunteer','spontaneous','donation','sponsorship','partnership'] as const;
const labels:Record<string,string>={internship:'internship application',volunteer:'volunteer interest',spontaneous:'spontaneous job application',donation:'donation enquiry',sponsorship:'sponsorship enquiry',partnership:'partnership enquiry'};
const emailRe=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const okTypes=new Map([['pdf','application/pdf'],['doc','application/msword'],['docx','application/vnd.openxmlformats-officedocument.wordprocessingml.document']]);
const esc=(v:string)=>v.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c] as string));
const clean=(v:FormDataEntryValue|null,max:number)=>String(v??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').trim().slice(0,max);
async function sendMail(to:string[],subject:string,html:string,replyTo?:string,attachments?:{filename:string;content:string}[]){
 const apiKey=process.env.RESEND_API_KEY?.trim(),sender=process.env.PPPS_RESEND_FROM?.trim();if(!apiKey||!sender)return false;
 try{const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},body:JSON.stringify({from:sender,to,reply_to:replyTo,subject,html,attachments}),signal:AbortSignal.timeout(20000)});return r.ok;}catch{return false;}
}
export async function submitEnquiry(_s:EnquiryState,form:FormData):Promise<EnquiryState>{
 if(clean(form.get('website'),50)!=='')return {ok:true,message:'Thank you. We have received your message.'};
 if(await rateLimited('enquiry',6,600))return {ok:false,message:'Too many requests. Please wait a few minutes and try again.'};
 if(!await humanCheck(form))return {ok:false,message:HUMAN_ERROR};
 const kind=clean(form.get('kind'),20) as typeof kinds[number];if(!kinds.includes(kind))return {ok:false,message:'Something went wrong. Please reload the page and try again.'};
 const tier=clean(form.get('tier'),120),name=clean(form.get('name'),200),email=clean(form.get('email'),254).toLowerCase(),phone=clean(form.get('phone'),40),org=clean(form.get('org'),200),message=clean(form.get('message'),4000);
 if(!name)return {ok:false,message:'Please enter your name.'};
 if(!emailRe.test(email))return {ok:false,message:'Please enter a valid email address.'};
 if(message.length<10)return {ok:false,message:'Please tell us a little more in the message (at least 10 characters).'};
 let fileName:string|null=null,filePath:string|null=null,pdfB64:string|null=null,fileNote='';
 const file=form.get('file');
 if(file instanceof File&&file.size>0){
  const ext=(file.name.split('.').pop()||'').toLowerCase();
  if(!okTypes.has(ext))return {ok:false,message:'Attach a PDF or Word document (.pdf, .doc or .docx).'};
  if(file.size>5*1024*1024)return {ok:false,message:'The file is larger than 5 MB. Please attach a smaller file.'};
  const bytes=Buffer.from(await file.arrayBuffer());const sig=bytes.subarray(0,4).toString('latin1');
  if((ext==='pdf'&&!sig.startsWith('%PDF'))||(ext==='docx'&&!sig.startsWith('PK'))||(ext==='doc'&&bytes[0]!==0xd0))return {ok:false,message:'The file does not look like a valid '+ext.toUpperCase()+' document.'};
  const safe=file.name.replace(/[^A-Za-z0-9._ -]/g,'_').slice(0,120);const key=process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if(key){try{const {url}=authConfig();const path='enquiries/'+randomUUID()+'/'+safe.replace(/ /g,'_');
   const r=await fetch(url+'/storage/v1/object/ppps-private-documents/'+path.split('/').map(encodeURIComponent).join('/'),{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':okTypes.get(ext)!,'x-upsert':'false'},body:bytes,signal:AbortSignal.timeout(30000)});
   if(r.ok){fileName=safe;filePath=path;if(ext==='pdf')pdfB64=bytes.toString('base64');}}catch{}}
  if(!fileName)fileNote=' Your attachment could not be saved; please email it to info@pppsk.org.';
 }
 let ref='';
 try{const {url,key}=authConfig();
  const r=await fetch(url+'/rest/v1/rpc/ppps_submit_enquiry',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},cache:'no-store',signal:AbortSignal.timeout(15000),body:JSON.stringify({p_kind:kind,p_tier:tier,p_name:name,p_email:email,p_phone:phone,p_org:org,p_message:message,p_file_name:fileName??'',p_file_path:filePath??''})});
  if(r.ok){const d=await r.json();ref=String(d?.reference??'');}else{const body=await r.text();if(/too many/i.test(body))return {ok:false,message:'You have reached the daily limit for this email address. Please try again tomorrow or email info@pppsk.org.'};}
 }catch{}
 if(!ref)return {ok:false,message:'We could not send your message. Please try again, or email info@pppsk.org.'};
 const what=labels[kind]+(tier?' – '+tier:'');
 const sent=await sendMail([email],'PPPSK – we received your '+labels[kind],'<p>Dear '+esc(name.split(' ')[0])+',</p><p>Thank you. We have received your '+esc(what)+'. Your reference is <strong>'+esc(ref)+'</strong>.</p><p>A member of the PPPSK team will get back to you. Questions? Reply to this email or write to info@pppsk.org.</p><p>Public Policy Professionals Society of Kenya</p>','info@pppsk.org');
 await sendMail(['info@pppsk.org'],'Website '+labels[kind]+(tier?' ('+tier+')':'')+': '+name.replace(/[\r\n]+/g,' ').slice(0,80),'<p><strong>'+esc(name)+'</strong> ('+esc(email)+(phone?', '+esc(phone):'')+')'+(org?'<br/>'+esc(org):'')+'</p><p>Type: '+esc(what)+' · Ref '+esc(ref)+'</p><p style="white-space:pre-wrap">'+esc(message)+'</p>'+(fileName?'<p>Attachment: '+esc(fileName)+'</p>':'')+'<p>Manage it in Admin → Opportunities &amp; Partnerships.</p>',email,pdfB64&&fileName?[{filename:fileName,content:pdfB64}]:undefined);
 return {ok:true,message:'Thank you, '+name.split(' ')[0]+'. Your '+labels[kind]+' has been sent. Your reference is '+ref+'.'+(sent?' A confirmation has been emailed to '+email+'.':'')+fileNote};
}
