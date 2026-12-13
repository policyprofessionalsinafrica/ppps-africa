'use server';
import {revalidatePath} from 'next/cache';
import {currentSession,adminRead,adminWrite,callInnovationRpc} from '../server/session';

type Result={ok:boolean;message:string};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const clean=(v:unknown,max=3000)=>String(v??'').trim().slice(0,max);
async function admin(){const s=await currentSession();return s&&(s.admin||s.innovationRoles.some(x=>x.role==='innovation_admin'||x.role==='challenge_coordinator'))?s:null;}
function refresh(){revalidatePath('/admin/innovation','layout');revalidatePath('/account');}

export async function setInnovationStatus(id:string,status:string,note=''):Promise<Result>{
 const s=await admin();if(!s)return {ok:false,message:'You are not authorized.'};
 const allowed=['draft','submitted','pending_payment','paid','eligibility_screening','in_review','revision','advanced','finalist','winner','rejected'];
 if(!uuid.test(id)||!allowed.includes(status)||clean(note,2000).length<((status==='rejected'||status==='revision')?4:0))return {ok:false,message:'Choose a valid stage and include a reason when rejecting or requesting changes.'};
 const result=await callInnovationRpc(s,'ppps_innovation_set_status',{p_submission:id,p_status:status,p_reason:clean(note,2000)});
 if(result!==true)return {ok:false,message:'The stage change was not saved.'};
 const rows=await adminRead(s,'ppps_conference_submissions','select=title,reference,author_email,invoice_number,fee_status&id=eq.'+id+'&kind=eq.innovation&limit=1');const applicant=rows?.[0];
 const key=process.env.RESEND_API_KEY?.trim(),from=process.env.PPPS_RESEND_FROM?.trim(),to=String(applicant?.author_email??'');
 if(key&&from&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)){
  const title=clean(applicant?.title,300)||'your innovation application',label=status.replaceAll('_',' ');
  const detail=note?'<p style="white-space:pre-wrap">'+clean(note,2000).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))+'</p>':'';
  const finalistInvoice=status==='finalist'&&applicant?.fee_status!=='paid'&&applicant?.invoice_number?'<p>A finalist registration invoice has been issued: <strong>'+clean(applicant.invoice_number,80)+'</strong>. Sign in to your PPPSK account to view the invoice and payment instructions.</p>':'';
  await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({from,to:[to],reply_to:'info@pppsk.org',subject:'Innovation application update · PPPSK',html:'<div style="font-family:Arial,sans-serif;color:#15251e;max-width:600px;margin:auto"><h2>Application update</h2><p>The status of <strong>'+title.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))+'</strong> is now <strong>'+label+'</strong>.</p><p>Reference: '+clean(applicant?.reference,80)+'</p>'+detail+finalistInvoice+'<p>Sign in to your PPPSK account to review your application progress.</p></div>'}),signal:AbortSignal.timeout(10000)}).catch(()=>null);
 }
 refresh();return {ok:true,message:'Application stage updated and status history recorded.'};
}

export async function assignInnovationJudge(submissionId:string,reviewerId:string,stage='Evaluation'):Promise<Result>{
 const s=await admin();if(!s)return {ok:false,message:'You are not authorized.'};
 if(!uuid.test(submissionId)||!uuid.test(reviewerId)||!clean(stage,120))return {ok:false,message:'Choose an application, judge and review stage.'};
 const result=await adminWrite(s,'ppps_innovation_assignments','POST','',{submission_id:submissionId,reviewer_id:reviewerId,stage_name:clean(stage,120),assigned_by:s.user.id});
 if(result.ok)await setInnovationStatus(submissionId,'in_review');
 refresh();return {ok:result.ok,message:result.ok?'Judge assigned.':result.error??'Assignment was not saved.'};
}
export async function linkInnovationJudgeAccount(reviewerId:string):Promise<Result>{
 const s=await admin();if(!s)return {ok:false,message:'You are not authorized.'};
 if(!uuid.test(reviewerId))return {ok:false,message:'Invalid judge.'};
 const rows=await adminRead(s,'ppps_reviewers','select=email&id=eq.'+reviewerId+'&kind=eq.judge&status=eq.approved&limit=1');const email=String(rows?.[0]?.email??'');
 if(!email)return {ok:false,message:'Approved judge email not found.'};
 const result=await callInnovationRpc(s,'ppps_admin_link_innovation_judge',{p_judge:reviewerId,p_email:email});
 refresh();return {ok:result===true,message:result===true?'Judge account linked. The judge can sign in to /account/judge.':'Could not find a verified account for that judge email.'};
}

