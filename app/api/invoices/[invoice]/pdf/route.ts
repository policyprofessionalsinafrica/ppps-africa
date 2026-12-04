import {currentSession,getInvoice,adminStorage} from '../../../../server/session';
import {renderInvoice} from '../../../../server/invoice-pdf.mjs';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const noStore={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
export async function GET(_req:Request,{params}:{params:Promise<{invoice:string}>}){
 const {invoice}=await params;
 if(!/^PPPSK-INV-[0-9]{4}-[0-9]+$/.test(invoice))return new Response('Not found',{status:404,headers:noStore});
 const session=await currentSession();if(!session)return new Response('Sign in required',{status:401,headers:noStore});
 const row=await getInvoice(session,invoice);if(!row||(!session.admin&&row.owner_user_id!==session.user.id))return new Response('Not found',{status:404,headers:noStore});
 const headers={...noStore,'Content-Type':'application/pdf','Content-Disposition':'inline; filename="'+invoice+'.pdf"'};
 try{
  // Prefer an unambiguous original PDF when one has been securely attached.
  if(session.admin){const prefix='invoices/'+invoice;const list=await adminStorage(session,'object/list/ppps-private-documents',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefix,limit:100,offset:0})});if(list.ok){const entries=await list.json();const files=Array.isArray(entries)?entries.filter(x=>typeof x.name==='string'&&/^[0-9a-f-]{36}[.]pdf$/.test(x.name)):[];if(files.length===1){const original=await adminStorage(session,'object/authenticated/ppps-private-documents/'+prefix+'/'+files[0].name);if(original.ok)return new Response(original.body,{headers});}}}
  const bytes=await renderInvoice(row);return new Response(new Uint8Array(bytes),{headers});
 }catch{return new Response('Invoice PDF unavailable',{status:502,headers:noStore});}
}
