import {cookies} from 'next/headers';
import {cache} from 'react';
import {redirect} from 'next/navigation';
import type {InvoiceRecord} from './invoice-types';
import type {InvoiceDispatch,PaymentDetails} from './invoice-payment-details';
import {validPlanId} from './plan-confirmation';

// A publishable key is intentionally non-secret. This is not a service-role key.
import {authConfig as config,ACCESS_COOKIE as SESSION,REFRESH_COOKIE,REMEMBER_SECONDS,sessionCookie,authConnectionCategory,ADMIN_REFRESH_COOKIE,ADMIN_SINCE_COOKIE,ADMIN_IDLE_SECONDS,ADMIN_MAX_SECONDS} from './auth-config';
async function request(path:string,token?:string,init:RequestInit={}){const {url,key}=config();const headers=new Headers(init.headers);headers.set('apikey',key);if(token)headers.set('Authorization','Bearer '+token);return fetch(url+path,{...init,headers,cache:'no-store',signal:init.signal??AbortSignal.timeout(12000)});}
type AuthUser={id:string;email?:string;email_confirmed_at?:string;is_anonymous?:boolean;user_metadata?:{ppps_preferred_plan?:unknown};app_metadata?:{ppps_role?:string}};
export type Session={token:string;user:AuthUser;admin:boolean;innovationRoles:{role:'innovation_admin'|'challenge_coordinator';cohort_id:string|null}[]};
async function innovationRoles(token:string,user:AuthUser):Promise<Session['innovationRoles']>{try{const r=await request('/rest/v1/ppps_innovation_staff_roles?select=role,cohort_id&enabled=eq.true&user_id=eq.'+encodeURIComponent(user.id),token);if(!r.ok)return [];const rows=await r.json();return Array.isArray(rows)?rows.filter(x=>x.role==='innovation_admin'||x.role==='challenge_coordinator'):[];}catch{return [];}}
async function userForToken(token:string):Promise<AuthUser|null>{if(!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token))return null;try{const r=await request('/auth/v1/user',token);if(!r.ok)return null;const u=await r.json() as AuthUser;return u.id&&u.email_confirmed_at&&!u.is_anonymous?u:null;}catch{return null;}}
async function isAdmin(token:string,user:AuthUser){if(user.app_metadata?.ppps_role!=='super_admin')return false;try{const r=await request('/rest/v1/ppps_admin_access?select=enabled&user_id=eq.'+encodeURIComponent(user.id),token);if(!r.ok)return false;const rows=await r.json();return Array.isArray(rows)&&rows.length===1&&rows[0].enabled===true;}catch{return false;}}
// React cache is scoped to the server render. Never cache sessions across users or requests.
async function loadSession():Promise<Session|null>{const token=(await cookies()).get(SESSION)?.value;if(!token)return null;const user=await userForToken(token);if(!user)return null;const [admin,roles]=await Promise.all([isAdmin(token,user),innovationRoles(token,user)]);return {token,user,admin,innovationRoles:roles};}
export const currentSession=cache(loadSession);
/** Uncached: use right after signing a guest in within the same request. */
export const freshSession=loadSession;
export async function signIn(email:string,password:string,remember=false):Promise<Session|null>{
 try{const r=await request('/auth/v1/token?grant_type=password',undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});if(!r.ok)return null;const data=await r.json();if(typeof data.access_token!=='string')return null;const returned=data.user as AuthUser|undefined;const user=returned?.id&&returned.email_confirmed_at&&!returned.is_anonymous&&returned.email?.toLowerCase()===email.toLowerCase()?returned:await userForToken(data.access_token);if(!user)return null;const seconds=Math.min(900,Number(data.expires_in)||900);if(seconds<=0)return null;const admin=await isAdmin(data.access_token,user);
 const roles=await innovationRoles(data.access_token,user);const jar=await cookies();jar.set(SESSION,data.access_token,{...sessionCookie,maxAge:seconds});if(remember&&!admin&&user.app_metadata?.ppps_role!=='super_admin'&&typeof data.refresh_token==='string')jar.set(REFRESH_COOKIE,data.refresh_token,{...sessionCookie,maxAge:REMEMBER_SECONDS});else jar.delete(REFRESH_COOKIE);if(admin&&typeof data.refresh_token==='string'){jar.set(ADMIN_REFRESH_COOKIE,data.refresh_token,{...sessionCookie,maxAge:ADMIN_IDLE_SECONDS});jar.set(ADMIN_SINCE_COOKIE,String(Math.floor(Date.now()/1000)),{...sessionCookie,maxAge:ADMIN_MAX_SECONDS});}else{jar.delete(ADMIN_REFRESH_COOKIE);jar.delete(ADMIN_SINCE_COOKIE);}return {token:data.access_token,user,admin,innovationRoles:roles};
 }catch{return null;}
}
export async function signOut(){const jar=await cookies();const token=jar.get(SESSION)?.value;try{if(token)await request('/auth/v1/logout?scope=local',token,{method:'POST'});}catch{}jar.delete(SESSION);jar.delete(REFRESH_COOKIE);jar.delete(ADMIN_REFRESH_COOKIE);jar.delete(ADMIN_SINCE_COOKIE);}
export async function requireAdmin(){if(process.env.PPPS_TEST_PREVIEW==='1'&&process.env.CI==='true')return null;const session=await currentSession();if(!session)redirect('/login?next=admin');if(!session.admin)redirect('/account');return session;}
export async function requireInnovationAccess(){const session=await currentSession();if(!session)redirect('/login?next=%2Fadmin%2Finnovation');if(!session.admin&&!session.innovationRoles.some(x=>x.role==='innovation_admin'||x.role==='challenge_coordinator'))redirect('/account');return session;}
export async function getInvoices(session:Session,membershipTier?:string):Promise<InvoiceRecord[]|null>{try{const scope=!session.admin&&membershipTier?'&owner_user_id=eq.'+encodeURIComponent(session.user.id)+'&subject=eq.membership&source=eq.new_platform_issued&status=in.(issued,paid)&membership_category=eq.'+encodeURIComponent(membershipTier)+'&limit=10':'&limit=1000';const r=await request('/rest/v1/ppps_invoices?select=invoice_number,receipt_number,subject,amount_minor,currency,status,billed_to_name,billed_to_email,owner_user_id,issued_at,due_on,description,membership_category,membership_number_snapshot,source&order=invoice_number.desc'+scope,session.token);if(!r.ok)return null;const data=await r.json();if(!Array.isArray(data))return null;return data as InvoiceRecord[];}catch{return null;}}

