import {after} from 'next/server'
import {currentSession} from '../../server/session'
import {sameSiteRequest} from '../../server/site-origin.mjs'
import {settings,access,db,row,configId,roles,choices,deliver,type Paper,type Review} from '../data'

class Invalid extends Error{}
function check(ok:unknown,message='This action is unavailable. Refresh the journal desk and check your role.'):asserts ok{
 if(!ok)throw new Invalid(message)
}
const go=(path:string)=>new Response(null,{status:303,headers:{Location:'/journal/'+path}})
export async function POST(req:Request){
 if(!sameSiteRequest(req))return new Response(null,{status:403})
 const s=await currentSession()
 if(!s?.user.email)return new Response('Sign in again before continuing',{status:401})
 try{
 check(Number(req.headers.get('content-length'))<=24000000,'Keep the total upload below 23 MB.')
 const f=await req.formData(),uid=s.user.id,email=s.user.email,now=new Date().toISOString()
 const get=(k:string,optional=false)=>{
 const v=String(f.get(k)??'').trim()
 check((optional||v)&&v.length<=30000,'Complete all required fields, using up to 30,000 characters each.')
 return v
 }
 const op=get('op'),c=await settings(),cfg=c.data,team=cfg.team,expected=Number(get('revision'))
 const documents:{id:string,content:string}[]=[],messages:{recipient:string,body:string,due?:string,assignment?:string}[]=[]
 async function save(key_id:string,payload:unknown){
 check(await db<boolean>('rpc/ppps_journal_save',{key_id,expected,payload,documents,messages}),'This record changed. Refresh the desk before trying again.')
 after(deliver)
 }
 if(['staff','remove','fees'].includes(op)){
 check(s.admin&&expected===c.revision)
 let note=''
 if(op==='fees'){
 const amount=Number(get('fee'))
 check(Number.isSafeInteger(amount)&&amount>=0,'Use a non-negative whole KES amount.')
 cfg.fee=amount;cfg.instructions=get('instructions',!amount);note='KES '+amount
 }else if(op==='staff'){
 const address=get('email').toLowerCase(),role=get('role')
 const id=await db<string|null>('rpc/ppps_journal_user',{address})
 check(id&&roles.includes(role),'Use a confirmed PPPSK account and a valid role.')
 cfg.team=[...team.filter(x=>x.id!==id),{id,role,email:address,name:get('name'),expertise:get('expertise',role!=='Reviewer')}]
 note=address+' · '+role
 }else{
 note=get('staff');cfg.team=team.filter(x=>x.id!==note)
 }
 cfg.audit.push({actor:email,action:op,note,at:now,visible:false})
 await save(configId,cfg);return go('manage?saved=1')
 }
 const fresh=op==='submit',id=fresh?crypto.randomUUID():get('id')
 check(id!==configId)
 const old=fresh?undefined:await row(id)
 check(fresh?expected===0&&get('config')===String(c.revision):old&&old.revision===expected,'Settings or manuscript changed. Refresh and try again.')
 const p:Paper=old?.data??{author:uid,email,phone:get('phone'),authors:get('authors'),title:get('title'),abstract:get('abstract'),category:get('category'),keywords:get('keywords'),conflict:get('conflict'),funding:get('funding'),ethics:get('ethics'),fee:cfg.fee,instructions:cfg.instructions,stage:'Submitted',version:1,round:0,audit:[],files:[],reviews:[],ref:'PPPJ-'+now.slice(0,4)+'-'+id.slice(0,13).toUpperCase()}
 const {own,lead,edit,chief,mine,finance}=access(s,cfg,p),stage=p.stage
 const current=p.reviews.filter(r=>r.round===p.round)
 const active=(r:Review)=>['Invited','Accepted'].includes(r.state)
 const reviewers=team.filter(x=>x.role==='Reviewer'&&x.id!==p.author&&x.id!==p.editor)
 function mail(recipient:string,text:string,due?:string,assignment?:string){messages.push({recipient,body:p.ref+'\n'+text,due,assignment})}
 function log(action:string,note='',visible=false){
 p.audit.push({action,note,visible,actor:email,at:now})
 if(visible)mail(p.email,action+'\n'+note)
 }
 function move(next:string,note=''){p.stage=next;log(next,note,true)}
 async function file(kind:string,optional=false,word=false){
 const v=f.get(kind)
 if(optional&&(!(v instanceof File)||!v.size))return
 check(v instanceof File&&v.size&&v.size<=10000000,'Each required file must be present and at most 10 MB.')
 const b=Buffer.from(await v.arrayBuffer()),ext=v.name.split('.').pop()?.toLowerCase()
 check((ext==='pdf'&&b.subarray(0,5).toString()==='%PDF-')||(word&&ext==='docx'&&b.readUInt32BE(0)===0x504b0304&&b.includes(Buffer.from('word/document.xml'))),'Check your file format. Use PDF or a valid DOCX where allowed.')
 const id=crypto.randomUUID()
 documents.push({id,content:b.toString('base64')})
 p.files.push({id,kind,ext,round:p.round,version:p.version})
 }
 const assessed=['Editorial Assessment','Revised Manuscript Submitted','Final Editorial Decision'].includes(stage)
 const done=current.filter(r=>r.state==='Completed').length
 function complete(){if(current.filter(r=>r.state==="Completed").length>=2&&!current.some(active))move('Reviews Completed')}
 switch(op){
 case 'submit':
 check(get('original')&&get('exclusive')&&get('anonymous'))
 await file('Manuscript',false,true);await file('Title',false,true);await file('Supplement',true,true);await file('Ethics',true)
 move('Submitted','Originality, exclusive submission and anonymisation confirmed.');break
 case 'screen':check(lead&&stage==='Submitted');move('Initial Screening');break
 case 'assign':{
 check(lead&& !['Rejected','Published'].includes(stage))
 const editor=team.find(t=>t.role==='Editor'&&t.id===get('editor')&&t.id!==p.author&&!p.reviews.some(r=>r.user===t.id))
 check(editor)
 p.editor=editor.id;log('Assigned editor',editor.email);mail(editor.email,'You have been assigned this manuscript.')
 if(stage==='Initial Screening'){check(get('screened'));log('Screening checks',get('checks'));move('Editorial Assessment')}
 break}
 case 'invite':{
 check(edit&&(assessed||stage==='Under Review'))
 const due=get('due')+'T20:59:59Z',ids=[...new Set(f.getAll('reviewer').map(String))]
 check(Date.parse(due)>Date.now()&&ids.length>=(stage==='Under Review'?1:2),'Select independent reviewers and a future deadline.')
 if(stage!=='Under Review'){
 check(get('cleared'));p.round++;p.blind=[get('blind'),get('summary'),get('terms')].join('\n');await file('Blind');move('Under Review')
 }
 for(const user of ids){
 const t=reviewers.find(x=>x.id===user)
 check(t&&!p.reviews.some(r=>r.user===user&&r.round===p.round),'Choose a different registered reviewer.')
 const rid=crypto.randomUUID()
 p.reviews.push({user,email:t.email,id:rid,state:'Invited',round:p.round,due,invited:now,messages:[]})
 mail(t.email,'Confidential peer review invitation. Respond in your desk. Due '+due.slice(0,10)+'\n'+p.blind,now,rid)
 for(const t of team.filter(x=>x.id!==p.author&&(x.role==='Managing Editor'||x.role==='Editor-in-Chief'||(x.role==='Editor'&&x.id===p.editor))))mail(t.email,'Outstanding review after deadline. Check the assignment and appoint a replacement if needed.',new Date(Date.parse(due)+3600000).toISOString(),rid)
 for(const days of [-2,1,7]){
 const time=Date.parse(due)+days*86400000
 if(time>Date.now())mail(t.email,'Review '+(days<0?'due soon':'overdue')+' · '+due.slice(0,10),new Date(time).toISOString(),rid)
 }
 log('Invited reviewer',t.email+' · '+due)
 }
 break}
 case 'withdraw':case 'accept':case 'decline':case 'report':case 'message':{
 const r=current.find(x=>x.id===get('rid'))
 check(r&&active(r)&&stage==='Under Review'&&(edit||mine.includes(r)))
 if(op==='message'){
 const note=get('note');r.messages.push(now+' · '+(edit?'Editor':'Reviewer')+' · '+note)
 if(edit)mail(r.email,'New confidential message in the journal desk.')
 log('Review correspondence',r.email);break
 }
 if(op==='withdraw'){check(edit);r.state='Withdrawn';mail(r.email,'This assignment has been withdrawn.')}
 else if(op==='decline'){check(mine.includes(r));r.state='Declined';r.privateNote=get('reason')}
 else if(op==='accept'){check(mine.includes(r)&&r.state==='Invited'&&get('independent'));r.state='Accepted'}
 else{
 check(mine.includes(r)&&r.state==='Accepted'&&choices.includes(get('choice')))
 r.report=get('report');r.privateNote=get('private');r.feedback=get('feedback');r.recommendation=get('choice');r.state='Completed';r.completed=now
 await file('Annotation',true);await file('ReviewSupport',true)
 }
 if(op==='decline')mail(r.email,'Your decline has been recorded.')
 log('Review '+r.state,r.email+(op==='accept'?' · No conflict declared':''));complete();break}
 case 'consider':check(edit&&(stage==='Reviews Completed'||(stage==='Revised Manuscript Submitted'&&done>=2)));log('Editorial recommendation',get('note'));move('Final Editorial Decision');break
 case 'revise':check(edit&&(assessed||stage==='Initial Screening'));move('Revision Required',get('level')+' · '+get('note'));break
 case 'resubmit':
 check(own&&stage==='Revision Required'&&get('anonymous'));p.version++
 await file('Manuscript',false,true);await file('Response',false,true);await file('Supplement',true,true);await file('Title',true,true)
 move('Revised Manuscript Submitted');break
 case 'reject':check((chief&&assessed)||(lead&&stage==='Initial Screening'));move('Rejected',get('note'));break
 case 'approve':
 check(chief&&stage==='Final Editorial Decision'&&done>=2)
 move('Accepted',get('note'))
 if(p.fee){p.invoice='INV-'+p.ref;log('Invoice issued',p.invoice+' · KES '+p.fee+'\n'+p.instructions,true)}
 break
 case 'payment':check(own&&p.invoice&&!p.receipt);check(['M-Pesa','Bank transfer'].includes(get('method')));p.reference=get('method')+' · '+get('reference');log('Payment submitted',p.reference,true);break
 case 'confirm':check(finance&&p.reference&&!p.receipt&&get('verified'));p.receipt='REC-'+p.ref;log('Payment confirmed',p.receipt+' · KES '+p.fee,true);break
 case 'return':check(finance&&p.reference&&!p.receipt);delete p.reference;log('Payment clarification',get('note'),true);break
 case 'doi':check(lead&&stage==='Published'&&/^10\.\d{4,9}\/\S+$/.test(get('doi')));p.doi=get('doi');p.registration='Registered';log('DOI registered',p.doi,true);break
 case 'proof':check(edit&&['Accepted','Copyediting and Proofreading'].includes(stage));await file('Proof');p.proof=true;move('Copyediting and Proofreading','Please check the latest proof.');break
 case 'corrections':case 'sign':
 check(own&&p.proof&&stage==='Copyediting and Proofreading');p.proof=false
 if(op==='sign')move('Publication Processing','Proof approved')
 else log('Proof corrections requested',get('note'),true)
 break
 case 'publish':
 check(lead&&stage==='Publication Processing'&&get('cleared'))
 p.volume=get('volume');p.issue=get('issue');p.year=get('year');p.references=get('references');p.doi=get('doi',true);p.registration=get('registration')
 check(/^\d{4}$/.test(p.year)&&(!p.doi||/^10\.\d{4,9}\/\S+$/.test(p.doi))&&(p.doi||p.registration!=='Registered'),'Check publication year and DOI.')
 await file('Article');await file('Appendix',true);p.published=now;move('Published','Read your article in the journal archive.');break
 case 'letter':check(edit||own);log(own?'Author correspondence':'Editorial correspondence',get('note'),true);break
 default:check(false)
 }
 if(!['confirm','return','payment'].includes(op)){
 for(const t of team.filter(x=>x.id!==uid&&x.id!==p.author&&(['Managing Editor','Editor-in-Chief'].includes(x.role)||(x.role==='Editor'&&x.id===p.editor))))mail(t.email,p.audit.at(-1)!.action+' · Open your desk for details.')
 }else if(op==='payment')for(const t of team.filter(x=>x.role==='Finance'&&x.id!==uid))mail(t.email,'Payment awaiting reconciliation.')
 await save(id,p);return go('desk?saved=1#'+id)
 }catch(e){return new Response(e instanceof Invalid?e.message+' Use Back to return to your form.':'Unable to confirm the save. Check your desk before retrying.',{status:e instanceof Invalid?400:503})}
}
