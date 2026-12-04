import assert from 'node:assert/strict';
import {renderInvoice} from '../app/server/invoice-pdf.mjs';
const b=await renderInvoice({invoice_number:'PPPSK-INV-2099-900001',receipt_number:null,subject:'membership',amount_minor:750000,currency:'KES',status:'draft',billed_to_name:'Sample Member',billed_to_email:'sample@example.invalid',source:'new_platform_draft',membership_category:'Professional Member'});assert.ok(b.length>2000);assert.equal(b.subarray(0,5).toString(),'%PDF-');assert.ok(b.includes(Buffer.from('/Type /Page')));console.log('Invoice PDF smoke test passed.');
