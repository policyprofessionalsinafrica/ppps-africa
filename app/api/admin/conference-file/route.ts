import {NextResponse} from 'next/server';
import {currentSession,getRestoredRows} from '../../../server/session';
import {authConfig} from '../../../server/auth-config';
import type {SubmissionRecord} from '../../../server/restored-types';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const types:Record<string,string>={pdf:'application/pdf',doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
export async function GET(req:Request){
 const s=await currentSession();if(!s?.admin)return NextResponse.json({error:'Unauthorized'},{status:403});
 const id=new URL(req.url).searchParams.get('id')??'';if(!uuid.test(id))return NextResponse.json({error:'Invalid submission'},{status:400});
 const rows=await getRestoredRows<SubmissionRecord>(s,'ppps_conference_submissions','select=id,file_name,file_path&id=eq.'+id);
 const row=rows?.[0];if(!row?.file_path||!row.file_path.startsWith('conference-submissions/'))return NextResponse.json({error:'No file attached'},{status:404});
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();if(!key)return NextResponse.json({error:'File storage is not configured'},{status:503});
 const {url}=authConfig();
 const r=await fetch(url+'/storage/v1/object/ppps-private-documents/'+row.file_path.split('/').map(encodeURIComponent).join('/'),{headers:{apikey:key,Authorization:'Bearer '+key},cache:'no-store'});
 if(!r.ok)return NextResponse.json({error:'File not found'},{status:404});
 const name=(row.file_name||'submission').replace(/[^A-Za-z0-9._ -]/g,'_');const ext=(name.split('.').pop()||'').toLowerCase();
 return new NextResponse(r.body,{headers:{'Content-Type':types[ext]||'application/octet-stream','Content-Disposition':'attachment; filename="'+name+'"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}
