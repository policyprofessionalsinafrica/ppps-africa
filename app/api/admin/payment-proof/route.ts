import {NextResponse} from 'next/server';
import {currentSession,adminStorage,paymentSubmissions} from '../../../server/session';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const types:Record<string,string>={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg'};
export async function GET(req:Request){
 const s=await currentSession();if(!s?.admin)return NextResponse.json({error:'Unauthorized'},{status:403});
 const id=new URL(req.url).searchParams.get('id')??'';if(!uuid.test(id))return NextResponse.json({error:'Invalid id'},{status:400});
 const row=(await paymentSubmissions(s,'&id=eq.'+id))?.[0];
 if(!row?.proof_path||!/^member-uploads\/[0-9a-f-]{36}\/payment-proof\/[0-9a-f]{24}\.(pdf|png|jpg)$/.test(row.proof_path))return NextResponse.json({error:'No proof attached'},{status:404});
 const r=await adminStorage(s,'object/authenticated/ppps-private-documents/'+row.proof_path.split('/').map(encodeURIComponent).join('/'));
 if(!r.ok)return NextResponse.json({error:'File not found'},{status:404});
 const ext=row.proof_path.split('.').pop() as string;
 return new NextResponse(r.body,{headers:{'Content-Type':types[ext],'Content-Disposition':'inline; filename="payment-proof.'+ext+'"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}
