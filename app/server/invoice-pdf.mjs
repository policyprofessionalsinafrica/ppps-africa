import PDFDocument from 'pdfkit';
import fs from 'node:fs';
import path from 'node:path';
const green='#193e2b',muted='#69756f',dark='#202822',pale='#e7f2eb';
const clean=v=>String(v??'').replace(/[\x00-\x1f\x7f]/g,' ').trim();
const display=v=>clean(v)||'—';
const title=v=>clean(v).replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());
const date=v=>{if(!v)return '—';const d=new Date(v);return Number.isNaN(d.getTime())?'—':new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'Africa/Nairobi'}).format(d);};
// Official PPPSK payment instructions, printed at the bottom of every invoice. A payment snapshot
// saved with the invoice (approved in Admin) takes precedence when it is complete.
const OFFICIAL_PAYMENT={paybill:'522533',paybillAccount:'8111168',bank:'KCB Bank',branch:'KICC Branch',bankName:'Public Policy Professionals Society',bankAccount:'1353707180'};
const completeDetails=d=>Boolean(d&&['paybill','paybillAccount','bank','branch','bankName','bankAccount'].every(k=>typeof d[k]==='string'&&d[k].trim())&&/^\d{3,12}$/.test(d.paybill)&&/^\d{1,30}$/.test(d.paybillAccount)&&/^\d{5,30}$/.test(d.bankAccount));
export async function renderInvoice(row,savedDetails){
 const details=completeDetails(savedDetails)?savedDetails:OFFICIAL_PAYMENT;
 const draft=row.source==='new_platform_draft'&&row.status==='draft';const issued=row.source==='new_platform_issued'&&['issued','paid','void'].includes(row.status);
 if(!draft&&!issued)throw new Error('Historical invoices require their original PDF.');
 const paymentReady=Boolean(details&&['paybill','paybillAccount','bank','branch','bankName','bankAccount'].every(k=>typeof details[k]==='string'&&details[k].trim())&&/^\d{3,12}$/.test(details.paybill)&&/^\d{1,30}$/.test(details.paybillAccount)&&/^\d{5,30}$/.test(details.bankAccount));
 // Issuance is independent of payment instructions. Never invent a destination.
 const doc=new PDFDocument({size:'A4',margin:0,autoFirstPage:true,info:{Title:row.invoice_number,Author:'PPPSK'}});
 const chunks=[];const result=new Promise((resolve,reject)=>{doc.on('data',b=>chunks.push(b));doc.on('end',()=>resolve(Buffer.concat(chunks)));doc.on('error',reject);});
 const left=36,w=523,right=left+w;
 const fontDir=path.join(process.cwd(),'node_modules','@fontsource','noto-sans','files');
 const regular=path.join(fontDir,'noto-sans-latin-400-normal.woff'),bold=path.join(fontDir,'noto-sans-latin-700-normal.woff');
 const useNoto=fs.existsSync(regular)&&fs.existsSync(bold);
 if(useNoto){doc.registerFont('Regular',regular);doc.registerFont('Bold',bold);}
 const text=(v,x,y,width,{size=9,color=dark,b=false,align='left',height=32}={})=>{doc.font(useNoto?(b?'Bold':'Regular'):(b?'Helvetica-Bold':'Helvetica')).fontSize(size).fillColor(color).text(display(v),x,y,{width,align,height,ellipsis:true,lineGap:1});};
 const line=(y,color='#d4dfd6',weight=0.7)=>doc.moveTo(left,y).lineTo(right,y).strokeColor(color).lineWidth(weight).stroke();
 const box=(x,y,width,height,color,border)=>{doc.rect(x,y,width,height).fill(color);if(border)doc.rect(x,y,width,height).strokeColor(border).lineWidth(.6).stroke();};
 const pair=(label,value,x,y,width)=>{text(label,x,y,width,{size:7,color:muted,b:true,height:12});text(value,x,y+14,width,{size:9.4,b:true,height:30});};
 const logo=path.join(process.cwd(),'public','ppps-reference','assets','_next','pppsklogocdd8.png');
 if(fs.existsSync(logo)){try{doc.image(logo,267,30,{fit:[60,60],align:'center',valign:'center'});}catch{}}
 text('PUBLIC POLICY PROFESSIONALS SOCIETY OF KENYA (PPPSK)',left,111,285,{size:12,b:true,color:green,height:38});
 text(row.subject==='membership'?'MEMBERSHIP SUBSCRIPTION INVOICE':row.subject==='donation'?'VOLUNTARY DONATION INVOICE':title(row.subject).toUpperCase()+' INVOICE',337,111,222,{size:12,b:true,color:green,align:'right',height:38});
 text('Website: pppsk.org',left,153,300,{size:8,color:muted});text(row.invoice_number,337,153,222,{size:9,align:'right'});
 box(479,169,80,18,pale);text(title(row.status),483,172,72,{size:8,b:true,color:green,align:'center'});
 line(201,green,2);
 pair('INVOICE DATE',date(row.issued_at),left,218,160);pair('DUE DATE',date(row.due_on),216,218,150);pair('SUBJECT',title(row.subject),396,218,163);
 box(left,270,w,104,'#f5f7f6','#cad9d0');text('BILLED TO',left+14,282,w-28,{size:8,b:true,color:green});
 pair('FULL NAME',row.billed_to_name,left+14,300,240);pair('EMAIL ADDRESS',row.billed_to_email,300,300,245);
 if(row.subject==='membership'){pair('MEMBERSHIP NUMBER',row.membership_number_snapshot,left+14,336,240);pair('MEMBERSHIP CATEGORY',row.membership_category,300,336,245);}else if(row.subject==='donation'){text('VOLUNTARY CONTRIBUTION — NO PAYMENT RECORDED',left+14,340,w-28,{size:9,b:true,color:green});}else{text(row.status==='paid'?'PAYMENT RECEIVED':row.status==='issued'?'PENDING PAYMENT':'NOT PAYABLE',left+14,340,w-28,{size:9,b:true,color:green});}
 box(left,392,w,27,green);text('Description',left+10,400,270,{size:9,b:true,color:'white'});text('Qty',322,400,38,{size:9,b:true,color:'white',align:'center'});text('Rate (KES)',369,400,84,{size:9,b:true,color:'white',align:'right'});text('Amount (KES)',460,400,89,{size:9,b:true,color:'white',align:'right'});
 const amount=(Number(row.amount_minor)/100).toFixed(2);
 text(row.description||title(row.subject),left+10,432,270,{size:9,height:40});text('1',322,432,38,{align:'center'});text(amount,369,432,84,{align:'right'});text(amount,460,432,89,{align:'right'});line(478,green,1.5);
 text(row.status==='paid'?'TOTAL PAID:':row.status==='void'?'VOID — ORIGINAL AMOUNT:':row.status==='draft'?'DRAFT TOTAL:':row.subject==='donation'?'VOLUNTARY AMOUNT:':'TOTAL AMOUNT DUE:',230,489,203,{size:10,b:true,align:'right'});text('KES '+amount,440,489,119,{size:10.5,b:true,color:green,align:'right'});

 box(left,520,w,178,pale);box(left,520,3,178,green);text('PAYMENT INFORMATION',left+15,531,w-30,{size:9,b:true,color:green});
 if(row.status==='issued'&&paymentReady){
  const paymentLine=(label,value,y)=>{text(label,left+15,y,235,{size:9,height:14});text(value,left+250,y,w-265,{size:9,b:true,height:15});};
  paymentLine('Paybill Number:',details.paybill,552);paymentLine('Account Number:',details.paybillAccount,569);
  doc.moveTo(left+15,589).lineTo(right-15,589).strokeColor('#bccdc1').lineWidth(.7).stroke();
  text('BANK TRANSFER:',left+15,598,w-30,{size:9,b:true});
  paymentLine('Bank Name:',details.bank,616);paymentLine('Branch:',details.branch,633);paymentLine('Account Name:',details.bankName,650);paymentLine('Account Number:',details.bankAccount,667);
 }else if(row.status==='issued'){text('Invoice reference: '+row.invoice_number,left+15,552,w-30,{size:10,b:true,height:28});text('Use this invoice to arrange payment through the PPPSK Secretariat. Confirm the official payment instructions before transferring funds. No payment destination is printed because verified instructions are not available.',left+15,590,w-30,{size:10,height:90});}else{text(row.status==='paid'?'Payment recorded. Receipt: '+display(row.receipt_number):row.status==='void'?'This invoice is void. Do not pay.':'Draft only — not a request for payment.',left+15,558,w-30,{size:10,b:true,height:62});}
 box(left,710,w,66,'#fff9e8');box(left,710,3,66,'#eda53c');text('Notes',left+15,718,w-30,{size:9,b:true,color:'#77502a'});
 const note=row.subject==='donation'?'Thank you for your generosity. We look forward to your voluntary donation. This invoice is not a receipt or a binding obligation.':row.status==='issued'&&row.subject==='conference_submission'?'Thank you for your ICPPI 2027 submission. Pay using the details above and quote the invoice number; your submission fee is shown as pending until payment is confirmed.':row.status==='issued'?'Thank you for registering for membership. Keep your invoice number and payment confirmation for reconciliation.':row.status==='paid'?'Payment has been recorded. This invoice is not an additional payment request.':row.status==='void'?'Do not pay this void invoice.':'Draft generated from the member tier and fee. Not issued; no payment requested.';
 text(note,left+15,733,w-30,{size:8.4,height:27});text('System-generated PDF. No physical signature required.',left+15,761,w-30,{size:7});
 line(788);text('PPPSK • Membership and billing',left,799,320,{size:7,color:muted});text('pppsk.org',373,799,186,{size:7,color:muted,align:'right'});
 doc.end();return result;
}
