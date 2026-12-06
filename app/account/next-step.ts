export type NextStep={tone:'action'|'wait'|'done';title:string;text:string;href?:string;label?:string};
type Member={membership_tier:string|null;legacy_status:string;membership_number:string|null;archived_at?:string|null}|null;

/** The single most useful thing a member can do next, from their membership state. Keeps every public "Join / Renew / Pay" path pointing at one place: the dashboard. */
export function nextStep(member:Member,expiresOn:string|null|undefined,hasOpenInvoice:boolean,paths:{plans:string;confirm:string;application:string},today:string):NextStep{
 if(!member)return {tone:'action',title:'Complete your membership application',text:'Tell us about yourself, then choose a membership plan.',href:paths.application,label:'Start application'};
 if(member.archived_at)return {tone:'wait',title:'Your membership is archived',text:'Contact the Secretariat to restore it.',href:'/contact',label:'Contact the Secretariat'};
 const s=member.legacy_status;
 if(s==='rejected')return {tone:'wait',title:'Your application was not approved',text:'Contact the Secretariat if you would like to discuss it.',href:'/contact',label:'Contact the Secretariat'};
 if(s==='pending_verification'||s==='under_review'||s==='resubmitted')return {tone:'wait',title:s==='under_review'?'Your application is under review':'Your payment was acknowledged',text:'The Secretariat is verifying your application and documents. You will be emailed once a decision is made. No action is needed.'};
 if(s==='action_required')return {tone:'action',title:'Action required on your application',text:'The Secretariat has asked for more information. Read the comments below and resubmit your application.',href:'#application-status',label:'View comments'};
 if(s==='pending_review')return {tone:'wait',title:'Your application is being reviewed',text:'The Secretariat will email you once it has been reviewed. No action is needed.'};
 if(s==='pending_payment')return {tone:'action',title:'Pay your membership invoice',text:hasOpenInvoice?'Your invoice is ready. Pay it to activate your membership.':'Confirm your plan to generate your invoice, then pay to activate your membership.',href:paths.confirm,label:hasOpenInvoice?'View invoice and pay':'Confirm plan'};
 if(s==='active'||s==='expired'){
  const gone=s==='expired'||(expiresOn&&expiresOn<today);
  const days=expiresOn?Math.round((Date.parse(expiresOn+'T00:00:00Z')-Date.parse(today+'T00:00:00Z'))/86400000):null;
  if(gone)return {tone:'action',title:'Renew your membership',text:'Your membership has expired. Renew to restore your member benefits.',href:paths.confirm,label:'Renew membership'};
  if(days!==null&&days<=30)return {tone:'action',title:'Your membership expires in '+days+' day'+(days===1?'':'s'),text:'Renew now so your membership continues without a break.',href:paths.confirm,label:'Renew membership'};
  return {tone:'done',title:'Your membership is active',text:member.membership_number?'Member ID '+member.membership_number+'. Your invoices, receipts and certificates are below.':'Your invoices, receipts and certificates are below.',href:'#certificates',label:'View certificates'};
 }
 // registered / plan_selected
 return member.membership_tier?.trim()
  ?{tone:'action',title:'Confirm your plan',text:'You chose '+member.membership_tier+'. Confirm it to generate your membership invoice.',href:paths.confirm,label:'Confirm plan'}
  :{tone:'action',title:'Choose your membership plan',text:'Pick the plan that fits you. Your invoice is created once you confirm.',href:paths.plans,label:'Choose a plan'};
}
