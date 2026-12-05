import 'server-only';
import {siteOrigin} from './site-origin.mjs';
import {randomUUID} from 'node:crypto';
import {authConfig} from './auth-config';
import {referencePattern,validCheckoutUrl,verifiedPaymentMatches} from './paystack-validation';
import type {CheckoutOrder} from './plan-catalogue';
type Mode='test'|'live';
type BeginOrder={reference:string;amount_minor:number;email:string;tier:string;status:string;authorization_url:string|null;mode:Mode};
type PrivateOrder=CheckoutOrder&{authorization_url:string|null;provider_transaction_id:string|null};
function secret(){const key=process.env.PAYSTACK_SECRET_KEY?.trim();if(!key||!/^sk_(test|live)_[A-Za-z0-9]+$/.test(key))return null;return key;}
function serviceKey(){const key=process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();if(!key)return null;if(/^sb_secret_[A-Za-z0-9_-]+$/.test(key))return key;try{const payload=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString('utf8'));return payload.role==='service_role'&&payload.ref==='tenvmxndkloegzqqtyzo'?key:null;}catch{return null;}}
export function paymentMode():Mode|null{const key=secret();return key?.startsWith('sk_live_')?'live':key?.startsWith('sk_test_')?'test':null;}
export function checkoutEnabled(){const mode=paymentMode();return Boolean(serviceKey()&&mode&&(mode==='live'?process.env.PPPS_PAYSTACK_LIVE_ENABLED==='1':process.env.PPPS_PAYSTACK_TEST_ENABLED==='1'));}
export function webhookCredentials(){const key=secret();return key&&serviceKey()?{key,webhookSecret:process.env.PAYSTACK_WEBHOOK_SECRET?.trim()}:null;}
async function database<T>(path:string,init:RequestInit={}):Promise<T>{
 const key=serviceKey();if(!key)throw Error('Checkout storage is unavailable.');
 const headers=new Headers(init.headers);headers.set('apikey',key);if(!key.startsWith('sb_secret_'))headers.set('Authorization','Bearer '+key);headers.set('Content-Type','application/json');
 const response=await fetch(authConfig().url+'/rest/v1/'+path,{...init,headers,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error('Checkout storage request failed.');
 return response.status===204?null as T:await response.json() as T;
}
async function paystack(path:string,init:RequestInit={}):Promise<Record<string,unknown>>{
 const key=secret();if(!key)throw Error('Paystack is unavailable.');
 const headers=new Headers(init.headers);headers.set('Authorization','Bearer '+key);headers.set('Content-Type','application/json');
 const r=await fetch('https://api.paystack.co/'+path,{...init,headers,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(14000)});
 const body=await r.json().catch(()=>null);if(!r.ok||body?.status!==true||!body.data||typeof body.data!=='object')throw Error('Paystack could not complete the request.');
 return body.data;
}
async function readOrder(reference:string):Promise<PrivateOrder|null>{if(!referencePattern.test(reference))return null;const rows=await database<PrivateOrder[]>('ppps_membership_checkout?reference=eq.'+reference+'&select=reference,member_id,owner_user_id,tier,amount_minor,currency,mode,cycle_key,invoice_number,status,created_at,verified_at,authorization_url,provider_transaction_id&limit=1');return rows[0]??null;}
export async function startCheckout(owner:string,expectedTier:string){
 if(!checkoutEnabled())return {ok:false,message:'Online checkout is not enabled yet. Contact the Secretariat.'};
 const mode=paymentMode()!;
 const order=await database<BeginOrder|null>('rpc/ppps_begin_membership_checkout',{method:'POST',body:JSON.stringify({p_user:owner,p_reference:'ppps-'+randomUUID().replaceAll('-',''),p_mode:mode})});
 if(!order)return {ok:false,message:'An approved membership plan or eligible issued renewal invoice is required before payment. Contact the Secretariat if your application is already approved.'};
 if(order.tier!==expectedTier)return {ok:false,message:'Your approved membership has changed. Review the correct plan before checkout.'};
 if(order.status==='verified')return {ok:false,message:mode==='test'?'A test payment has already been verified for this application.':'Payment is already verified. The Secretariat will reconcile your membership and receipt.'};
 if(order.status!=='pending')return {ok:false,message:'This payment requires reconciliation by the Secretariat. Do not pay again.'};
 if(validCheckoutUrl(order.authorization_url))return {ok:true,url:order.authorization_url};
 const d=await paystack('transaction/initialize',{method:'POST',body:JSON.stringify({email:order.email,amount:String(order.amount_minor),currency:'KES',reference:order.reference,callback_url:siteOrigin()+'/plans/return',metadata:{purpose:'membership'}})});
 if(d.reference!==order.reference||!validCheckoutUrl(d.authorization_url))throw Error('Checkout returned an invalid response.');
 await database('ppps_membership_checkout?reference=eq.'+order.reference+'&status=eq.pending&mode=eq.'+mode,{method:'PATCH',body:JSON.stringify({authorization_url:d.authorization_url})});
 return {ok:true,url:d.authorization_url};
}
export async function verifyCheckout(reference:string,owner?:string){
 const order=await readOrder(reference);if(!order||owner&&order.owner_user_id!==owner)return {kind:'missing' as const};
 if(order.mode!==paymentMode())return {kind:'unavailable' as const};
 if(order.status==='verified')return {kind:'verified' as const,mode:order.mode};
 const data=await paystack('transaction/verify/'+encodeURIComponent(reference));
 if(data.status!=='success')return {kind:'pending' as const};
 if(!verifiedPaymentMatches(order,data)){
  await database('ppps_membership_checkout?reference=eq.'+reference+'&status=eq.pending',{method:'PATCH',body:JSON.stringify({status:'review_required'})});
  return {kind:'review_required' as const};
 }
 await database('ppps_membership_checkout?reference=eq.'+reference+'&mode=eq.'+order.mode+'&status=neq.verified',{method:'PATCH',body:JSON.stringify({status:'verified',provider_transaction_id:String(data.id),verified_at:new Date().toISOString()})});
 return {kind:'verified' as const,mode:order.mode};
}
