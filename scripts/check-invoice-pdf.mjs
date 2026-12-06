import assert from 'node:assert/strict';
import {renderInvoice} from '../app/server/invoice-pdf.mjs';
const b=await renderInvoice({invoice_number:'PPPSK-INV-2099-900001',receipt_number:null,subject:'membership',amount_minor:750000,currency:'KES',status:'draft',billed_to_name:'Sample Member',billed_to_email:'sample@example.invalid',source:'new_platform_draft',membership_category:'Professional Member'});assert.ok(b.length>2000);assert.equal(b.subarray(0,5).toString(),'%PDF-');assert.ok(b.includes(Buffer.from('/Type /Page')));console.log('Invoice PDF smoke test passed.');

const historical={invoice_number:'PPPSK-INV-2099-000001',receipt_number:null,subject:'membership',amount_minor:750000,currency:'KES',status:'issued',billed_to_name:'Sample Member',billed_to_email:'sample@example.invalid',source:'legacy_register'};
await assert.rejects(()=>renderInvoice(historical),/historical invoices require their original PDF/i);
await assert.rejects(()=>renderInvoice({...historical,status:'draft'}),/historical invoices require their original PDF/i);
await assert.rejects(()=>renderInvoice({...historical,source:'new_platform_draft',status:'paid'}),/historical invoices require their original PDF/i);
console.log('Historical and non-draft PDF reconstruction blocked.');

const issued={...historical,source:'new_platform_issued',status:'issued',issued_at:'2099-01-01T00:00:00Z'};
const noInstructions=await renderInvoice(issued,{});assert.equal(noInstructions.subarray(0,5).toString(),'%PDF-');assert.ok(noInstructions.length>2000);const absent=await renderInvoice(issued);assert.equal(absent.subarray(0,5).toString(),'%PDF-');
const payment={paybill:'123456',paybillAccount:'1234567',bank:'Example Bank',branch:'Example Branch',bankName:'Example Organisation',bankAccount:'1234567890'};
const invoice=await renderInvoice(issued,payment);assert.equal(invoice.subarray(0,5).toString(),'%PDF-');assert.ok(invoice.length>2000);
console.log('Issued invoice renders with or without verified payment instructions; draft and historical guards remain intact.');

const donation=await renderInvoice({...issued,invoice_number:'PPPSK-DON-2099-ABCDEF0123456789ABCDEF0123456789',subject:'donation',billed_to_name:'Voluntary donor',billed_to_email:'',description:'Voluntary contribution'},payment);assert.equal(donation.subarray(0,5).toString(),'%PDF-');console.log('Voluntary donation invoice PDF rendered.');