export async function getRestoredRows<T>(session:Session,table:'ppps_enquiries'|'ppps_enrolments'|'ppps_event_registrations'|'ppps_cohort_categories'|'ppps_cohort_stages'|'ppps_reviewers'|'ppps_review_rounds'|'ppps_editorial_team'|'ppps_news'|'ppps_journal_issues'|'ppps_campaigns'|'ppps_gallery'|'ppps_institutional_orders'|'ppps_cohorts'|'ppps_bookings'|'ppps_conference_config'|'ppps_training_resources'|'ppps_refunds'|'ppps_nominations'|'ppps_conference_categories'|'ppps_expertise_categories'|'ppps_policy_expert_profiles'|'ppps_innovation_assignments'|'ppps_innovation_evaluations'|'ppps_innovation_status_history'|'ppps_innovation_monitoring_updates'|'ppps_innovation_staff_roles'|'ppps_innovation_certificates'|'ppps_agencies'|'ppps_promo_codes'|'ppps_members'|'ppps_programmes'|'ppps_events'|'ppps_event_ticket_types'|'ppps_event_images'|'ppps_gate_scans'|'ppps_course_sections'|'ppps_course_blocks'|'ppps_course_quizzes'|'ppps_course_questions'|'ppps_course_assignments'|'ppps_conference_submissions'|'ppps_conference_submission_versions'|'ppps_course_modules'|'ppps_event_registration_snapshot'|'ppps_certificate_reviews'|'ppps_offerings'|'ppps_intake_requests'|'ppps_contact_messages'|'ppps_donation_requests'|'ppps_academy_enrolment_snapshot'|'ppps_member_profiles'|'ppps_certificate_attachment_map'|'ppps_membership_checkout'|'ppps_membership_register',query:string):Promise<T[]|null>{try{const r=await request('/rest/v1/'+table+'?'+query,session.token);if(!r.ok)return null;const rows=await r.json();return Array.isArray(rows)?rows as T[]:null;}catch{return null;}}

export function adminStorageOrigin(session:Session){if(!session.admin)throw Error('Unauthorized');return config().url;}
export async function adminStorage(session:Session,path:string,init:RequestInit={}){if(!session.admin)throw Error('Unauthorized');return request('/storage/v1/'+path,session.token,{...init,signal:init.signal??AbortSignal.timeout(40000)});}
export async function submitPaymentConfirmation(session:Session,payload:{p_invoice:string;p_receipt:string;p_amount_minor:number;p_method:string;p_reference:string;p_acknowledged:boolean}):Promise<boolean>{
 if(!session.admin)return false;
 try{const r=await request('/rest/v1/rpc/ppps_confirm_payment',session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});return r.ok;}catch{return false;}
}

export async function submitIntake(session:Session,payload:{p_type:string;p_topic:string;p_message:string;p_acknowledged:boolean}):Promise<boolean>{try{const r=await request('/rest/v1/rpc/ppps_submit_intake',session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});return r.ok;}catch{return false;}}
export async function linkVerifiedMember(session:Session,payload:{p_member:string;p_evidence:string;p_acknowledged:boolean}):Promise<boolean>{if(!session.admin)return false;try{const r=await request('/rest/v1/rpc/ppps_link_verified_member',session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});return r.ok;}catch{return false;}}

export async function adminReview(session:Session,rpc:'ppps_link_verified_invoice'|'ppps_review_intake',payload:Record<string,string|boolean>){if(!session.admin)return false;try{const r=await request('/rest/v1/rpc/'+rpc,session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});return r.ok;}catch{return false;}}
export async function requestPasswordRecovery(email:string){try{const r=await request('/auth/v1/recover',undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});return r.ok;}catch{return false;}}
export async function completePasswordRecovery(email:string,token:string,password:string,verificationType:'recovery'|'invite'='recovery'){try{const r=await request('/auth/v1/verify',undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,token,type:verificationType})});if(!r.ok)return false;const d=await r.json();if(typeof d.access_token!=='string')return false;const u=await userForToken(d.access_token);if(!u||u.email?.toLowerCase()!==email.toLowerCase())return false;try{const update=await request('/auth/v1/user',d.access_token,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({password})});if(!update.ok)return false;return true;}finally{try{await request('/auth/v1/logout?scope=global',d.access_token,{method:'POST'});}catch{}}}catch{return false;}}

