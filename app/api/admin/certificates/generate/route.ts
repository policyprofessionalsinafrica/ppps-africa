import {NextResponse} from 'next/server';
import {currentSession,getRestoredRows,adminStorage} from '../../../../server/session';
import type {MemberRecord} from '../../../../server/restored-types';
import {renderCertificateDraft} from '../../../../server/certificate-draft-pdf.mjs';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
export async function POST(req:Request){
 const session=await currentSession();if(!session?.admin)return reply({error:'Unauthorized'},403);
 if(req.headers.get('origin')!==new URL(req.url).origin)return reply({error:'Invalid origin'},403);
 try{const len=Number(req.headers.get('content-length'));if(!Number.isFinite(len)||len<=0||len>4096)return reply({error:'Invalid request size'},413);const b=await req.json();if(typeof b.member!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(b.member))return reply({error:'Invalid member'},400);
 const rows=await getRestoredRows<MemberRecord>(session,'ppps_members','select=source_record_id,full_name,membership_tier,membership_number,legacy_status,archived_at&source_record_id=eq.'+encodeURIComponent(b.member)+'&limit=1');
 const m=rows?.[0];if(!m||m.archived_at||m.legacy_status!=='active'||!m.membership_tier||!m.membership_number)return reply({error:'Active membership, assigned tier and membership number are required'},409);
 const pdf=await renderCertificateDraft(m);const key='certificate-drafts/'+m.source_record_id+'/'+crypto.randomUUID()+'.pdf';const result=await adminStorage(session,'object/ppps-private-documents/'+key,{method:'POST',headers:{'Content-Type':'application/pdf','x-upsert':'false'},body:new Uint8Array(pdf)});
 return result.ok?reply({ok:true,key},201):reply({error:'Unable to store draft'},502);
 }catch{return reply({error:'Certificate draft generation failed'},502);}
}
