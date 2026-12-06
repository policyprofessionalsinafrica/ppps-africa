import '../admin-tailwind.css';
import {notFound} from 'next/navigation';
import {AdminPortal} from '../admin-portal';
import {adminPages} from '../admin-data';
import {requireAdmin,getInvoices,getRestoredRows} from '../../server/session';
import {invoiceScopes} from '../../server/invoice-types';
import {memberPaths,programmePaths,type RestoredData,type MemberRecord,type ProgrammeRecord,type EventRecord,type TicketType,type CourseModule,type EventRegistration,type CertificateReview,type OfferingRecord,type IntakeRecord,type AcademyEnrolment,type MemberProfile,type Category,type TrainingResource,type CohortRow,type CohortCategory,type CohortStage,type ReviewerRow,type RoundRow,type OrderRow,type BookingRow,type ConferenceConfig,type RefundRow,type NominationRow,type Agency,type PromoCode} from '../../server/restored-types';
type Props={params:Promise<{section?:string[]}>};
export const dynamic='force-dynamic';
function identify(path:string){if(adminPages.some(p=>p.path===path))return {base:path,detail:undefined};
 const m=path.match(/^\/admin\/members\/([0-9a-f-]{36})$/i);if(m)return {base:'/admin/members',detail:m[1]};
 const p=path.match(/^\/admin\/academy\/programmes\/([a-z0-9-]+)$/);if(p)return {base:'/admin/academy/programmes',detail:p[1]};
 const o=path.match(/^\/admin\/academy\/offerings\/([0-9a-f-]{36})$/i);if(o)return {base:'/admin/academy/offerings',detail:o[1]};

 const ch=path.match(/^\/admin\/innovation\/cohorts\/([0-9a-f-]{36})$/i);if(ch)return {base:'/admin/innovation/cohorts',detail:ch[1]};
 const c=path.match(/^\/admin\/conference\/submissions\/([a-z0-9-]+)$/);if(c)return {base:'/admin/conference/submissions',detail:c[1]};
 const e=path.match(/^\/admin\/events\/([0-9a-f-]{36})$/i);if(e)return {base:'/admin/events',detail:e[1]};return null;}