export async function getInvoice(session:Session,id:string):Promise<InvoiceRecord|null>{try{const r=await request('/rest/v1/ppps_invoices?select=invoice_number,receipt_number,subject,amount_minor,currency,status,billed_to_name,billed_to_email,owner_user_id,issued_at,due_on,description,membership_category,membership_number_snapshot,source&invoice_number=eq.'+encodeURIComponent(id)+'&limit=1',session.token);if(!r.ok)return null;const a=await r.json();return Array.isArray(a)&&a.length===1?a[0]:null;}catch{return null;}}
export async function createInvoiceDraft(session:Session,member:string):Promise<string|null>{if(!session.admin)return null;try{const r=await request('/rest/v1/rpc/ppps_create_membership_invoice_draft',session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_member:member,p_ack:true})});if(!r.ok)return null;const data=await r.json();return typeof data==='string'?data:null;}catch{return null;}}

export type ReleasedDocument={id:string;object_key:string;invoice_number:string|null;member_id:string|null;kind:'invoice'|'certificate';approved_at:string};
export async function releasedDocuments(session:Session,kind:'invoice'|'certificate',invoice?:string):Promise<ReleasedDocument[]|null>{try{const r=await request('/rest/v1/ppps_document_release?select=id,object_key,invoice_number,member_id,kind,approved_at&revoked_at=is.null&kind=eq.'+kind+(invoice?'&invoice_number=eq.'+encodeURIComponent(invoice):'')+'&order=approved_at.desc&limit=1000',session.token);if(!r.ok)return null;const x=await r.json();return Array.isArray(x)?x:null;}catch{return null;}}
export async function releaseDocument(session:Session,key:string):Promise<boolean>{if(!session.admin)return false;try{const r=await request('/rest/v1/rpc/ppps_release_original_document',session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_key:key,p_ack:true})});return r.ok;}catch{return false;}}
export async function readReleasedPdf(session:Session,key:string):Promise<Response>{return request('/storage/v1/object/authenticated/ppps-private-documents/'+key.split('/').map(encodeURIComponent).join('/'),session.token,{signal:AbortSignal.timeout(40000)});}

export async function adminMemberMutation(session:Session,rpc:'ppps_admin_edit_profile'|'ppps_admin_archive_members'|'ppps_admin_delete_members',payload:Record<string,unknown>):Promise<{ok:boolean;count?:number;ids?:string[]}>{
 if(!session.admin)return {ok:false};
 try{const r=await request('/rest/v1/rpc/'+rpc,session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});if(!r.ok)return {ok:false};const result=await r.json();if(rpc==='ppps_admin_delete_members')return result?.ok===true?{ok:true,count:Number(result.count),ids:Array.isArray(result.ids)?result.ids.map(String):[]}:{ok:false};return rpc==='ppps_admin_edit_profile'?{ok:result===true}:{ok:Number.isInteger(result),count:result};}catch{return {ok:false};}
}

export async function memberSelfMutation(session:Session,rpc:'ppps_member_self_edit'|'ppps_member_self_archive',payload:Record<string,unknown>){
 if(session.admin)return false;
 try{const r=await request('/rest/v1/rpc/'+rpc,session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});return r.ok&&(await r.json())===true;}catch{return false;}
}
export async function createAdminMember(session:Session,name:string,email:string):Promise<string|null>{
 if(!session.admin)return null;
 try{const r=await request('/rest/v1/rpc/ppps_admin_create_member',session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_name:name,p_email:email})});if(!r.ok)return null;const id=await r.json();return typeof id==='string'?id:null;}catch{return null;}
}
export async function memberDocumentStorage(session:Session,path:string,init:RequestInit={}){
 return request('/storage/v1/'+path,session.token,{...init,signal:init.signal??AbortSignal.timeout(40000)});
}
export async function inviteMemberAccount(session:Session,email:string):Promise<'sent'|'unconfigured'|'failed'>{
 if(!session.admin)return 'failed';
 const secret=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!secret)return 'unconfigured';
 try{const r=await fetch(config().url+'/auth/v1/invite',{method:'POST',headers:{apikey:secret,Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify({email}),cache:'no-store',signal:AbortSignal.timeout(12000)});return r.ok?'sent':'failed';}catch{return 'failed';}
}

export async function createAdminLogin(session:Session,email:string,password:string):Promise<'created'|'unconfigured'|'failed'>{
 if(!session.admin)return 'failed';
 const secret=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!secret)return 'unconfigured';
 try{const r=await fetch(config().url+'/auth/v1/admin/users',{method:'POST',headers:{apikey:secret,Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify({email,password,email_confirm:true}),cache:'no-store',signal:AbortSignal.timeout(12000)});return r.ok?'created':'failed';}catch{return 'failed';}
}
export async function billingAdminRpc<T>(session:Session,rpc:'ppps_delete_selected_invoices'|'ppps_delete_selected_certificates'|'ppps_deleted_document_pending'|'ppps_finish_document_cleanup',payload:Record<string,unknown>):Promise<T|null>{
 if(!session.admin)return null;
 try{const r=await request('/rest/v1/rpc/'+rpc,session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});if(!r.ok)return null;return await r.json() as T;}catch{return null;}
}

