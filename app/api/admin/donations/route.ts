import {currentSession,reviewDonationRequest} from '../../../server/session';
import {sameSiteRequest} from '../../../server/site-origin.mjs';
export const dynamic='force-dynamic';
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
export async function POST(req:Request){
 const session=await currentSession();if(!session?.admin||!sameSiteRequest(req))return reply({error:'Unauthorized'},403);
 try{const raw=await req.text();if(raw.length>1024)return reply({error:'Invalid request'},400);const b=JSON.parse(raw);if(typeof b.id!=='string'||!/^[0-9a-f-]{36}$/.test(b.id)||!['received','cancelled'].includes(b.status)||b.confirm!==true)return reply({error:'Invalid review'},400);return await reviewDonationRequest(session,b.id,b.status)?reply({ok:true}):reply({error:'Review not saved'},409);}catch{return reply({error:'Review unavailable'},502);}
}