export async function generateMetadata({params}:Props){const {section}=await params;const path='/admin'+(section?.length?'/'+section.join('/'):'');const base=identify(path)?.base;return {title:(adminPages.find(p=>p.path===base)?.title??'Admin')+' · Admin Portal',robots:{index:false,follow:false}};}
export default async function AdminPage({params}:Props){const {section}=await params;const path='/admin'+(section?.length?'/'+section.join('/'):'');const route=identify(path);if(!route)notFound();const {base,detail}=route;const session=await requireAdmin();const restored:RestoredData={detail};let records=null;
 if(session){const tasks:Promise<void>[]=[];
 if(base==='/admin'||Object.prototype.hasOwnProperty.call(invoiceScopes,base)||base==='/admin/members'&&detail)tasks.push(getInvoices(session).then(x=>{records=x;}));
 if(base==='/admin'||memberPaths.includes(base)||base==='/admin/password-resets')tasks.push(getRestoredRows<MemberRecord>(session,'ppps_members','select=source_record_id,full_name,email,membership_tier,annual_fee_minor,legacy_status,membership_number,joined_on,owner_user_id,archived_at&order=joined_on.desc,source_record_id&limit=1000'+(detail?'&source_record_id=eq.'+encodeURIComponent(detail):base==='/admin/members'?'':'&archived_at=is.null')).then(x=>{restored.members=x;}));
 if(programmePaths.includes(base)){tasks.push(getRestoredRows<ProgrammeRecord>(session,'ppps_programmes','select=*&order=title&limit=1000'+(detail?'&slug=eq.'+encodeURIComponent(detail):'')).then(x=>{restored.programmes=x;}));if(detail)tasks.push(getRestoredRows<CourseModule>(session,'ppps_course_modules','select=*&order=position&programme_slug=eq.'+encodeURIComponent(detail)).then(x=>{restored.courseModules=x;}));}
 if(base==='/admin/events')tasks.push(getRestoredRows<EventRecord>(session,'ppps_events','select=*&order=list_order.asc.nullslast,starts_on.desc&limit=1000'+(detail?'&source_id=eq.'+encodeURIComponent(detail):'')).then(x=>{restored.events=x;}));
 if(base==='/admin/events'&&detail)tasks.push(getRestoredRows<TicketType>(session,'ppps_event_ticket_types','select=*&order=position&event_id=eq.'+encodeURIComponent(detail)).then(x=>{restored.tickets=x;}));
 if(base==='/admin/conference/categories')tasks.push(getRestoredRows<Category>(session,'ppps_conference_categories','select=*&order=position,created_at').then(x=>{restored.categories=x;}));
 if(base==='/admin/events/agencies'||base==='/admin/events/promo-codes')tasks.push(getRestoredRows<Agency>(session,'ppps_agencies','select=*&order=created_at').then(x=>{restored.agencies=x;}));
 if(base==='/admin/events/promo-codes')tasks.push(getRestoredRows<PromoCode>(session,'ppps_promo_codes','select=*&order=created_at.desc').then(x=>{restored.promos=x;}));
 if(base==='/admin/academy/training-resources')tasks.push(getRestoredRows<TrainingResource>(session,'ppps_training_resources','select=*&order=position,added_on.desc').then(x=>{restored.training=x;}));
 if(base==='/admin/refunds')tasks.push(getRestoredRows<RefundRow>(session,'ppps_refunds','select=*&order=created_at.desc').then(x=>{restored.refunds=x;}));
 if(base==='/admin/nominations')tasks.push(getRestoredRows<NominationRow>(session,'ppps_nominations','select=*&order=created_at.desc').then(x=>{restored.nominations=x;}));
 if(base==='/admin/innovation/cohorts')tasks.push(getRestoredRows<CohortRow>(session,'ppps_cohorts','select=*&order=created_at.desc').then(x=>{restored.cohorts=x;}));
 if(base==='/admin/innovation/cohorts'&&detail){tasks.push(getRestoredRows<CohortCategory>(session,'ppps_cohort_categories','select=*&order=position&cohort_id=eq.'+encodeURIComponent(detail)).then(x=>{restored.cohortCats=x;}));tasks.push(getRestoredRows<CohortStage>(session,'ppps_cohort_stages','select=*&order=created_at&cohort_id=eq.'+encodeURIComponent(detail)).then(x=>{restored.cohortStages=x;}));}
 if(base==='/admin/academy/bookings')tasks.push(getRestoredRows<BookingRow>(session,'ppps_bookings','select=*&order=created_at.desc').then(x=>{restored.bookings=x;}));
 if(base==='/admin/academy/bookings')tasks.push(getRestoredRows<OfferingRecord>(session,'ppps_offerings','select=*&order=starts_on').then(x=>{restored.offeringTitles=[...new Set((x??[]).map(o=>o.programme_title))];}));
 if(base==='/admin/conference/config'){tasks.push(getRestoredRows<{data:ConferenceConfig}>(session,'ppps_conference_config','select=data&id=eq.1').then(x=>{restored.config=x?.[0]?.data??null;}));tasks.push(getRestoredRows<EventRecord>(session,'ppps_events','select=*&order=list_order.asc.nullslast,starts_on.desc').then(x=>{restored.eventTitles=x?.map(e=>e.title)??[];}));}
 if(base==='/admin/events/institutional-orders'){tasks.push(getRestoredRows<OrderRow>(session,'ppps_institutional_orders','select=*&order=created_at.desc').then(x=>{restored.orders=x;}));tasks.push(getRestoredRows<EventRecord>(session,'ppps_events','select=*&order=list_order.asc.nullslast,starts_on.desc').then(x=>{restored.eventTitles=x?.map(e=>e.title)??[];}));}
 if(base==='/admin/conference/reviewers'||base==='/admin/innovation/judges'||base==='/admin/conference/rounds')tasks.push(getRestoredRows<ReviewerRow>(session,'ppps_reviewers','select=*&order=created_at.desc').then(x=>{restored.reviewers=x;}));
 if(base==='/admin/conference/rounds')tasks.push(getRestoredRows<RoundRow>(session,'ppps_review_rounds','select=*&order=created_at.desc').then(x=>{restored.rounds=x;}));
 if(base==='/admin/events/registrations')tasks.push(getRestoredRows<EventRegistration>(session,'ppps_event_registration_snapshot','select=source_row,attendee,event_title,ticket,status,invoice_display,agency,registered_on&order=source_row&limit=1000').then(x=>{restored.registrations=x;}));
 if(base==='/admin/certificates')tasks.push(getRestoredRows<CertificateReview>(session,'ppps_certificate_reviews','select=invoice_number,candidate_member_id,status,reason,created_at&order=created_at.desc&limit=1000').then(x=>{restored.certificateReviews=x;}));
 if(base==='/admin/academy/offerings')tasks.push(getRestoredRows<OfferingRecord>(session,'ppps_offerings','select=*&order=starts_on,source_id&limit=1000'+(detail?'&source_id=eq.'+encodeURIComponent(detail):'')).then(x=>{restored.offerings=x;}));
 if(base==='/admin/member-support'||base==='/admin/conference/submissions')tasks.push(getRestoredRows<IntakeRecord>(session,'ppps_intake_requests','select=id,request_type,topic,message,status,created_at&order=created_at.desc&limit=1000'+(base==='/admin/conference/submissions'?'&request_type=eq.conference_interest':'&request_type=in.(account_access,membership_interest)')).then(x=>{restored.intake=x;}));
 if(base==='/admin/academy/enrollments'||base==='/admin/academy/e-learning/enrollments')tasks.push(getRestoredRows<AcademyEnrolment>(session,'ppps_academy_enrolment_snapshot','select=*&order=applied_on.desc&limit=1000&programme_title='+(base.includes('e-learning')?'eq.':'neq.')+encodeURIComponent('Introduction to Public Policy Analysis (PPPA 101)')).then(x=>{restored.enrolments=x;}));
 if(base==='/admin/members'&&detail)tasks.push(getRestoredRows<MemberProfile>(session,'ppps_member_profiles','select=member_id,gender,date_of_birth,phone,id_type,id_number_hint,conference_reference,country,county_region,brief_profile,organisation,position,sector,years_experience,expertise,motivation,applied_on,active_from,expires_on,supporting_documents&member_id=eq.'+encodeURIComponent(detail)+'&limit=1').then(x=>{restored.profile=x?.[0]??null;restored.profileUnavailable=x===null;}));
 await Promise.all(tasks);}
 return <AdminPortal path={base} authenticated={Boolean(session)} records={records} restored={restored}/>;}