export async function registerEmail(email:string,password:string,preferredPlan?:unknown):Promise<'signed_in'|'verify'|'rate_limit'|'unavailable'|'invalid'|'auth_config'|'email_hook'|'signup_disabled'|'auth_connection'|'auth_dns'|'auth_timeout'|'auth_tls'>{
 try{
  const r=await request('/auth/v1/signup',undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,...(validPlanId(preferredPlan)?{data:{ppps_preferred_plan:preferredPlan}}:{})}),signal:AbortSignal.timeout(20000)});
  const data=await r.json().catch(()=>null);
  if(!r.ok){
   const code=data?.error_code??data?.code;
   // Avoid account enumeration: existing-account responses follow the same public verification screen.
   if(code==='user_already_exists'||code==='email_exists')return 'verify';
   if(r.status===429)return 'rate_limit';
   if(code==='signup_disabled'||code==='email_provider_disabled')return 'signup_disabled';
   if(typeof code==='string'&&(/^(hook_|email_send_|smtp_)/.test(code)||code==='email_address_not_authorized')){console.warn('[signup] auth email delivery rejected',{status:r.status,category:'email_hook'});return 'email_hook';}
   if(r.status===401||r.status===403){console.warn('[signup] upstream authorization failed',{status:r.status});return 'auth_config';}
   if(r.status>=500){console.warn('[signup] upstream unavailable',{status:r.status});return 'unavailable';}
   return 'invalid';
  }
  if(!data||typeof data!=='object')return 'unavailable';
  if(typeof data.access_token==='string'){
   const user=await userForToken(data.access_token);
   if(!user||user.email?.toLowerCase()!==email.toLowerCase()||user.app_metadata?.ppps_role==='super_admin')return 'unavailable';
   const seconds=Math.min(900,Number(data.expires_in)||900);
   if(seconds<=0)return 'unavailable';
   const jar=await cookies();jar.set(SESSION,data.access_token,{...sessionCookie,maxAge:seconds});jar.delete(REFRESH_COOKIE);
   return 'signed_in';
  }
  if(typeof data.id==='string'||typeof data.user?.id==='string')return 'verify';
  return 'unavailable';
 }catch(error){const category=authConnectionCategory(error);console.warn('[signup] upstream connection failed',{category});return category==='dns'?'auth_dns':category==='timeout'?'auth_timeout':category==='tls'?'auth_tls':'auth_connection';}
}
export async function resendRegistrationCode(email:string):Promise<boolean>{
 try{const r=await request('/auth/v1/resend',undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,type:'signup'})});return r.ok;}catch{return false;}
}
export async function verifyRegistrationCode(email:string,code:string):Promise<boolean>{
 try{const r=await request('/auth/v1/verify',undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,token:code,type:'email'})});if(!r.ok)return false;const d=await r.json();if(typeof d.access_token!=='string')return false;const u=await userForToken(d.access_token);if(!u||u.email?.toLowerCase()!==email.toLowerCase()||u.app_metadata?.ppps_role==='super_admin')return false;const seconds=Math.min(900,Number(d.expires_in)||900);if(seconds<=0)return false;const jar=await cookies();jar.set(SESSION,d.access_token,{...sessionCookie,maxAge:seconds});jar.delete(REFRESH_COOKIE);return true;}catch{return false;}
}
export async function submitRegistration(session:Session,name:string,profile:Record<string,unknown>):Promise<string|null>{
 if(session.admin)return null;
 try{const r=await request('/rest/v1/rpc/ppps_submit_member_registration',session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_name:name,p_profile:profile,p_confirm:true})});if(!r.ok)return null;const d=await r.json();return typeof d==='string'?d:null;}catch{return null;}
}
export async function reviewRegistration(session:Session,member:string,decision:'approve'|'reject',tier:string|null,fee:number|null):Promise<boolean>{
 if(!session.admin)return false;
 try{const r=await request('/rest/v1/rpc/ppps_review_member_application',session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_member:member,p_decision:decision,p_tier:tier,p_fee:fee})});return r.ok&&(await r.json())===true;}catch{return false;}
}

export async function resetPasswordFromLink(hash:string,password:string,remember:boolean):Promise<Session|null>{
 try{const r=await request('/auth/v1/verify',undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token_hash:hash,type:'recovery'})});
 if(!r.ok)return null;const d=await r.json();if(typeof d.access_token!=='string')return null;
 const u=await userForToken(d.access_token);if(!u?.email)return null;
 try{const update=await request('/auth/v1/user',d.access_token,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({password})});if(!update.ok)return null;}
 finally{try{await request('/auth/v1/logout?scope=global',d.access_token,{method:'POST'});}catch{}}
 return await signIn(u.email,password,remember);
 }catch{return null;}
}

