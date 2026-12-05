import {NextResponse} from 'next/server';
import {currentSession,invoicePaymentConfigurationStatus,configureInvoicePayment} from '../../../server/session';
import {paymentDetailsConfigured,validPaymentDetails} from '../../../server/invoice-payment-details';
import {allowedSiteOrigin} from '../../../server/site-origin.mjs';
export const dynamic='force-dynamic';
const reply=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}});
export async function GET(){
 const session=await currentSession();if(!session?.admin)return reply({error:'Unauthorized'},403);
 const configured=await invoicePaymentConfigurationStatus(session);
 if(configured===null)return reply({error:'Payment settings service unavailable'},502);
 return reply({configured,environmentApproved:paymentDetailsConfigured()!==null});
}
export async function POST(req:Request){
 const session=await currentSession();if(!session?.admin)return reply({error:'Unauthorized'},403);
 const origin=req.headers.get('origin');if(!origin||!allowedSiteOrigin(origin)&&origin!==new URL(req.url).origin)return reply({error:'Invalid origin'},403);
 try{
  const len=Number(req.headers.get('content-length')??0);if(!Number.isFinite(len)||len<1||len>4096)return reply({error:'Invalid request'},400);
  const raw=await req.text();if(raw.length>4096)return reply({error:'Invalid request'},400);const b=JSON.parse(raw);
  if(b.confirmation!=='APPROVE PAYMENT DETAILS')return reply({error:'Explicit approval required'},400);
  const details=b.useEnvironment===true?paymentDetailsConfigured():validPaymentDetails(b.details);
  if(!details)return reply({error:'Complete all six verified payment fields.'},400);
  return await configureInvoicePayment(session,details)?reply({ok:true}):reply({error:'Approval failed. No payment details changed.'},409);
 }catch{return reply({error:'Unable to save payment configuration'},502);}
}
