export type InvoiceRecord={invoice_number:string;receipt_number:string|null;subject:string;amount_minor:number;currency:string;status:'paid'|'issued'|'void'|'draft';billed_to_name:string;billed_to_email:string;owner_user_id?:string|null};
export const invoiceScopes:Record<string,string[]|null>={
 '/admin/payments':null,
 '/admin/members/invoices':['membership'],
 '/admin/conference/invoices':[],
 '/admin/innovation/invoices':['innovation_submission'],
 '/admin/academy/invoices':['enrollment','institutional_booking'],
 '/admin/events/invoices':['event_registration']
};
export function money(minor:number){return new Intl.NumberFormat('en-KE',{style:'currency',currency:'KES',maximumFractionDigits:2}).format(Number(minor)/100);}
