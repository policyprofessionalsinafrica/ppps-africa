import assert from 'node:assert/strict';
import {parseInvoiceRegister,summarize} from './reconcile-legacy-invoices.mjs';
const row=(id,receipt,status,subject='membership')=>'PPPSK-INV-2026-'+id+'\n'+(receipt?'PPPSK-RCP-2026-'+receipt+'\n':'')+subject+'\nKES 7,500\n'+status+'\nExample Member\nmember@example.invalid\n';
const text=row('000001','000001','Paid')+row('000002','','Issued','event_registration')+row('000003','','Void');
const parsed=parseInvoiceRegister(text);assert.equal(parsed.length,3);assert.equal(parsed[0].amountMinor,750000);assert.equal(parsed[1].receiptNumber,null);assert.equal(summarize(parsed).paidAmountMinor,750000);assert.deepEqual(summarize(parsed).statuses,{paid:1,issued:1,void:1,draft:0});
assert.throws(()=>parseInvoiceRegister(text+row('000001','000002','Paid')),/Duplicate invoice/);assert.throws(()=>parseInvoiceRegister(text+row('000004','000001','Paid')),/Duplicate receipt/);assert.throws(()=>parseInvoiceRegister(row('000005','','Paid')),/Receipt\/status/);assert.throws(()=>parseInvoiceRegister(text+'PPPSK-INV-2026-000006'),/Incomplete/);
console.log('Legacy invoice reconciliation tests passed.');
