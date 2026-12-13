import 'server-only';
import {getInvoice,getInvoiceDispatch,type Session,type EnrolResult} from './session';
import {renderInvoice} from './invoice-pdf.mjs';
import {sendMembershipMail} from './membership-emails';
const esc=(v:string)=>v.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c] as string));
const site=()=>(process.env.NEXT_PUBLIC_SITE_URL?.trim()||'https://www.pppsafrica.org').replace(/\/$/,'');
const para=(t:string)=>'<p>'+t+'</p>';
/** Best-effort enrolment confirmation to the attendee: invoice (PDF attached for KES) and payment instructions. */
export async function emailEnrolment(session:Session,e:EnrolResult,offering:string,currency:'KES'|'USD'):Promise<boolean>{
 if(session.admin||!e.ok||e.existing)return false;
 const to=session.user.email;if(!to)return false;
 const title=esc(e.title??'your programme'),name=esc(to.split('@')[0]);
 const link=site()+'/academy/enrol?offering='+offering+'&currency='+currency;
 let body=para('Dear '+name+',')+para('Thank you for enrolling in <strong>'+title+'</strong> with PPPSK Academy. Your seat has been reserved.');
 const files:{filename:string;content:string}[]=[];
 if(currency==='KES'&&e.invoice){
  const amount='KSh '+new Intl.NumberFormat('en-KE',{maximumFractionDigits:0}).format((e.amount_minor??0)/100);
  const [row,dispatch]=await Promise.all([getInvoice(session,e.invoice),getInvoiceDispatch(session,e.invoice)]);
  const d=dispatch?.payment_details as Record<string,string>|undefined;
  body+=para('Your invoice <strong>'+esc(e.invoice)+'</strong> for <strong>'+amount+'</strong> is due within 14 days. Your seat is confirmed once the Secretariat receives payment.');
  if(d?.paybill)body+=para('<strong>M-Pesa Paybill:</strong> '+esc(String(d.paybill))+' · Account '+esc(String(d.paybillAccount??e.invoice))+(d.bankAccount?'<br/><strong>Bank transfer:</strong> '+esc(String(d.bankName??''))+' · A/C '+esc(String(d.bankAccount)):'')+'<br/><strong>Reference:</strong> '+esc(e.invoice));
  if(row&&dispatch){try{files.push({filename:e.invoice+'.pdf',content:Buffer.from(await renderInvoice(row,dispatch.payment_details)).toString('base64')});}catch{}}
 }else body+=para('For USD bank transfer instructions, contact info@pppsk.org. The Secretariat will confirm your payment manually.');
 body+=para('You can view or pay your enrolment any time from <a href="'+link+'">your enrolment page</a> or your <a href="'+site()+'/account">account</a>.')+para('Kind regards,<br/>PPPSK Academy<br/>info@pppsk.org | www.pppsk.org');
 return sendMembershipMail(to,'PPPSK Academy enrolment received – '+(e.title??'your programme'),body,files.length?files:undefined);
}
