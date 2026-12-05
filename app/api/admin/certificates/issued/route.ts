import {NextResponse} from 'next/server';
import {currentSession,releasedDocuments,getRestoredRows} from '../../../../server/session';
import {originalDocumentRegistry} from '../../../../server/original-document-registry.mjs';
import {pagination} from '../../../../server/certificate-preview-layout';
export const dynamic='force-dynamic';
const reply=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
function objectId(hex:string){return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20,32)].join('-');}
type Member={source_record_id:string;full_name:string;membership_tier:string|null;email:string};
type Match={serial:string;member_id:string|null;match_status:string;tier:string|null};
export async function GET(req:Request){
 const session=await currentSession();if(!session?.admin)return reply({error:'Unauthorized'},403);
 try{
  const q=new URL(req.url).searchParams,search=(q.get('q')??'').trim().toLowerCase().slice(0,100),size=Number(q.get('size')??10),page=Number(q.get('page')??1),status=q.get('status')??'all';
  if(![10,25,50].includes(size)||!Number.isSafeInteger(page)||page<1||!['all','matched','incomplete'].includes(status))return reply({error:'Invalid filters'},400);
  const releases=await releasedDocuments(session,'certificate');if(releases===null)return reply({error:'Issued certificate service unavailable'},502);
  const registry=new Map<string,string>();for(const entry of originalDocumentRegistry().values()){if(entry.status==='member_match_required')registry.set(objectId(entry.sha256),entry.identifier);}
  const ids=[...new Set(releases.flatMap(r=>r.member_id&&/^[0-9a-f-]{36}$/.test(r.member_id)?[r.member_id]:[]))];
  const members=new Map<string,Member>(),matches=new Map<string,Match>();
  for(let i=0;i<ids.length;i+=40){
   const part=ids.slice(i,i+40).join(',');
   const [m,c]=await Promise.all([getRestoredRows<Member>(session,'ppps_members','select=source_record_id,full_name,email,membership_tier&source_record_id=in.('+part+')'),getRestoredRows<Match>(session,'ppps_certificate_attachment_map','select=serial,member_id,match_status,tier&member_id=in.('+part+')&match_status=eq.matched&limit=1000')]);
   if(m===null||c===null)return reply({error:'Linked certificate metadata unavailable'},502);
   for(const row of m)members.set(row.source_record_id,row);for(const row of c)matches.set(row.serial,row);
  }
  const rows=releases.map(r=>{
   const serial=registry.get(r.object_key.split('/').at(-1)?.replace(/\.pdf$/,'')??'');
   const match=serial?matches.get(serial):null,member=r.member_id?members.get(r.member_id):null;
   const matched=Boolean(serial&&match?.member_id===r.member_id&&member);
   return {id:r.id,member_id:r.member_id,recipient:matched?member?.full_name??null:null,email:matched?member?.email??null:null,serial:matched?serial??null:null,tier:matched?match?.tier??null:null,approved_at:r.approved_at,matched};
  }).filter(r=>(status==='all'||(status==='matched'?r.matched:!r.matched))&&(!search||[r.recipient,r.email,r.serial,r.tier].some(v=>v?.toLowerCase().includes(search))));
  const pg=pagination(rows.length,size,page);
  return reply({rows:rows.slice(pg.start,pg.end),total:rows.length,page:pg.current,pages:pg.pages,truncated:releases.length===1000});
 }catch{return reply({error:'Issued certificate service unavailable'},502);}
}
