import {compressPdf} from './compress';
import {createHash} from 'node:crypto';
import {getRestoredRows,memberDocumentStorage,type Session} from './session';
import type {MemberRecord} from './restored-types';
import {documentFileName} from './member-document-category.mjs';
type Attachment={file:File;category:'cv'|'academic'|'other'};
export async function applicationAttachments(form:FormData):Promise<{files:Attachment[];error?:string}>{
 const files:Attachment[]=[];let total=0;
 for(const category of ['cv','academic','other'] as const){for(const v of form.getAll('application_'+category)){if(!(v instanceof File)||v.size===0)continue;total+=v.size;if(v.size>20*1024*1024||!v.name.toLowerCase().endsWith('.pdf')||new TextDecoder().decode(await v.slice(0,5).arrayBuffer())!=='%PDF-')return {files:[],error:'Select valid PDF documents (up to 20 MB each).'};files.push({file:v,category});}}
 if(files.length>5||total>20*1024*1024)return {files:[],error:'Select up to five PDFs with a combined size of 20 MB.'};return {files};
}
export async function saveApplicationAttachments(session:Session,files:Attachment[]):Promise<boolean>{
 if(!files.length)return true;if(session.admin)return false;
 const rows=await getRestoredRows<MemberRecord>(session,'ppps_members','select=source_record_id&owner_user_id=eq.'+encodeURIComponent(session.user.id)+'&archived_at=is.null&limit=2');
 if(rows?.length!==1)return false;const id=rows[0].source_record_id;
 try{for(const [i,item] of files.entries()){const data=await compressPdf(await item.file.arrayBuffer()),hash=createHash('sha256').update(data).digest('hex');const key='member-uploads/'+id+'/'+hash+'-'+documentFileName(item.category+'-application-'+(i+1)+'.pdf',item.category);
 const r=await memberDocumentStorage(session,'object/ppps-private-documents/'+key,{method:'POST',headers:{'Content-Type':'application/pdf','x-upsert':'false'},body:data});if(!r.ok&&r.status!==409&&r.status!==400)return false;if(r.status===400){const existing=await memberDocumentStorage(session,'object/authenticated/ppps-private-documents/'+key,{method:'HEAD'});if(!existing.ok)return false;}}
 return true;}catch{return false;}
}
