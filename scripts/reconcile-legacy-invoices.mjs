import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

export function parseInvoiceRegister(source) {
 const pattern=/(PPPSK-INV-\d{4}-\d+)\s+(?:(PPPSK-RCP-\d{4}-\d+)\s+)?([a-z_]+)\s+KES\s+([\d,]+)\s+(Paid|Issued|Void|Draft)\s+([^\r\n]+)\s+([^\s]+@[^\s]+)/g;
 const subjects=new Set(['membership','institutional_booking','enrollment','event_registration','innovation_submission']);
 const rows=[];const ids=new Set();const receipts=new Set();
 for(const m of source.matchAll(pattern)){
  const [,invoiceNumber,receiptNumber,subject,amount,status,name,email]=m;
  if(ids.has(invoiceNumber))throw Error('Duplicate invoice number');
  if(!subjects.has(subject))throw Error('Unknown invoice subject');
  if(receiptNumber&&receipts.has(receiptNumber))throw Error('Duplicate receipt number');
  if((status==='Paid')!==Boolean(receiptNumber))throw Error('Receipt/status mismatch; review source');
  const kes=Number(amount.replace(/,/g,''));
  if(!Number.isSafeInteger(kes)||kes<=0||kes>Number.MAX_SAFE_INTEGER/100)throw Error('Invalid amount');
  ids.add(invoiceNumber);if(receiptNumber)receipts.add(receiptNumber);
  rows.push({invoiceNumber,receiptNumber:receiptNumber??null,subject,amountMinor:kes*100,currency:'KES',status:status.toLowerCase(),billedToName:name.trim(),billedToEmail:email.trim(),source:'legacy_register'});
 }
 const occurrences=source.match(/PPPSK-INV-\d{4}-\d+/g)||[];
 if(occurrences.length!==rows.length||!rows.length)throw Error('Incomplete parsing; review the source securely');
 return rows;
}
export function summarize(rows){
 const summary={invoices:rows.length,statuses:{paid:0,issued:0,void:0,draft:0},subjects:{},paidAmountMinor:0,receipts:0};
 for(const row of rows){summary.statuses[row.status]++;summary.subjects[row.subject]=(summary.subjects[row.subject]||0)+1;if(row.status==='paid')summary.paidAmountMinor+=row.amountMinor;if(row.receiptNumber)summary.receipts++;}
 return summary;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const file=process.argv[2];if(!file)throw Error('Usage: node scripts/reconcile-legacy-invoices.mjs <local-private-register.txt>');
 console.log(JSON.stringify(summarize(parseInvoiceRegister(readFileSync(file,'utf8'))),null,2));
}
