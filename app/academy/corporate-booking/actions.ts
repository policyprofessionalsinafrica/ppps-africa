'use server';
import {authConfig} from '../../server/auth-config';
export type BookingState={ok:boolean;message:string;reference?:string;total?:string};
const email=/^[^@\s]+@[^@\s]+\.[^@\s]+$/,uuid=/^[0-9a-f-]{36}$/i;
async function rpc(name:string,body:object){const {url,key}=authConfig();const r=await fetch(url+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(10000)});if(!r.ok)throw new Error('rpc');return r.json();}
/** Referral / promo code check for the booking card: returns the referring organisation or null. */
export async function checkPromo(code:string):Promise<{valid:boolean;by?:string}>{
 const c=code.trim().slice(0,40);if(c.length<2)return {valid:false};
 try{const by=await rpc('ppps_check_promo',{p_code:c});return typeof by==='string'?{valid:true,by}:{valid:false};}catch{return {valid:false};}
}
const errors:Record<string,string>={invalid:'Please check the organisation name, contact email and number of seats.',limit:'Too many bookings from this email today. Please try again tomorrow or email info@pppsk.org.',not_found:'This session is no longer open for booking.',no_fee:'This session has no published fee yet. Please email info@pppsk.org to book.',promo:'That promo / referral code is not valid. Remove it or check the spelling.'};
const money=(minor:number,cur:string)=>(cur==='KES'?'Ksh ':'US$')+(minor/100).toLocaleString('en-US',{maximumFractionDigits:2});
/** Registers the organisation and records its seat booking (unpaid) for the Academy team to invoice and confirm. */
export async function registerOrganisation(_s:BookingState,form:FormData):Promise<BookingState>{
 if(String(form.get('website')??'')!=='')return {ok:true,message:'Thank you.'};
 const read=(k:string)=>String(form.get(k)??'').trim();
 const org=read('organisation'),from=read('email'),phone=read('phone'),offering=read('offering'),ticket=read('ticket'),seats=Number(read('seats')||'0'),currency=read('currency')==='USD'?'USD':'KES',promo=read('promo').slice(0,40);
 if(!org||org.length>120||!email.test(from)||from.length>254||phone.length>40||!Number.isInteger(seats)||seats<1||seats>200||(!!offering===!!ticket)||(offering&&!uuid.test(offering))||(ticket&&!uuid.test(ticket)))return {ok:false,message:errors.invalid};
 let r:{ok:boolean;error?:string;reference?:string;title?:string;seats?:number;currency?:string;amount_minor?:number;discount_pct?:number};
 try{r=await rpc('ppps_submit_corporate_booking',{p_org:org,p_email:from,p_phone:phone||null,p_offering:offering||null,p_ticket:ticket||null,p_seats:seats,p_currency:currency,p_promo:promo||null});}
 catch{return {ok:false,message:'We could not complete the booking right now. Please try again shortly or email info@pppsk.org.'};}
 if(!r.ok)return {ok:false,message:errors[r.error??'']??errors.invalid};
 const total=money(r.amount_minor??0,r.currency??currency);
 const apiKey=process.env.RESEND_API_KEY?.trim(),sender=process.env.PPPS_RESEND_FROM?.trim();
 if(apiKey&&sender)try{await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},body:JSON.stringify({from:sender,to:[from],cc:['info@pppsk.org'],subject:'PPPSK Academy corporate booking '+r.reference,text:['Dear '+org+',','','Thank you for booking with PPPSK Academy.','','Reference: '+r.reference,'Programme: '+r.title,'Seats: '+r.seats+(r.discount_pct?' ('+r.discount_pct+'% group discount applied)':''),'Total: '+total,'','Our team will send your invoice and payment options within 2 business days. Once payment is confirmed you can name your delegates and certificates will be emailed to each of them.','','PPPSK Academy'].join('\n')}),signal:AbortSignal.timeout(8000)});}catch{/* the booking is stored either way */}
 return {ok:true,reference:r.reference,total,message:'Booking received for '+r.title+'. We have emailed a confirmation to '+from+' and will send your invoice and payment options within 2 business days.'};
}
