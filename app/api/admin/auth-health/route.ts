import {NextResponse} from 'next/server';
import {currentSession} from '../../../server/session';
import {authConfig,authConnectionCategory} from '../../../server/auth-config';
export const dynamic='force-dynamic';
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export async function GET(){
 const session=await currentSession();if(!session?.admin)return reply({error:'Unauthorized'},403);
 const apiKey=process.env.RESEND_API_KEY?.trim(),sender=process.env.PPPS_RESEND_FROM?.trim(),secret=process.env.SEND_EMAIL_HOOK_SECRET?.trim();
 let authentication:Record<string,unknown>={reachable:false};
 try{const {url,key}=authConfig();const r=await fetch(url+'/auth/v1/settings',{headers:{apikey:key},cache:'no-store',signal:AbortSignal.timeout(8000)});const d=r.ok?await r.json():null;authentication={expectedProject:url==='https://tenvmxndkloegzqqtyzo.supabase.co',reachable:r.ok,status:r.status,emailProviderEnabled:typeof d?.external?.email==='boolean'?d.external.email:null,signupDisabled:typeof d?.disable_signup==='boolean'?d.disable_signup:null};}catch(error){authentication={reachable:false,category:authConnectionCategory(error)};}
 const env=(k:string)=>String(process.env[k]??'').trim();
 // Presence/format checks for "Confirm & continue" invoice issuance (values are never returned).
 const invoiceIssuance={paymentDetailsApproved:env('PPPS_PAYMENT_DETAILS_APPROVED')==='1',paybill:/^\d{3,12}$/.test(env('PPPS_VERIFIED_PAYBILL')),paybillAccount:/^\d{1,30}$/.test(env('PPPS_VERIFIED_PAYBILL_ACCOUNT')),bank:Boolean(env('PPPS_VERIFIED_BANK'))&&env('PPPS_VERIFIED_BANK').length<=100,bankBranch:Boolean(env('PPPS_VERIFIED_BANK_BRANCH'))&&env('PPPS_VERIFIED_BANK_BRANCH').length<=100,bankAccountName:Boolean(env('PPPS_VERIFIED_BANK_ACCOUNT_NAME'))&&env('PPPS_VERIFIED_BANK_ACCOUNT_NAME').length<=150,bankAccount:/^\d{5,30}$/.test(env('PPPS_VERIFIED_BANK_ACCOUNT')),serviceRoleKey:Boolean(env('SUPABASE_SERVICE_ROLE_KEY'))};
 return reply({authentication,invoiceIssuance,emailHook:{apiKeyConfigured:Boolean(apiKey),senderConfigured:Boolean(sender&&/@pppsafrica[.]org>?$/i.test(sender)),secretConfigured:Boolean(secret),expectedEndpoint:'https://www.pppsafrica.org/api/auth/send-email'},note:'Presence checks only. Actual email-hook settings and delivery must be verified independently.'});
}
