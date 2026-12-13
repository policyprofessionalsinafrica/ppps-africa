import {authConfig} from './auth-config';

export function startInvoiceReminders(){
 const secret=process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
 const from=process.env.PPPS_RESEND_FROM?.trim(),key=process.env.RESEND_API_KEY?.trim();
 if(!secret||!from||!key)return;
 const {url}=authConfig();
 const headers:Record<string,string>={apikey:secret,'Content-Type':'application/json'};
 if(secret.startsWith('eyJ'))headers.Authorization='Bearer '+secret;
 async function rpc(name:string,body:object){
  const r=await fetch(url+'/rest/v1/rpc/'+name,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw Error('Reminder database request failed');
  return r;
 }
 async function tick(){
  const response=await rpc('ppps_claim_innovation_reminders',{});
  const due=await response.json() as {bill:string;number:string;recipient:string;attempt:number}[];
  for(const item of due){
   if(!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(item.recipient))continue;
   const res=await fetch('https://api.resend.com/emails',{method:'POST',headers:{
    Authorization:'Bearer '+key,'Content-Type':'application/json','Idempotency-Key':'innovation-'+item.bill+'-'+item.attempt
   },body:JSON.stringify({from,to:[item.recipient],subject:'PPPSK Innovation Lab payment reminder',
    text:'Invoice '+item.number+' is still outstanding. Sign in at https://www.pppsk.org/account to view payment instructions. If you have already paid, please contact info@pppsk.org with your reference.'}),signal:AbortSignal.timeout(12000)});
   if(res.ok)await rpc('ppps_ack_innovation_reminder',{p_bill:item.bill,p_attempt:item.attempt});
   else console.warn('Innovation reminder delivery failed',res.status);
   await new Promise(resolve=>setTimeout(resolve,650));
  }
 }
 setInterval(()=>void tick().catch(()=>console.warn('Innovation reminder cycle failed')),15*60*1000).unref();
}