export async function saveInnovationRubric(cohortId:string,criteria:{name:string;weight:number}[]):Promise<Result>{
 const s=await admin();if(!s)return {ok:false,message:'You are not authorized.'};
 const rows=criteria.map(x=>({name:clean(x.name,160),weight:Number(x.weight)})).filter(x=>x.name);
 if(!uuid.test(cohortId)||rows.length<1||rows.length>12||rows.some(x=>!Number.isFinite(x.weight)||x.weight<=0)||Math.round(rows.reduce((n,x)=>n+x.weight,0))!==100)return {ok:false,message:'Use 1–12 criteria with positive weights adding to exactly 100%.'};
 const result=await adminWrite(s,'ppps_cohorts','PATCH','id=eq.'+cohortId,{evaluation_criteria:rows});refresh();return {ok:result.ok,message:result.ok?'Evaluation framework saved.':result.error??'Framework was not saved.'};
}

export async function saveInnovationAward(id:string,data:{decision:string;prize:string;value:string;support:string;pitchAt:string;pitchVenue:string;certificate:string;decisionNote?:string}):Promise<Result>{
 const s=await admin();if(!s)return {ok:false,message:'You are not authorized.'};
 const decision=clean(data.decision,30);if(!uuid.test(id)||!['shortlisted','finalist','winner','runner_up','not_selected'].includes(decision))return {ok:false,message:'Choose a valid award decision.'};
 const award_details={decision,prize:clean(data.prize,200),value:clean(data.value,100),support:clean(data.support,1200),pitch_at:clean(data.pitchAt,40)||null,pitch_venue:clean(data.pitchVenue,200),certificate:clean(data.certificate,200)};
 const result=await adminWrite(s,'ppps_conference_submissions','PATCH','id=eq.'+id+'&kind=eq.innovation',{award_details});
 if(!result.ok)return {ok:false,message:result.error??'Award details were not saved.'};
 const stageByDecision:Record<string,string>={shortlisted:'advanced',finalist:'finalist',winner:'winner',runner_up:'finalist',not_selected:'rejected'};
 if(stageByDecision[decision]){
  const defaultNote=decision==='not_selected'?'The application was not selected following the final evaluation.':decision==='shortlisted'?'The application has been shortlisted for the next stage.':'';
  const notice=[clean(data.decisionNote,2000)||defaultNote,'Decision: '+decision.replaceAll('_',' '),award_details.pitch_at?'Pitch: '+award_details.pitch_at.replace('T',' ')+' EAT '+award_details.pitch_venue:'',award_details.prize,award_details.value,award_details.support].filter(Boolean).join('\n');
  const stage=await setInnovationStatus(id,stageByDecision[decision],notice);
  if(!stage.ok)return {ok:false,message:'Award details were saved, but the application stage could not be updated: '+stage.message};
 }
 if(decision==='winner'||decision==='runner_up'){
  const issued=await callInnovationRpc(s,'ppps_admin_issue_innovation_certificate',{p_submission:id}) as Record<string,unknown>|null;
  refresh();return issued?.ok===true?{ok:true,message:'Award saved. Certificate '+String(issued.certificate_number)+' was generated and is available in the applicant account.'}:{ok:true,message:'Award details saved. Certificate generation needs the Innovation Lab database update.'};
 }
 refresh();return {ok:true,message:'Pitch and award details saved.'};
}

export async function grantInnovationRole(data:{memberId:string;role:string;cohort:string}):Promise<Result>{
 const s=await currentSession();if(!s?.admin)return {ok:false,message:'Only a Super Administrator can assign Innovation Lab roles.'};
 const memberId=clean(data.memberId,40),role=clean(data.role,40),cohort=clean(data.cohort,40);
 if(!uuid.test(memberId)||!['innovation_admin','challenge_coordinator'].includes(role)||(role==='innovation_admin'&&cohort)||(role==='challenge_coordinator'&&!uuid.test(cohort)))return {ok:false,message:'Select a registered PPPSK member and the required role scope.'};
 const member=await adminRead(s,'ppps_members','select=email,owner_user_id,archived_at&source_record_id=eq.'+encodeURIComponent(memberId)+'&limit=1');
 const email=String(member?.[0]?.email??'').trim().toLowerCase();
 if(!member?.[0]?.owner_user_id||member[0].archived_at||!/^\S+@\S+\.\S+$/.test(email))return {ok:false,message:'That member does not have an active linked account. Select a registered member with a linked PPPSK login.'};
 const result=await callInnovationRpc(s,'ppps_admin_set_innovation_role',{p_email:email,p_role:role,p_cohort:cohort||null,p_enabled:true});refresh();return {ok:result===true,message:result===true?'Innovation role assigned. The user must sign in again to refresh access.':'Could not assign the role. Confirm the user has a verified PPPSK account and apply the pending Innovation migration.'};
}

