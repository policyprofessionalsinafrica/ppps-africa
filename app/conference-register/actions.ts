'use server';
import {randomUUID} from 'node:crypto';
import {redirect} from 'next/navigation';
import {authConfig} from '../server/auth-config';
import {currentSession,freshSession,createGuestAccount,emailAlreadyRegistered,submitConferenceOwned} from '../server/session';
import {conferenceSubmissionWindow,conferenceSubmissionsOpen} from '../server/conference-submission-window';
export type ConferenceState={ok:boolean;message:string;reference?:string;emailed?:boolean;existing?:string};
const emailRe=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const roles=['author','innovator','reviewer','judge'] as const;
const maxBytes=10*1024*1024;
const okTypes=new Map([['pdf','application/pdf'],['doc','application/msword'],['docx','application/vnd.openxmlformats-officedocument.wordprocessingml.document']]);
const esc=(v:string)=>v.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c] as string));
const clean=(v:FormDataEntryValue|null,max:number)=>String(v??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').trim().slice(0,max);
async function sendMail(to:string[],subject:string,html:string,replyTo?:string,attachments?:{filename:string;content:string}[]){
 const apiKey=process.env.RESEND_API_KEY?.trim(),sender=process.env.PPPS_RESEND_FROM?.trim();
 if(!apiKey||!sender)return false;
 try{const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},body:JSON.stringify({from:sender,to,reply_to:replyTo,subject,html,attachments}),signal:AbortSignal.timeout(20000)});return r.ok;}catch{return false;}
}
export async function submitConference(_s:ConferenceState,form:FormData):Promise<ConferenceState>{
 if(clean(form.get('website'),50)!=='')return {ok:true,message:'Thank you. Your submission has been received.'}; // honeypot
 const role=clean(form.get('role'),20) as typeof roles[number];
 if(!roles.includes(role))return {ok:false,message:'Please choose a valid participation option.'};
 if(role==='author'||role==='innovator'){
  const window=await conferenceSubmissionWindow();
  if(!window)return {ok:false,message:'We could not verify the live submission window. Please contact info@pppsk.org.'};
  if(!conferenceSubmissionsOpen(window))return {ok:false,message:'Conference submissions are closed or have not opened yet. Please check the published dates or contact info@pppsk.org.'};
 }
 const first=clean(form.get('first'),100),last=clean(form.get('last'),100),email=clean(form.get('email'),254).toLowerCase(),phone=clean(form.get('phone'),40),org=clean(form.get('org'),200),country=clean(form.get('country'),100);
 const title=clean(form.get('title'),300),text=clean(form.get('text'),6000),category=clean(form.get('category'),200),keywords=clean(form.get('keywords'),300).split(',').map(x=>x.trim()).filter(Boolean).slice(0,8),coAuthors=clean(form.get('coauthors'),1000);
 if(!first||!last)return {ok:false,message:'Please enter your first and last name.'};
 if(!emailRe.test(email))return {ok:false,message:'Please enter a valid email address.'};
 if(!org||!country)return {ok:false,message:'Please enter your organisation and country.'};
 if(!title)return {ok:false,message:role==='author'?'Please enter the paper title.':role==='innovator'?'Please enter the innovation title.':'Please enter your area of expertise.'};
 if(role==='author'||role==='innovator'){if(text.length<50)return {ok:false,message:(role==='author'?'The abstract':'The description')+' must be at least 50 characters.'};if(role==='author'&&!category)return {ok:false,message:'Please choose a conference track.'};}
 if(form.get('consent')!=='on')return {ok:false,message:'Please confirm that you have read the participation requirements.'};
 const name=first+' '+last;
 let fileName:string|null=null,filePath:string|null=null,pdfB64:string|null=null,uploadFailed=false;
 const file=form.get('file');
 if(file instanceof File&&file.size>0&&(role==='author'||role==='innovator')){
  const ext=(file.name.split('.').pop()||'').toLowerCase();
  if(!okTypes.has(ext))return {ok:false,message:'Upload a PDF or Word document (.pdf, .doc or .docx).'};
  if(file.size>maxBytes)return {ok:false,message:'The file is larger than 10 MB. Please upload a smaller file.'};
  const bytes=Buffer.from(await file.arrayBuffer());
  const sig=bytes.subarray(0,4).toString('latin1');
  if((ext==='pdf'&&!sig.startsWith('%PDF'))||(ext==='docx'&&!sig.startsWith('PK'))||(ext==='doc'&&bytes[0]!==0xd0))return {ok:false,message:'The file does not look like a valid '+ext.toUpperCase()+' document.'};
  fileName=file.name.replace(/[^A-Za-z0-9._ -]/g,'_').slice(0,120);
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if(key){
   try{const {url}=authConfig();const path='conference-submissions/'+randomUUID()+'/'+fileName.replace(/ /g,'_');
    const r=await fetch(url+'/storage/v1/object/ppps-private-documents/'+path.split('/').map(encodeURIComponent).join('/'),{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':okTypes.get(ext)!,'x-upsert':'false'},body:bytes,signal:AbortSignal.timeout(30000)});
    if(r.ok)filePath=path;else uploadFailed=true;}catch{uploadFailed=true;}
  }else uploadFailed=true;
  if(uploadFailed)fileName=null; // never record a file that was not stored
  else if(ext==='pdf'&&bytes.length<4*1024*1024)pdfB64=bytes.toString('base64');
 }
 if(role==='author'||role==='innovator'){
  let session=await currentSession();
  if(session?.admin)return {ok:false,message:'Admin accounts cannot submit papers. Please use an applicant email address.'};
  if(!session){
   if(await emailAlreadyRegistered(email)===true)return {ok:false,existing:email,message:'An account already exists for '+email+'. Reset your password to sign in, then submit again.'};
   const made=await createGuestAccount(email,null);
   if(made==='exists')return {ok:false,existing:email,message:'An account already exists for '+email+'. Reset your password to sign in, then submit again.'};
   if(made==='signed_in')session=await freshSession();
  }
  if(session&&!session.admin){
   const res=await submitConferenceOwned(session,{p_role:role,p_name:name,p_phone:phone,p_org:org,p_country:country,p_title:title,p_category:category,p_text:text,p_keywords:keywords,p_co_authors:coAuthors,p_file_name:fileName??'',p_file_path:filePath??''});
   if(res.ok&&res.id){
    const kind=role==='author'?'paper':'innovation';
    const amount=res.amount_minor?'KSh '+new Intl.NumberFormat('en-KE',{maximumFractionDigits:0}).format(res.amount_minor/100):'';
    await sendMail([email],'ICPPI 2027 – we received your '+kind+(res.invoice?' (invoice '+res.invoice+')':''),'<p>Dear '+esc(first)+',</p><p>Thank you. We have received your '+kind+' for the International Conference on Public Policy &amp; Innovation 2027.</p><p><strong>'+esc(title)+'</strong><br/>Reference: <strong>'+esc(res.reference||'')+'</strong></p>'+(res.invoice?'<p>Your submission fee invoice <strong>'+esc(res.invoice)+'</strong>'+(amount?' for <strong>'+esc(amount)+'</strong>':'')+' is <strong>pending payment</strong>. Sign in to your PPPSK account to view and download it with the payment details (use Reset password with this email address to set your password).</p>':'')+'<p>Questions? Reply to this email or write to info@pppsk.org.</p><p>Public Policy Professionals Society of Kenya</p>','info@pppsk.org');
    await sendMail(['info@pppsk.org'],'New ICPPI 2027 '+kind+': '+title.replace(/[\r\n]+/g,' ').slice(0,120),'<p><strong>'+esc(name)+'</strong> ('+esc(email)+', '+esc(phone||'no phone')+')<br/>'+esc(org)+', '+esc(country)+'</p><p>Reference: '+esc(res.reference||'')+(res.invoice?' · Invoice '+esc(res.invoice)+' (pending payment)':'')+'</p>'+(category?'<p>Track: '+esc(category)+'</p>':'')+'<p><strong>'+esc(title)+'</strong></p><p style="white-space:pre-wrap">'+esc(text)+'</p>'+(coAuthors?'<p>Co-authors: '+esc(coAuthors)+'</p>':'')+(fileName?'<p>File: '+esc(fileName)+' (download it in Admin → Conference → Submissions)</p>':uploadFailed?'<p>The author selected a file but it could not be stored.</p>':''),email,pdfB64&&fileName?[{filename:fileName,content:pdfB64}]:undefined);
    redirect('/account?submitted='+encodeURIComponent(res.reference||'')+(uploadFailed?'&file=failed':''));
   }
   if(res.error==='limit')return {ok:false,message:'You have reached the daily submission limit. Please try again tomorrow or email info@pppsk.org.'};
   if(res.error==='invalid')return {ok:false,message:'Please check the details you entered and try again.'};
  }
  // No account could be created (service key missing) or the owned save failed: fall back to the basic save below.
 }
 let result:{id?:string;reference?:string}|null=null;
 try{const {url,key}=authConfig();
  const r=await fetch(url+'/rest/v1/rpc/ppps_submit_conference',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},cache:'no-store',signal:AbortSignal.timeout(15000),body:JSON.stringify({p_role:role,p_name:name,p_email:email,p_phone:phone,p_org:org,p_country:country,p_title:title,p_category:category,p_text:text,p_keywords:keywords,p_co_authors:coAuthors,p_file_name:fileName??'',p_file_path:filePath??''})});
  if(r.ok)result=await r.json();else{const body=await r.text();if(/too many/i.test(body))return {ok:false,message:'You have reached the daily submission limit for this email address. Please try again tomorrow or email info@pppsk.org.'};}
 }catch{}
 if(!result?.id)return {ok:false,message:'We could not save your submission. Please try again, or email info@pppsk.org.'};
 const ref=result.reference||'';
 const label=role==='author'?'paper':role==='innovator'?'innovation':role==='reviewer'?'reviewer application':'evaluator application';
 const lines='<p><strong>'+esc(title)+'</strong></p>'+(ref?'<p>Reference: <strong>'+esc(ref)+'</strong></p>':'');
 const emailed=await sendMail([email],'ICPPI 2027 – we received your '+label,'<p>Dear '+esc(first)+',</p><p>Thank you. We have received your '+label+' for the International Conference on Public Policy &amp; Innovation 2027.</p>'+lines+'<p>The Conference Secretariat will contact you about the next steps. Questions? Reply to this email or write to info@pppsk.org.</p><p>Public Policy Professionals Society of Kenya</p>','info@pppsk.org');
 await sendMail(['info@pppsk.org'],'New ICPPI 2027 '+label+': '+title.replace(/[\r\n]+/g,' ').slice(0,120),'<p><strong>'+esc(name)+'</strong> ('+esc(email)+', '+esc(phone||'no phone')+')<br/>'+esc(org)+', '+esc(country)+'</p>'+lines+(category?'<p>Track: '+esc(category)+'</p>':'')+'<p style="white-space:pre-wrap">'+esc(text)+'</p>'+(coAuthors?'<p>Co-authors: '+esc(coAuthors)+'</p>':'')+(fileName?'<p>File: '+esc(fileName)+' (stored in the admin portal'+(pdfB64?', also attached':'')+')</p>':uploadFailed?'<p>The author selected a file but it could not be stored.</p>':'')+'<p>Review it in Admin → Conference → '+(role==='reviewer'||role==='judge'?'Reviewer Applications':'Submissions')+'.</p>',email,pdfB64&&fileName?[{filename:fileName,content:pdfB64}]:undefined);
 const extra=uploadFailed?' Your file could not be attached automatically; please email it to info@pppsk.org quoting your reference.':'';
 return {ok:true,reference:ref,emailed,message:'Thank you, '+first+'. Your '+label+' has been submitted.'+(ref?' Your reference is '+ref+'.':'')+(emailed?' A confirmation has been sent to '+email+'.':'')+extra};
}
