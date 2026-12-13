import 'server-only'
import {authConfig} from '../server/auth-config'
import {siteOrigin,validSiteSender} from '../server/site-origin.mjs'
import type {Session} from '../server/session'
export const configId='00000000-0000-0000-0000-000000000001'
export const roles=['Managing Editor','Editor-in-Chief','Editor','Reviewer','Finance']
export const choices=['Accept','Minor revision','Major revision','Reject','Additional review required']
type Person={id:string,name:string,email:string,role:string,expertise:string}
type Event={actor:string,at:string,action:string,note:string,visible:boolean}
export type Config={team:Person[],fee:number,instructions:string,audit:Event[]}
export type Review={id:string,user:string,email:string,state:string,round:number,due:string,invited:string,completed?:string,report?:string,privateNote?:string,feedback?:string,recommendation?:string,messages:string[]}
export type Doc={id:string,kind:string,version:number,round:number,ext:string}
export type Paper={author:string,email:string,authors:string,phone:string,title:string,abstract:string,keywords:string,category:string,conflict:string,funding:string,ethics:string,ref:string,stage:string,round:number,version:number,editor?:string,files:Doc[],reviews:Review[],audit:Event[],fee:number,instructions:string,invoice?:string,reference?:string,receipt?:string,proof?:boolean,volume?:string,issue?:string,year?:string,doi?:string,registration?:string,references?:string,published?:string,blind?:string}
export type Row<T=Paper>={id:string,revision:number,data:T}
export async function db<T>(path:string,body?:unknown,method=body?'POST':'GET'):Promise<T>{
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
 if(!key)throw Error('Missing journal service configuration')
 const headers=new Headers({'Content-Type':'application/json',apikey:key})
 if(key.startsWith('eyJ'))headers.set('Authorization','Bearer '+key)
 const r=await fetch(authConfig().url+'/rest/v1/'+path,{method,headers,body:JSON.stringify(body),cache:'no-store'})
 if(!r.ok) throw Error('Journal storage '+r.status)
 return method==='PATCH'?undefined as T:await r.json()
}
export async function row<T=Paper>(id:string){
 if(!/^[0-9a-f-]{36}$/.test(id))return
 return (await db<Row<T>[]>('ppps_journal_desk?id=eq.'+id))[0]
}
export async function settings(){const c=await row<Config>(configId);if(!c)throw Error('Missing journal settings');return c}
export function access(s:Session,c:Config,p?:Paper){
 const uid=s.user.id, role=c.team.find(x=>x.id===uid)?.role,own=p?.author===uid
 const chief=!own&&role==='Editor-in-Chief', lead=!own&&(chief||role==='Managing Editor'||s.admin)
 const edit=lead||(!own&&role==='Editor'&&p?.editor===uid)
 const finance=!own&&(s.admin||role==='Finance')
 const mine=role==='Reviewer'&&!own?p?.reviews.filter(r=>r.user===uid)??[]:[]
 return {own,role,chief,lead,edit,finance,mine}
}
export async function papers(s?:Session,c?:Config){
 const list:Row[]=[]
 let filter='&data->>stage=eq.Published'
 if(s&&c){
 const {lead,role}=access(s,c),id=s.user.id
 filter=lead?'':'&or=(data->>author.eq.'+id+(role==='Reviewer'?',data->reviews.cs.'+encodeURIComponent(JSON.stringify([{user:id}])):role==='Editor'?',data->>editor.eq.'+id:role==='Finance'?',data->>invoice.not.is.null':'')+')'
 }
 for(;;){
 const batch=await db<Row[]>('ppps_journal_desk?id=neq.'+configId+filter+'&order=updated_at.desc,id&limit=100&offset='+list.length)
 list.push(...batch)
 if(batch.length<100)return list
 }
}
export function readable(p:Paper,f:Doc,a?:ReturnType<typeof access>){
 return (p.stage==='Published'&&['Article','Appendix'].includes(f.kind))||a?.edit||
 (a?.own&& !['Blind','Annotation','ReviewSupport'].includes(f.kind))||
 (f.kind==='Blind'&&p.stage==='Under Review'&&a?.mine.some(r=>r.round===f.round&&r.state==='Accepted'))
}
export async function deliver(){
 const from=process.env.PPPS_RESEND_FROM?.trim(),key=process.env.RESEND_API_KEY?.trim()
 if(!from||!key||!validSiteSender(from))return
 try{
 for(const m of await db<{id:string,recipient:string,body:string}[]>('rpc/ppps_journal_queue',{})){
 const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','Idempotency-Key':'journal-'+m.id},body:JSON.stringify({from,to:[m.recipient],subject:'PPPSK Journal · '+m.body.split('\n')[0],text:m.body+'\n\nOpen your journal desk at '+siteOrigin()+'/journal/desk'})})
 if(r.ok)await db('ppps_journal_mail?id=eq.'+m.id,{sent:new Date().toISOString()},'PATCH')
 else console.error('Journal mail pending',r.status)
 await new Promise(resolve=>setTimeout(resolve,600))
 }
 }catch{console.error('Journal notifications pending')}
}
