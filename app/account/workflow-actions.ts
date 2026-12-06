'use server';
import {currentSession,workflowRpc,getRestoredRows,memberDocumentStorage} from '../server/session';
import {createHash} from 'node:crypto';
import {after} from 'next/server';
import {emailAdminResubmitted} from '../server/membership-emails';
import {revalidatePath} from 'next/cache';
export type AppResult={ok:boolean;message:string};
export async function submitPaymentAction(_s:AppResult,form:FormData):Promise<AppResult>{
 const s=await currentSession();if(!s||s.admin)return {ok:false,message:'Please sign in.'};
 const invoice=String(form.get('invoice')??''),method=String(form.get('method')??''),reference=String(form.get('reference')??'').trim();
 if(!/^PPPSK-INV-[0-9]{4}-[0-9]+$/.test(invoice)||!['bank','mpesa','card','other'].includes(method)||reference.length<3||reference.length>160)return {ok:false,message:'Choose a payment method and enter the payment reference (at least 3 characters).'};
 let proof:string|null=null;const file=form.get('proof');
 if(file instanceof File&&file.size>0){
  if(file.size>5*1024*1024)return {ok:false,message:'Proof of payment must be 5 MB or smaller.'};
  const bytes=new Uint8Array(await file.arrayBuffer());const h=Array.from(bytes.slice(0,4)).map(b=>b.toString(16).padStart(2,'0')).join('');
  const kind=h.startsWith('25504446')?'pdf':h.startsWith('89504e47')?'png':h.startsWith('ffd8ff')?'jpg':null;
  if(!kind)return {ok:false,message:'Proof of payment must be a PDF, PNG or JPG file.'};
  const rows=await getRestoredRows<{source_record_id:string}>(s,'ppps_members','select=source_record_id&owner_user_id=eq.'+encodeURIComponent(s.user.id)+'&archived_at=is.null&limit=2');
  if(rows?.length!==1)return {ok:false,message:'We could not find your application.'};
  const key='member-uploads/'+rows[0].source_record_id+'/payment-proof/'+createHash('sha256').update(bytes).digest('hex').slice(0,24)+'.'+kind;
  const up=await memberDocumentStorage(s,'object/ppps-private-documents/'+key.split('/').map(encodeURIComponent).join('/'),{method:'POST',headers:{'Content-Type':kind==='pdf'?'application/pdf':kind==='png'?'image/png':'image/jpeg','x-upsert':'true'},body:bytes});
  if(!up.ok)return {ok:false,message:'The proof of payment could not be uploaded. Try a PDF, or submit the reference without a file.'};
  proof=key;
 }
 const r=await workflowRpc(s,'ppps_member_submit_payment',{p_invoice:invoice,p_method:method,p_reference:reference,p_proof_path:proof});
 revalidatePath('/account');
 return r.ok?{ok:true,message:'Payment reference received. The Secretariat will acknowledge your payment and move your application to verification.'}:{ok:false,message:r.error==='limit'?'Too many submissions today. Try again tomorrow.':'We could not record this. Check that the invoice is still pending payment.'};
}
export async function resubmitAction(_s:AppResult,form:FormData):Promise<AppResult>{
 const s=await currentSession();if(!s||s.admin)return {ok:false,message:'Please sign in.'};
 const note=String(form.get('note')??'').trim();
 if(note.length<3||note.length>4000)return {ok:false,message:'Describe what you have corrected or added (at least a few words).'};
 const r=await workflowRpc(s,'ppps_member_resubmit',{p_note:note});revalidatePath('/account');
 if(r.ok){const m=(await getRestoredRows<{full_name:string;application_reference:string|null}>(s,'ppps_members','select=full_name,application_reference&owner_user_id=eq.'+encodeURIComponent(s.user.id)+'&archived_at=is.null&limit=1'))?.[0];after(()=>{void emailAdminResubmitted(m?.full_name??s.user.email??'An applicant',m?.application_reference??'—',note);});}
 return r.ok?{ok:true,message:'Application resubmitted. It is back in the verification queue.'}:{ok:false,message:'This application cannot be resubmitted right now.'};
}
