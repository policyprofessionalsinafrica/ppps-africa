import {NextResponse} from 'next/server';
import {currentSession,getRestoredRows} from '../../../server/session';
import {authConfig} from '../../../server/auth-config';
import type {InnovationAssignment,SubmissionRecord} from '../../../server/restored-types';
export const dynamic='force-dynamic';export const runtime='nodejs';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function GET(req:Request){
 const session=await currentSession();if(!session||session.admin)return NextResponse.json({error:'Unauthorized'},{status:403});
 const assignmentId=new URL(req.url).searchParams.get('assignment')||'';if(!uuid.test(assignmentId))return NextResponse.json({error:'Invalid assignment'},{status:400});
 const assignments=await getRestoredRows<InnovationAssignment>(session,'ppps_innovation_assignments','select=id,submission_id,reviewer_id,stage_name,created_at&id=eq.'+assignmentId+'&limit=1');const assignment=assignments?.[0];if(!assignment)return NextResponse.json({error:'Assignment not found'},{status:404});
 const submissions=await getRestoredRows<SubmissionRecord>(session,'ppps_conference_submissions','select=id,file_name,file_path&kind=eq.innovation&id=eq.'+assignment.submission_id+'&limit=1');const sub=submissions?.[0];if(!sub?.file_path||!sub.file_path.startsWith('conference-submissions/'))return NextResponse.json({error:'No document attached'},{status:404});
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();if(!key)return NextResponse.json({error:'Document access is not configured'},{status:503});const {url}=authConfig();
 const r=await fetch(url+'/storage/v1/object/ppps-private-documents/'+sub.file_path.split('/').map(encodeURIComponent).join('/'),{headers:{apikey:key,Authorization:'Bearer '+key},cache:'no-store'});if(!r.ok)return NextResponse.json({error:'Document unavailable'},{status:404});
 const name=(sub.file_name||'innovation-application').replace(/[^A-Za-z0-9._ -]/g,'_');const ext=(name.split('.').pop()||'').toLowerCase();const type:Record<string,string>={pdf:'application/pdf',doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
 return new NextResponse(r.body,{headers:{'Content-Type':type[ext]||'application/octet-stream','Content-Disposition':'inline; filename="'+name+'"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}