export async function addInnovationMonitoring(id:string,data:{type:string;title:string;details:string;progress:string}):Promise<Result>{
 const s=await admin();if(!s)return {ok:false,message:'You are not authorized.'};
 const allowed=['mentorship','implementation','partnership','funding','commercialisation','policy_adoption','impact'];const progress=data.progress===''?null:Number(data.progress);
 if(!uuid.test(id)||!allowed.includes(data.type)||clean(data.title,200).length<3||!Number.isInteger(progress===null?0:progress)||(progress!==null&&(progress<0||progress>100)))return {ok:false,message:'Enter a title, update type and progress from 0 to 100.'};
 const result=await adminWrite(s,'ppps_innovation_monitoring_updates','POST','',{submission_id:id,update_type:data.type,title:clean(data.title,200),details:clean(data.details,3000),progress_percent:progress,recorded_by:s.user.id});
 refresh();return {ok:result.ok,message:result.ok?'Monitoring update recorded.':result.error??'Update was not saved.'};
}

export async function saveInnovationChallenge(_state:Result|null,f:FormData):Promise<Result>{
 const s=await admin();if(!s)return {ok:false,message:'You are not authorized.'};
 const id=clean(f.get('id'),40),name=clean(f.get('name'),200),theme=clean(f.get('theme'),300),objectives=clean(f.get('objectives'),3000),eligibility=clean(f.get('eligibility'),3000),guidelines=clean(f.get('guidelines'),3000),opens=clean(f.get('opens_at'),40),closes=clean(f.get('closes_at'),40),fee=Number(f.get('fee_kes')||0),feeTiming=clean(f.get('fee_timing'),20),status=clean(f.get('status'),20),slots=Number(f.get('slots')||3);
 let criteria:{name:string;weight:number}[]=[],awards:{title:string;description:string}[]=[],requirements:{name:string;required:boolean}[]=[];
 try{criteria=JSON.parse(String(f.get('criteria')||'[]'));awards=String(f.get('awards')||'').split('\n').map((x,i)=>x.trim()).filter(Boolean).map((title,i)=>({title,description:''}));requirements=String(f.get('requirements')||'').split('\n').map(x=>x.trim()).filter(Boolean).map(name=>({name,required:true}));}catch{return {ok:false,message:'Challenge settings are not formatted correctly.'};}
 if(name.length<3||theme.length<3||!objectives||!eligibility||!guidelines||!Number.isInteger(fee)||fee<0||fee>10000000||!Number.isInteger(slots)||slots<0||!['none','submission','finalist'].includes(feeTiming)||!['draft','active','closed','archived'].includes(status))return {ok:false,message:'Complete the challenge title, theme, objectives, eligibility, guidelines and valid dates/fee.'};
 if(criteria.length<1||criteria.length>12||criteria.some(c=>!c.name||!Number.isFinite(Number(c.weight))||Number(c.weight)<=0)||Math.round(criteria.reduce((n,c)=>n+Number(c.weight),0))!==100)return {ok:false,message:'Evaluation criteria weights must be positive and total exactly 100%.'};
 const dateValue=(x:string)=>x?new Date(x+':00+03:00').toISOString():null;let opening:string|null=null,closing:string|null=null;
 try{opening=dateValue(opens);closing=dateValue(closes);}catch{return {ok:false,message:'Enter valid application opening and closing dates.'};}
 if(opening&&closing&&closing<=opening)return {ok:false,message:'The closing date must be after the opening date.'};
 const row={name,theme,objectives,eligibility_criteria:eligibility,application_guidelines:guidelines,opens_at:opening,closes_at:closing,application_fee_minor:fee*100,fee_timing:fee===0?'none':feeTiming,awards,supporting_requirements:requirements,evaluation_criteria:criteria,status,published_at:status==='active'?new Date().toISOString():null,archived_at:status==='archived'?new Date().toISOString():null,slots_per_stage:slots};
 if(id&&!uuid.test(id))return {ok:false,message:'Invalid challenge.'};
 const result=id?await adminWrite(s,'ppps_cohorts','PATCH','id=eq.'+id,row):await adminWrite(s,'ppps_cohorts','POST','',row);
 refresh();return {ok:result.ok,message:result.ok?'Challenge settings saved.':result.error??'Challenge was not saved.'};
}

export async function recordInnovationFee(id:string,invoice:string,action:string,reason:string):Promise<Result>{
 const s=await currentSession();
 if(!s?.admin||!uuid.test(id)||!invoice||reason.trim().length<5)return {ok:false,message:'An administrator and a supporting reason are required.'};
 const saved=await callInnovationRpc(s,'ppps_innovation_fee_decision',{p_submission:id,p_invoice:invoice,p_action:action,p_reason:reason.trim()});
 if(saved!==true)return {ok:false,message:'Fee not changed. Check the current invoice and payment status.'};
 refresh();revalidatePath('/admin/innovation/invoices');
 return {ok:true,message:'Fee decision recorded in the application history.'};
}
