import PDFDocument from 'pdfkit';
import fs from 'node:fs';
import path from 'node:path';
const green='#193e2b',muted='#69756f',dark='#202822',pale='#e7f2eb';
const clean=v=>String(v??'').replace(/[\x00-\x1f\x7f]/g,' ').trim();
const display=v=>clean(v)||'—';
const title=v=>clean(v).replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());
const date=v=>{if(!v)return '—';const d=new Date(v);return Number.isNaN(d.getTime())?'—':new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'Africa/Nairobi'}).format(d);};
export async function renderInvoice(row){
 if(row.source!=='new_platform_draft'||row.status!=='draft')throw new Error('Only new platform drafts may be generated; historical invoices require their original PDF.');
 const doc=new PDFDocument({size:'A4',margin:0,autoFirstPage:true,info:{Title:row.invoice_number,Author:'PPPS Africa'}});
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
 text(row.subject==='membership'?'MEMBERSHIP SUBSCRIPTION INVOICE':title(row.subject).toUpperCase()+' INVOICE',337,111,222,{size:12,b:true,color:green,align:'right',height:38});
 text('Website: pppsafrica.org',left,153,300,{size:8,color:muted});text(row.invoice_number,337,153,222,{size:9,align:'right'});
 box(479,169,80,18,pale);text(title(row.status),483,172,72,{size:8,b:true,color:green,align:'center'});
 line(201,green,2);
 pair('INVOICE DATE',date(row.issued_at),left,218,160);pair('DUE DATE',date(row.due_on),216,218,150);pair('SUBJECT',title(row.subject),396,218,163);
 box(left,270,w,104,'#f5f7f6','#cad9d0');text('BILLED TO',left+14,282,w-28,{size:8,b:true,color:green});
 pair('FULL NAME',row.billed_to_name,left+14,300,240);pair('EMAIL ADDRESS',row.billed_to_email,300,300,245);
 pair('MEMBERSHIP NUMBER',row.membership_number_snapshot,left+14,336,240);pair('MEMBERSHIP CATEGORY',row.membership_category,300,336,245);
 box(left,392,w,27,green);text('Description',left+10,400,270,{size:9,b:true,color:'white'});text('Qty',322,400,38,{size:9,b:true,color:'white',align:'center'});text('Rate (KES)',369,400,84,{size:9,b:true,color:'white',align:'right'});text('Amount (KES)',460,400,89,{size:9,b:true,color:'white',align:'right'});
 const amount=(Number(row.amount_minor)/100).toFixed(2);
 text(row.description||title(row.subject),left+10,432,270,{size:9,height:40});text('1',322,432,38,{align:'center'});text(amount,369,432,84,{align:'right'});text(amount,460,432,89,{align:'right'});line(478,green,1.5);
 text(row.status==='paid'?'TOTAL PAID:':row.status==='void'?'VOID — ORIGINAL AMOUNT:':row.status==='draft'?'DRAFT TOTAL:':'TOTAL AMOUNT DUE:',230,489,203,{size:10,b:true,align:'right'});text('KES '+amount,440,489,119,{size:10.5,b:true,color:green,align:'right'});
 box(left,525,w,119,pale);box(left,525,3,119,green);text('PAYMENT INFORMATION',left+15,536,w-30,{size:9,b:true,color:green});
 // Payment destinations are never copied automatically from a historical sample.
 const paybill=clean(process.env.PPPS_VERIFIED_PAYBILL),account=clean(process.env.PPPS_VERIFIED_PAYBILL_ACCOUNT),bank=clean(process.env.PPPS_VERIFIED_BANK),bankAccount=clean(process.env.PPPS_VERIFIED_BANK_ACCOUNT),bankName=clean(process.env.PPPS_VERIFIED_BANK_ACCOUNT_NAME);
 const approved=process.env.PPPS_PAYMENT_DETAILS_APPROVED==='1';
 if(row.status==='draft'||row.status==='void'||row.status==='paid'){text(row.status==='paid'?'Payment recorded. Receipt: '+display(row.receipt_number):row.status==='void'?'This invoice is void. Do not pay.':'Draft only — not a request for payment.',left+15,562,w-30,{size:10,b:true,height:62});}
 else if(approved&&((paybill&&account)||(bank&&bankAccount&&bankName))){let y=559;if(paybill&&account){text('Paybill: '+paybill+'  |  Account: '+account,left+15,y,w-30,{size:9,b:true});y+=23;}if(bank&&bankAccount&&bankName){text('Bank: '+bank+'  |  Account: '+bankAccount,left+15,y,w-30,{size:9,b:true});text('Account name: '+bankName,left+15,y+20,w-30,{size:9});}}
 else{text('Payment instructions have not been verified for this migrated platform. Contact the Secretariat before paying.',left+15,559,w-30,{size:9,height:60});}
 box(left,662,w,94,'#fff9e8');box(left,662,3,94,'#eda53c');text('Notes',left+15,674,w-30,{size:9,b:true,color:'#77502a'});
 const note='Draft generated from the verified member tier and fee. Not issued; no payment requested.';
 text(note,left+15,691,w-30,{size:8.4,height:39});text('System-generated PDF. No physical signature required.',left+15,731,w-30,{size:8});
 line(788);text('PPPS Africa • Membership and billing',left,799,320,{size:7,color:muted});text('pppsafrica.org',373,799,186,{size:7,color:muted,align:'right'});
 doc.end();return result;
}
