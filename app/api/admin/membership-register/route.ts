import {NextResponse} from 'next/server';
import {currentSession,getRestoredRows} from '../../../server/session';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const cell=(v:unknown)=>{let t=String(v??'');if(/^[=+\-@\t\r]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"';};
/** Official PPPSK Membership Register as CSV (admin only). */
export async function GET(){
 const s=await currentSession();if(!s?.admin)return NextResponse.json({error:'Unauthorized'},{status:403});
 const rows=await getRestoredRows<{membership_number:string;certificate_serial:string;full_name:string;category:string;admitted_on:string;status:string}>(s,'ppps_membership_register','select=membership_number,certificate_serial,full_name,category,admitted_on,status&order=admitted_on.desc,membership_number.desc&limit=5000');
 if(!rows)return NextResponse.json({error:'Register unavailable'},{status:502});
 const csv=['Membership number,Certificate serial,Name,Category,Admitted on,Status',...rows.map(r=>[r.membership_number,r.certificate_serial,r.full_name,r.category,r.admitted_on,r.status].map(cell).join(','))].join('\r\n');
 return new NextResponse(csv,{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="pppsk-membership-register.csv"','Cache-Control':'private, no-store'}});
}
