'use server';
import {authConfig} from '../../server/auth-config';
export type BookingState={ok:boolean;message:string};
const email=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;
/** Step 1 of corporate booking: the organisation is stored as a message in the Secretariat inbox (admin → Messages). */
export async function registerOrganisation(_s:BookingState,form:FormData):Promise<BookingState>{
 if(String(form.get('website')??'')!=='')return {ok:true,message:'Thank you.'};
 const read=(k:string)=>String(form.get(k)??'').trim();
 const org=read('organisation'),from=read('email'),phone=read('phone'),programme=read('programme').slice(0,160),seats=read('seats'),currency=read('currency'),promo=read('promo').slice(0,40);
 if(!org||org.length>120||!email.test(from)||from.length>254||phone.length>40||!/^\d{1,3}$/.test(seats||'1'))return {ok:false,message:'Please enter your organisation name and a valid contact email.'};
 const message=['Corporate booking – organisation registration','Organisation: '+org,programme?'Programme: '+programme:'',seats?'Seats: '+seats:'',currency?'Currency: '+currency:'',promo?'Promo code: '+promo:'',phone?'Phone: '+phone:''].filter(Boolean).join('\n');
 let saved=false;
 try{const {url,key}=authConfig();const r=await fetch(url+'/rest/v1/rpc/ppps_submit_contact',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({p_name:org,p_email:from,p_message:message}),cache:'no-store',signal:AbortSignal.timeout(10000)});saved=r.ok&&(await r.json())===true;}catch{saved=false;}
 return saved?{ok:true,message:'Organisation registered. The Academy team will email you the invoice and payment options within 2 business days.'}:{ok:false,message:'We could not register your organisation right now. Please try again later or email info@pppsk.org.'};
}
