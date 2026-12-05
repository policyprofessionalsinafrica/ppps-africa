import type {InvoiceRecord} from './invoice-types';
import type {PaymentDetails} from './invoice-payment-details';
export function renderInvoice(row:InvoiceRecord,details?:PaymentDetails):Promise<Buffer>;
