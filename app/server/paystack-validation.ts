import {createHmac,timingSafeEqual} from 'node:crypto';
export const referencePattern=/^ppps-[a-f0-9]{32}$/;
export function validCheckoutUrl(value:unknown):value is string{
 if(typeof value!=='string'||value.length>2048)return false;
 try{const u=new URL(value);return u.origin==='https://checkout.paystack.com'&&!u.username&&!u.password&&u.pathname.length>1;}catch{return false;}
}
function equalHex(expected:string,actual:string){return /^[a-f0-9]{128}$/i.test(actual)&&timingSafeEqual(Buffer.from(expected,'hex'),Buffer.from(actual,'hex'));}
export function validWebhook(raw:string,headers:Headers,apiKey:string,webhookSecret?:string,now=Math.floor(Date.now()/1000)){
 const modern=headers.get('paystack-signature');
 if(modern){
  if(!webhookSecret)return false;
  const values=modern.split(',').map(x=>x.trim());const time=values.find(v=>v.startsWith('t='))?.slice(2);
  if(!time||!/^\d{1,12}$/.test(time)||Math.abs(now-Number(time))>300)return false;
  const expected=createHmac('sha512',webhookSecret).update(time+'.').update(raw).digest('hex');
  return values.filter(v=>v.startsWith('v1=')).some(v=>{const hex=v.slice(3).split(':').at(-1)??'';return equalHex(expected,hex);});
 }
 const old=headers.get('x-paystack-signature')??'';
 return equalHex(createHmac('sha512',apiKey).update(raw).digest('hex'),old);
}
export function verifiedPaymentMatches(order:{reference:string;amount_minor:number;currency:string;mode:string},data:Record<string,unknown>){
 return data.status==='success'&&data.reference===order.reference&&Number.isSafeInteger(data.amount)&&data.amount===order.amount_minor&&data.currency===order.currency&&data.domain===order.mode&&(typeof data.id==='string'||Number.isSafeInteger(data.id))&&/^\d{1,30}$/.test(String(data.id));
}
