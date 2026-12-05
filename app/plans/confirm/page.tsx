import Link from 'next/link';
import {redirect} from 'next/navigation';
import {currentSession,getRestoredRows,getInvoices,getInvoiceDeliveryStatuses} from '../../server/session';
import {planById} from '../../server/plan-catalogue';
import type {MemberRecord} from '../../server/restored-types';
import {asset} from '../../home-assets';
import {PlanConfirmation} from './plan-confirmation';
export const dynamic='force-dynamic';
export const metadata={title:'Complete your membership',robots:{index:false,follow:false}};
export default async function ConfirmPlan({searchParams}:{searchParams:Promise<{plan?:string}>}){
 const {plan:id}=await searchParams;const plan=typeof id==='string'?planById(id):undefined;if(!plan)redirect('/plans');
 const session=await currentSession();
 const members=session&&!session.admin?await getRestoredRows<MemberRecord>(session,'ppps_members','select=source_record_id,full_name,email,membership_tier,annual_fee_minor,legacy_status,membership_number,joined_on,archived_at&owner_user_id=eq.'+encodeURIComponent(session.user.id)+'&limit=2'):null;
 const member=members?.length===1?members[0]:null;
 const [invoices,deliveries]=session&&!session.admin&&member?await Promise.all([getInvoices(session),getInvoiceDeliveryStatuses(session)]):[null,null];
 const selectable=Boolean(member&&!member.archived_at&&!member.membership_number&&(['registered','pending_review','plan_selected'].includes(member.legacy_status)||member.legacy_status==='pending_payment'&&member.membership_tier===plan.tier));
 const existing=invoices?.find(i=>i.owner_user_id===session?.user.id&&i.source==='new_platform_issued'&&i.subject==='membership'&&i.membership_category===plan.tier&&i.amount_minor===plan.fee&&['issued','paid'].includes(i.status));
 const existingInvoice=existing?{invoice:existing.invoice_number,emailSent:deliveries?.some(d=>d.invoice_number===existing.invoice_number&&d.status==='accepted')??false,paid:existing.status==='paid'}:null;
 const block=session?.admin?'Use your member account to continue.':session&&members===null?'Membership service is temporarily unavailable.':member?.archived_at?'Your membership is archived. Contact the Secretariat.':session&&members&&members.length>1?'Your account requires review. Contact the Secretariat.':member&&!selectable&&!existingInvoice?'This plan is not available for your current membership. Contact the Secretariat to change your tier.':null;
 return <section className="mp-confirm-page"><div className="mp-confirm-shell"><Link href="/" aria-label="PPPS Africa home"><img className="mp-confirm-logo" src={asset('pppsklogo')} alt="Public Policy Professionals Society of Kenya" width="76" height="76"/></Link><PlanConfirmation plan={{id:plan.id,title:plan.title,description:plan.id==='professional'?'Full membership — the most popular tier':plan.description,fee:plan.fee}} signedIn={Boolean(session)} hasMember={Boolean(member)} selectable={selectable} initialInvoice={existingInvoice} block={block}/></div></section>;
}