export async function verifyRegistrationLink(hash:string):Promise<boolean>{
 if(!/^(?:pkce_)?[a-f0-9]{56,64}$/i.test(hash))return false;
 try{
  if(await currentSession())return false;
  const r=await request('/auth/v1/verify',undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token_hash:hash,type:'signup'})});
  if(!r.ok)return false;
  const d=await r.json();if(typeof d.access_token!=='string')return false;
  const u=await userForToken(d.access_token);
  if(!u||u.app_metadata?.ppps_role==='super_admin')return false;
  const seconds=Math.min(900,Number(d.expires_in)||900);if(seconds<=0)return false;
  const jar=await cookies();jar.set(SESSION,d.access_token,{...sessionCookie,maxAge:seconds});jar.delete(REFRESH_COOKIE);return true;
 }catch{return false;}
}

export async function selectMembershipPlan(session:Session,tier:string):Promise<boolean>{
 if(session.admin)return false;
 try{const r=await request('/rest/v1/rpc/ppps_select_membership_plan',session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_tier:tier})});return r.ok&&(await r.json())===true;}catch{return false;}
}

export async function issueMembershipInvoice(session:Session,member:string,details:PaymentDetails):Promise<string|null>{
 if(!session.admin)return null;
 try{const r=await request('/rest/v1/rpc/ppps_issue_membership_invoice',session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_member:member,p_details:details})});if(!r.ok)return null;const d=await r.json();return typeof d==='string'&&/^PPPSK-INV-\d{4}-\d+$/.test(d)?d:null;}catch{return null;}
}
export async function getInvoiceDispatch(session:Session,invoice:string):Promise<InvoiceDispatch|null>{
 try{const r=await request('/rest/v1/ppps_invoice_dispatch?select=invoice_number,payment_details,status,accepted_at,created_at&invoice_number=eq.'+encodeURIComponent(invoice)+'&limit=1',session.token);if(!r.ok)return null;const d=await r.json();return Array.isArray(d)&&d.length===1?d[0]:null;}catch{return null;}
}
export async function getInvoiceDeliveryStatuses(session:Session):Promise<{invoice_number:string;status:InvoiceDispatch['status'];accepted_at:string|null}[]|null>{
 try{const r=await request('/rest/v1/ppps_invoice_dispatch?select=invoice_number,status,accepted_at&order=created_at.desc&limit=1000',session.token);if(!r.ok)return null;const d=await r.json();return Array.isArray(d)?d:null;}catch{return null;}
}

export async function assignRegisteredPlan(session:Session,member:string,tier:string):Promise<boolean>{
 if(!session.admin)return false;
 try{const r=await request('/rest/v1/rpc/ppps_assign_registered_plan',session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_member:member,p_tier:tier})});return r.ok&&(await r.json())===true;}catch{return false;}
}

export async function certificateAdminRequest(session:Session,path:string,init:RequestInit={}){
 if(!session.admin)throw Error('Unauthorized');
 if(!/^\/ppps_certificate_templates(?:\?|$)/.test(path))throw Error('Invalid template endpoint');
 return request('/rest/v1'+path,session.token,init);
}

export async function invoicePaymentConfigurationStatus(session:Session):Promise<boolean|null>{
 if(!session.admin)return null;
 try{const r=await request('/rest/v1/rpc/ppps_invoice_payment_configuration_status',session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});if(!r.ok)return null;const v=await r.json();return typeof v==='boolean'?v:null;}catch{return null;}
}
export async function configureInvoicePayment(session:Session,details:PaymentDetails):Promise<boolean>{
 if(!session.admin)return false;
 try{const r=await request('/rest/v1/rpc/ppps_configure_invoice_payment',session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_details:details,p_confirm:true})});return r.ok&&(await r.json())===true;}catch{return false;}
}
export async function confirmOwnInvoice(session:Session,tier:string):Promise<{state:'issued';invoice:string}|{state:'unconfigured'|'ineligible'|'unavailable'}>{
 if(session.admin||session.user.app_metadata?.ppps_role==='super_admin')return {state:'ineligible'};
 try{const r=await request('/rest/v1/rpc/ppps_confirm_own_invoice',session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_tier:tier})});const d=await r.json();
 if(!r.ok){if(d?.code==='P0001'&&d?.message==='PPPS_PAYMENT_CONFIGURATION_REQUIRED')return {state:'unconfigured'};return {state:'unavailable'};}
 return typeof d==='string'&&/^PPPSK-INV-\d{4}-\d+$/.test(d)?{state:'issued',invoice:d}:{state:'ineligible'};
 }catch{return {state:'unavailable'};}
}

export type MarkPaidResult={verification:{invoice:string;member:string;member_id:string;email:string}[];receipts:string[];activated:{invoice:string;member:string;tier:string;active_from:string;expires_on:string}[];not_activated:{invoice:string;reason:string}[]};
export async function markInvoicesPaid(session:Session,payload:{p_invoices:string[];p_method:string;p_reference:string;p_acknowledged:boolean}):Promise<MarkPaidResult|null>{
 if(!session.admin)return null;
 try{const r=await request('/rest/v1/rpc/ppps_admin_mark_invoices_paid',session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});if(!r.ok)return null;const d=await r.json();if(!d||!Array.isArray(d.receipts))return null;return {verification:Array.isArray(d.verification)?d.verification:[],receipts:d.receipts.map(String),activated:Array.isArray(d.activated)?d.activated:[],not_activated:Array.isArray(d.not_activated)?d.not_activated:[]};}catch{return null;}
}

