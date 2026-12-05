export type PaymentDetails={paybill:string;paybillAccount:string;bank:string;branch:string;bankName:string;bankAccount:string};
export type InvoiceDispatch={invoice_number:string;payment_details:PaymentDetails;status:'ready'|'sending'|'accepted'|'failed'|'uncertain';accepted_at:string|null;created_at:string};
export function validPaymentDetails(value:unknown):PaymentDetails|null{
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const o=value as Record<string,unknown>;const keys=['paybill','paybillAccount','bank','branch','bankName','bankAccount'] as const;
 if(keys.some(k=>typeof o[k]!=='string'))return null;
 const details=Object.fromEntries(keys.map(k=>[k,String(o[k]).trim()])) as PaymentDetails;
 if(!/^\d{3,12}$/.test(details.paybill)||!/^\d{1,30}$/.test(details.paybillAccount)||!/^\d{5,30}$/.test(details.bankAccount)||!details.bank||details.bank.length>100||!details.branch||details.branch.length>100||!details.bankName||details.bankName.length>150)return null;
 return details;
}
export function paymentDetailsConfigured():PaymentDetails|null{
 if(process.env.PPPS_PAYMENT_DETAILS_APPROVED?.trim()!=='1')return null;
 const e=(key:string)=>String(process.env[key]??'').trim();
 const details={paybill:e('PPPS_VERIFIED_PAYBILL'),paybillAccount:e('PPPS_VERIFIED_PAYBILL_ACCOUNT'),bank:e('PPPS_VERIFIED_BANK'),branch:e('PPPS_VERIFIED_BANK_BRANCH'),bankName:e('PPPS_VERIFIED_BANK_ACCOUNT_NAME'),bankAccount:e('PPPS_VERIFIED_BANK_ACCOUNT')};
 return validPaymentDetails(details);
}
