import {NextResponse} from 'next/server';
import {limitHit,requestIp} from '../../server/rate-limit';
import {authConfig} from '../../server/auth-config';
import {sameSiteRequest} from '../../server/site-origin.mjs';
import {validPaymentDetails} from '../../server/invoice-payment-details';
import {renderInvoice} from '../../server/invoice-pdf.mjs';
export const runtime='nodejs';export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const error=(message:string,status=400)=>Response.json({error:message},{status,headers});
export async function POST(req:Request){
 if(limitHit('donations:'+requestIp(req),10,600000))return NextResponse.json({ok:false,error:'Too many requests. Please wait a few minutes and try again.',message:'Too many requests. Please wait a few minutes and try again.'},{status:429,headers:{'Cache-Control':'private, no-store','Retry-After':'600'}});
 if(!sameSiteRequest(req))return error('Invalid origin',403);
 try{
  const len=Number(req.headers.get('content-length')??0);if(len<1||len>1024)return error('Invalid request');
  const raw=await req.text();if(raw.length>1024)return error('Invalid request');const b=JSON.parse(raw);
  if(typeof b.amount!=='string'||!/^\d{1,7}(?:\.\d{1,2})?$/.test(b.amount)||typeof b.request!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(b.request))return error('Enter a valid amount in Kenyan shillings.');
  const minor=Math.round(Number(b.amount)*100);if(!Number.isSafeInteger(minor)||minor<100||minor>100000000)return error('Enter an amount between KSh 1 and KSh 1,000,000.');
  const {url,key}=authConfig();
  const r=await fetch(url+'/rest/v1/rpc/ppps_create_donation_request',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({p_amount:minor,p_request:b.request}),cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(!r.ok)return error('Unable to prepare donation invoice. Please try again.',503);
  const d=await r.json();if(typeof d.invoice_number!=='string'||!/^PPPSK-DON-\d{4}-[A-F0-9]{32}$/.test(d.invoice_number)||Number(d.amount_minor)!==minor)return error('Invalid invoice response',502);
  const pdf=await renderInvoice({invoice_number:d.invoice_number,receipt_number:null,subject:'donation',amount_minor:minor,currency:'KES',status:'issued',billed_to_name:'Voluntary donor',billed_to_email:'',source:'new_platform_issued',issued_at:d.created_at,description:'Voluntary donation intention'},validPaymentDetails(d.payment_details)??undefined);
  return new Response(new Uint8Array(pdf),{headers:{...headers,'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="'+d.invoice_number+'.pdf"','X-Invoice-Reference':d.invoice_number}});
 }catch{return error('Unable to prepare donation invoice. Retry the same amount.',502);}
}