const writable=new Set(['ppps_contact_messages','ppps_enquiries','ppps_cohort_categories','ppps_cohort_stages','ppps_reviewers','ppps_review_rounds','ppps_editorial_team','ppps_news','ppps_journal_issues','ppps_campaigns','ppps_gallery','ppps_institutional_orders','ppps_cohorts','ppps_bookings','ppps_conference_config','ppps_training_resources','ppps_refunds','ppps_nominations','ppps_events','ppps_event_ticket_types','ppps_event_images','ppps_gate_scans','ppps_course_modules','ppps_course_sections','ppps_course_blocks','ppps_course_quizzes','ppps_course_questions','ppps_course_assignments','ppps_conference_submissions','ppps_conference_submission_versions','ppps_event_registration_snapshot','ppps_programmes','ppps_offerings','ppps_conference_categories','ppps_expertise_categories','ppps_policy_expert_profiles','ppps_innovation_assignments','ppps_innovation_monitoring_updates','ppps_innovation_evaluations','ppps_innovation_billing','ppps_agencies','ppps_promo_codes']);
const innovationTables=new Set(['ppps_cohorts','ppps_cohort_categories','ppps_conference_submissions','ppps_reviewers','ppps_innovation_assignments','ppps_innovation_evaluations','ppps_innovation_status_history','ppps_innovation_billing','ppps_innovation_monitoring_updates','ppps_innovation_staff_roles','ppps_innovation_certificates']);
function canInnovation(session:Session){return session.admin||session.innovationRoles.some(x=>x.role==='innovation_admin'||x.role==='challenge_coordinator');}
export async function adminRead(session:Session,table:string,query:string):Promise<Record<string,unknown>[]|null>{if(!(session.admin||innovationTables.has(table)&&canInnovation(session))||!writable.has(table)&&!innovationTables.has(table))return null;try{const r=await request('/rest/v1/'+table+'?'+query,session.token);return r.ok?await r.json():null;}catch{return null;}}
export async function adminWrite(session:Session,table:string,method:'POST'|'PATCH'|'DELETE',query:string,body?:unknown,prefer?:string):Promise<{ok:boolean;error?:string}>{
 if(!(session.admin||innovationTables.has(table)&&canInnovation(session))||!writable.has(table)&&!innovationTables.has(table))return {ok:false,error:'Not authorized.'};
 try{const r=await request('/rest/v1/'+table+(query?'?'+query:''),session.token,{method,headers:{'Content-Type':'application/json',Prefer:'return=representation'+(prefer?','+prefer:'')},body:body===undefined?undefined:JSON.stringify(body)});
  if(!r.ok){const t=await r.text();return {ok:false,error:/duplicate key|23505/.test(t)?'That value already exists.':'The change was not saved.'};}
  if(method!=='POST'){const rows=await r.json();if(!Array.isArray(rows)||!rows.length)return {ok:false,error:'Nothing was changed.'};}
  return {ok:true};}catch{return {ok:false,error:'The service did not respond. Try again.'};}
}

export async function reviewDonationRequest(session:Session,id:string,status:string):Promise<boolean>{if(!session.admin)return false;try{const r=await request('/rest/v1/rpc/ppps_review_donation_request',session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_id:id,p_status:status,p_confirm:true})});return r.ok&&(await r.json())===true;}catch{return false;}}

/** Confirms payment for a public corporate booking: issues the paid invoice and receipt (admin only). */
export async function payInstitutionalOrder(session:Session,id:string,method:string,reference:string,kesReceived?:number):Promise<{ok:boolean;message:string}>{
 if(!session.admin)return {ok:false,message:'You are not authorized.'};
 try{
  const g=await request('/rest/v1/ppps_institutional_orders?select=amount_minor,billing_email,currency&id=eq.'+id+'&status=eq.unpaid&limit=1',session.token,{method:'GET'});
  const rows=g.ok?await g.json() as {amount_minor:number|null;billing_email:string|null;currency:string}[]:[];const o=rows[0];
  if(!o)return {ok:false,message:'Order not found or already paid.'};
  if(!o.amount_minor||!o.billing_email)return {ok:false,message:'This order has no amount or billing email, so no invoice can be issued. Mark it paid from its details instead.'};
  let minor=o.amount_minor;if(o.currency==='USD'){if(!kesReceived||!(kesReceived>0))return {ok:false,message:'This order was quoted in US dollars. Enter the amount received in Kenya shillings; invoices are issued in KES.'};minor=Math.round(kesReceived*100);}
  const r=await request('/rest/v1/rpc/ppps_admin_pay_institutional_order',session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_order:id,p_amount_minor:minor,p_email:o.billing_email,p_method:method,p_reference:reference})});
  if(!r.ok)return {ok:false,message:'The payment could not be recorded. Check the method and reference (3–160 characters).'};
  const j=await r.json() as {invoice:string;receipt:string};return {ok:true,message:'Paid. Invoice '+j.invoice+' and receipt '+j.receipt+' issued.'};
 }catch{return {ok:false,message:'The server did not respond, so nothing was changed.'};}
}

