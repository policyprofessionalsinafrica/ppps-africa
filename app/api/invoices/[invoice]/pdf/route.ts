import {currentSession,getInvoice,getInvoiceDispatch,releasedDocuments,readReleasedPdf,adminStorage} from '../../../../server/session';
import {renderInvoice} from '../../../../server/invoice-pdf.mjs';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const noStore={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const unavailable=()=>new Response('Original invoice PDF is not available yet. Please contact the Secretariat.',{status:404,headers:noStore});
export async function GET(req:Request,{params}:{params:Promise<{invoice:string}>}){
 const {invoice}=await params;
 if(!/^PPPSK-INV-[0-9]{4}-[0-9]+$/.test(invoice))return new Response('Not found',{status:404,headers:noStore});
 const session=await currentSession();if(!session)return new Response('Sign in required',{status:401,headers:noStore});
 const [row,dispatch]=await Promise.all([getInvoice(session,invoice),getInvoiceDispatch(session,invoice)]);if(!row||(!session.admin&&row.owner_user_id!==session.user.id))return new Response('Not found',{status:404,headers:noStore});
 const headers={...noStore,'Content-Type':'application/pdf','Content-Disposition':(new URL(req.url).searchParams.get('download')==='1'?'attachment':'inline')+'; filename="'+invoice+'.pdf"'};
 try{
  // A new issued invoice uses its immutable approved payment snapshot, not mutable environment settings.
  if(row.source==='new_platform_issued'){
   const delivery=dispatch;if(!delivery)return new Response('Issued invoice details unavailable',{status:502,headers:noStore});
   const bytes=await renderInvoice(row,delivery.payment_details);return new Response(new Uint8Array(bytes),{headers});
  }
  const released=await releasedDocuments(session,'invoice',invoice);if(released===null)return new Response('Document service unavailable',{status:502,headers:noStore});
  if(released.length===1){const original=await readReleasedPdf(session,released[0].object_key);if(!original.ok)return new Response('Original invoice unavailable',{status:502,headers:noStore});return new Response(original.body,{headers});}
  if(released.length>1)return new Response('Original invoice requires review',{status:409,headers:noStore});
  // Administrators may inspect a unique attached original before approving release.
  if(session.admin){const prefix='invoices/'+invoice;const list=await adminStorage(session,'object/list/ppps-private-documents',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefix,limit:100,offset:0})});if(!list.ok)return new Response('Document service unavailable',{status:502,headers:noStore});const entries=await list.json();const files=Array.isArray(entries)?entries.filter(x=>typeof x.name==='string'&&/^[0-9a-f-]{36}[.]pdf$/.test(x.name)):[];if(files.length===1){const original=await adminStorage(session,'object/authenticated/ppps-private-documents/'+prefix+'/'+files[0].name);if(!original.ok)return new Response('Original invoice unavailable',{status:502,headers:noStore});return new Response(original.body,{headers});}if(files.length>1)return new Response('Original invoice requires review',{status:409,headers:noStore});}
  // Never replace an original historical invoice with a reconstructed document.
  if(row.source!=='new_platform_draft'||row.status!=='draft')return unavailable();
  const bytes=await renderInvoice(row);return new Response(new Uint8Array(bytes),{headers});
 }catch{return new Response('Invoice PDF unavailable',{status:502,headers:noStore});}
}
