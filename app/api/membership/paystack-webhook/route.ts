import {webhookCredentials,verifyCheckout} from '../../../server/paystack';
import {referencePattern,validWebhook} from '../../../server/paystack-validation';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function POST(req:Request){
 const credentials=webhookCredentials();if(!credentials)return new Response('Unavailable',{status:503});
 if(Number(req.headers.get('content-length')??0)>262144)return new Response('Too large',{status:413});
 const raw=await req.text();if(raw.length>262144)return new Response('Too large',{status:413});
 if(!validWebhook(raw,req.headers,credentials.key,credentials.webhookSecret))return new Response('Unauthorized',{status:401});
 try{const event=JSON.parse(raw);if(event.event!=='charge.success')return new Response('OK');const reference=event.data?.reference;if(typeof reference!=='string'||!referencePattern.test(reference))return new Response('OK');
  const result=await verifyCheckout(reference);return new Response(result.kind==='unavailable'||result.kind==='pending'?'Retry':'OK',{status:result.kind==='unavailable'||result.kind==='pending'?503:200});
 }catch{return new Response('Retry',{status:503});}
}