export type EnrolResult={ok:boolean;error?:string;existing?:boolean;enrolment?:string;invoice?:string|null;amount_minor?:number;currency?:'KES'|'USD';status?:string;title?:string};
/** Individual enrolment: issues the invoice (KES) and records the enrolment for the signed-in member. */
export async function enrolInOffering(session:Session,offering:string,currency:'KES'|'USD'):Promise<EnrolResult>{
 if(session.admin)return {ok:false,error:'signin'};
 try{const r=await request('/rest/v1/rpc/ppps_enrol_in_offering',session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_offering:offering,p_currency:currency})});if(!r.ok)return {ok:false,error:'unavailable'};return await r.json() as EnrolResult;}catch{return {ok:false,error:'unavailable'};}
}
export async function myEnrolment(session:Session,offering:string):Promise<{id:string;invoice_number:string|null;amount_minor:number;currency:'KES'|'USD';status:string;programme_title:string}|null>{
 try{const r=await request('/rest/v1/ppps_enrolments?select=id,invoice_number,amount_minor,currency,status,programme_title&status=neq.cancelled&offering_id=eq.'+offering+'&limit=1',session.token);if(!r.ok)return null;const d=await r.json();return Array.isArray(d)&&d.length===1?d[0]:null;}catch{return null;}
}

export type EventRegResult={ok:boolean;error?:string;existing?:boolean;registration?:string;invoice?:string|null;amount_minor?:number;currency?:'KES'|'USD';status?:string;title?:string;ticket?:string|null};
/** Reserve a seat: free events confirm immediately; paid events issue a KES invoice for the chosen ticket. */
export async function registerForEvent(session:Session,event:string,ticket:string|null,currency:'KES'|'USD',promo:string):Promise<EventRegResult>{
 if(session.admin)return {ok:false,error:'signin'};
 try{const r=await request('/rest/v1/rpc/ppps_register_for_event',session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_event:event,p_ticket:ticket,p_currency:currency,p_promo:promo||null})});if(!r.ok)return {ok:false,error:'unavailable'};return await r.json() as EventRegResult;}catch{return {ok:false,error:'unavailable'};}
}
export async function myEventRegistration(session:Session,event:string):Promise<{id:string;invoice_number:string|null;amount_minor:number;currency:'KES'|'USD';status:string;event_title:string;ticket_name:string|null}|null>{
 try{const r=await request('/rest/v1/ppps_event_registrations?select=id,invoice_number,amount_minor,currency,status,event_title,ticket_name&status=neq.cancelled&event_id=eq.'+event+'&limit=1',session.token);if(!r.ok)return null;const d=await r.json();return Array.isArray(d)&&d.length===1?d[0]:null;}catch{return null;}
}

/** Emails of members with a paid membership invoice whose name or email contains `term` (admin only; term must be pre-sanitised). */
export async function paidInvoiceEmails(session:Session,term:string):Promise<string[]|null>{
 if(!session.admin)return null;
 try{
  const q='select=billed_to_email&status=eq.paid&subject=eq.membership&limit=500'+(term?'&or=('+encodeURIComponent('billed_to_name.ilike.*'+term+'*,billed_to_email.ilike.*'+term+'*')+')':'');
  const r=await request('/rest/v1/ppps_invoices?'+q,session.token);if(!r.ok)return null;
  const rows=await r.json() as {billed_to_email:string}[];return [...new Set(rows.map(x=>String(x.billed_to_email).toLowerCase()))];
 }catch{return null;}
}


