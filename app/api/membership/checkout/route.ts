import {limitHit,requestIp} from '../../../server/rate-limit';
import {NextResponse} from 'next/server';
import {allowedSiteOrigin} from '../../../server/site-origin.mjs';
import {currentSession} from '../../../server/session';
import {confirmMemberInvoice} from '../../../server/membership-invoice-email';
import {planById} from '../../../server/plan-catalogue';
import {verifyCheckout} from '../../../server/paystack';
import {referencePattern} from '../../../server/paystack-validation';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const reply=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export async function POST(req:Request){
 if(limitHit('checkout:'+requestIp(req),20,600000))return NextResponse.json({ok:false,error:'Too many requests. Please wait a few minutes and try again.',message:'Too many requests. Please wait a few minutes and try again.'},{status:429,headers:{'Cache-Control':'private, no-store','Retry-After':'600'}});
 const origin=req.headers.get('origin');
 const local=process.env.CI==='true'&&process.env.PPPS_TEST_PREVIEW==='1'&&origin==='http://127.0.0.1:3100';
 if(!origin||!local&&!allowedSiteOrigin(origin))return reply({ok:false,message:'Invalid request origin.'},403);
 const session=await currentSession();if(!session||session.admin)return reply({ok:false,message:'Sign in with your verified member account.'},401);
 try{
  if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length')??0)>4096)return reply({ok:false,message:'Invalid request.'},400);
  const raw=await req.text();if(raw.length>4096)return reply({ok:false,message:'Invalid request.'},400);
  const b=JSON.parse(raw);
  if(b.action==='select'){const plan=typeof b.plan==='string'?planById(b.plan):null;if(!plan)return reply({ok:false,message:'Select a valid membership plan.'},400);const result=await confirmMemberInvoice(session,plan.tier);return reply(result,result.ok?200:409);}
  if(b.action==='start')return reply({ok:false,message:'Online checkout is no longer available. Confirm your membership plan to generate your invoice. View My Account.'},410);
  if(b.action==='verify'&&typeof b.reference==='string'&&referencePattern.test(b.reference)){
   const result=await verifyCheckout(b.reference,session.user.id);
   if(result.kind==='verified')return reply({ok:true,message:result.mode==='test'?'Test payment verified. No live payment, invoice or membership activation was recorded.':'Previous online payment verified. Your payment is recorded for Secretariat reconciliation.'});
   return reply({ok:false,message:result.kind==='pending'?'Payment is not yet confirmed. Check your payment receipt and try again.':result.kind==='review_required'?'Payment needs review. Do not pay again; contact the Secretariat.':'Unable to verify this payment.'},409);
  }
  return reply({ok:false,message:'Invalid checkout action.'},400);
 }catch{return reply({ok:false,message:'Checkout is temporarily unavailable. If you have already paid, do not pay again; contact the Secretariat.'},502);}
}