const serviceKeyValue=()=>process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()||null;
/** True when the email already belongs to a member record or an auth account; null when this cannot be checked. */
export async function emailAlreadyRegistered(email:string):Promise<boolean|null>{
 const secret=serviceKeyValue();if(!secret)return null;
 const pattern=email.toLowerCase().replace(/[\\_%]/g,'\\$&');
 try{
  const r=await fetch(config().url+'/rest/v1/ppps_members?select=source_record_id&archived_at=is.null&email=ilike.'+encodeURIComponent(pattern)+'&limit=1',{headers:{apikey:secret,Authorization:'Bearer '+secret},cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(!r.ok)return null;const rows=await r.json();return Array.isArray(rows)&&rows.length>0;
 }catch{return null;}
}
/** Creates a verified account with a random password (the applicant sets their own later via Reset password) and signs the browser in. */
export async function createGuestAccount(email:string,plan:unknown):Promise<'signed_in'|'exists'|'unavailable'>{
 const secret=serviceKeyValue();if(!secret)return 'unavailable';
 const {randomBytes}=await import('node:crypto');
 const password=randomBytes(24).toString('base64url')+'aA1!';
 try{
  const c=await fetch(config().url+'/auth/v1/admin/users',{method:'POST',headers:{apikey:secret,Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify({email,password,email_confirm:true,user_metadata:validPlanId(plan)?{ppps_preferred_plan:plan}:{}}),cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(!c.ok){const d=await c.json().catch(()=>null);const code=d?.error_code??d?.code;return c.status===422||code==='email_exists'||code==='user_already_exists'?'exists':'unavailable';}
  const t=await request('/auth/v1/token?grant_type=password',undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password}),signal:AbortSignal.timeout(15000)});
  const data=await t.json().catch(()=>null);
  if(!t.ok||typeof data?.access_token!=='string')return 'unavailable';
  const user=await userForToken(data.access_token);if(!user||user.email?.toLowerCase()!==email.toLowerCase()||user.app_metadata?.ppps_role==='super_admin')return 'unavailable';
  const seconds=Math.min(3600,Number(data.expires_in)||900);
  const jar=await cookies();jar.set(SESSION,data.access_token,{...sessionCookie,maxAge:seconds});jar.delete(REFRESH_COOKIE);
  return 'signed_in';
 }catch{return 'unavailable';}
}
/** For password recovery: a member imported from the old system has no login yet, so create a verified one (random password) so the reset link can be sent. */
export async function ensureAccountForMember(email:string):Promise<void>{
 const secret=serviceKeyValue();if(!secret)return;
 if(!await emailAlreadyRegistered(email))return;
 const {randomBytes}=await import('node:crypto');
 try{await fetch(config().url+'/auth/v1/admin/users',{method:'POST',headers:{apikey:secret,Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify({email,password:randomBytes(24).toString('base64url')+'aA1!',email_confirm:true}),cache:'no-store',signal:AbortSignal.timeout(15000)});}catch{}
}

export type ConferenceOwnedResult={ok:boolean;error?:string;id?:string;reference?:string;invoice?:string|null;amount_minor?:number};
/** Saves a paper/innovation for the signed-in applicant and issues the KES submission-fee invoice (pending payment). */
export async function submitConferenceOwned(session:Session,args:Record<string,unknown>):Promise<ConferenceOwnedResult>{
 if(session.admin)return {ok:false,error:'signin'};
 try{const r=await request('/rest/v1/rpc/ppps_submit_conference_owned',session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(20000)});if(!r.ok)return {ok:false,error:'unavailable'};return await r.json() as ConferenceOwnedResult;}catch{return {ok:false,error:'unavailable'};}
}
export async function myConferenceSubmissions(session:Session):Promise<{id:string;reference:string|null;title:string;kind:string;status:string;fee_status:string;invoice_number:string|null;cohort_id?:string|null;award_details?:Record<string,unknown>;created_at:string}[]|null>{
 try{const r=await request('/rest/v1/ppps_conference_submissions?select=id,reference,title,kind,status,fee_status,invoice_number,cohort_id,award_details,created_at&owner_user_id=eq.'+encodeURIComponent(session.user.id)+'&order=created_at.desc&limit=40',session.token);if(!r.ok)return null;const d=await r.json();return Array.isArray(d)?d:null;}catch{return null;}
}

const workflowRpcs=['ppps_admin_start_review','ppps_admin_add_internal_note','ppps_admin_admit_member','ppps_admin_pend_member','ppps_admin_reject_member','ppps_member_resubmit','ppps_member_submit_payment'] as const;
/** Membership workflow calls (admin decisions and applicant actions); the database checks who may do what. */
export async function workflowRpc(session:Session,fn:typeof workflowRpcs[number],args:Record<string,unknown>):Promise<{ok:boolean;error?:string;[k:string]:unknown}>{
 if(!workflowRpcs.includes(fn))return {ok:false,error:'invalid'};
 try{const r=await request('/rest/v1/rpc/'+fn,session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(20000)});if(!r.ok)return {ok:false,error:'unavailable'};const d=await r.json();return d&&typeof d==='object'?d:{ok:false,error:'unavailable'};}catch{return {ok:false,error:'unavailable'};}
}
const innovationRpcs=['ppps_innovation_fee_decision','ppps_innovation_set_status','ppps_innovation_submit_evaluation','ppps_submit_innovation_application','ppps_save_innovation_draft','ppps_get_innovation_draft','ppps_finalize_innovation_draft','ppps_admin_innovation_rankings','ppps_admin_link_innovation_judge','ppps_admin_set_innovation_role','ppps_admin_issue_innovation_certificate'] as const;
export async function callInnovationRpc(session:Session,fn:typeof innovationRpcs[number],args:Record<string,unknown>):Promise<unknown>{
 if(!innovationRpcs.includes(fn))return null;
 try{const r=await request('/rest/v1/rpc/'+fn,session.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(20000)});if(!r.ok)return null;return await r.json();}catch{return null;}
}
export type StatusHistoryRow={id:string;status:string;comment:string;actor_label:string;created_at:string};
export async function memberHistory(session:Session,member:string):Promise<StatusHistoryRow[]|null>{
 try{const r=await request('/rest/v1/ppps_member_status_history?select=id,status,comment,actor_label,created_at&member_id=eq.'+encodeURIComponent(member)+'&order=created_at.desc&limit=200',session.token);if(!r.ok)return null;const d=await r.json();return Array.isArray(d)?d:null;}catch{return null;}
}
export type PaymentSubmission={id:string;member_id:string;invoice_number:string;method:string;reference:string;proof_path:string|null;status:string;created_at:string};
export async function paymentSubmissions(session:Session,filter:string):Promise<PaymentSubmission[]|null>{
 try{const r=await request('/rest/v1/ppps_payment_submissions?select=*&order=created_at.desc&limit=300'+filter,session.token);if(!r.ok)return null;const d=await r.json();return Array.isArray(d)?d:null;}catch{return null;}
}
export async function internalNotes(session:Session,member:string):Promise<{id:string;note:string;actor_label:string;created_at:string}[]|null>{
 if(!session.admin)return null;
 try{const r=await request('/rest/v1/ppps_member_internal_notes?select=id,note,actor_label,created_at&member_id=eq.'+encodeURIComponent(member)+'&order=created_at.desc&limit=100',session.token);if(!r.ok)return null;const d=await r.json();return Array.isArray(d)?d:null;}catch{return null;}
}
