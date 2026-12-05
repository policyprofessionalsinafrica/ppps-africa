import Link from 'next/link';
import {redirect} from 'next/navigation';
import {currentSession,getRestoredRows,getInvoices} from '../../server/session';
import {planById,orderFields,type CheckoutOrder} from '../../server/plan-catalogue';
import type {MemberRecord} from '../../server/restored-types';
import {checkoutEnabled,paymentMode} from '../../server/paystack';
import {asset} from '../../home-assets';
import {PlanConfirmation} from './plan-confirmation';
export const dynamic='force-dynamic';
export const metadata={title:'Complete your membership',robots:{index:false,follow:false}};
export default async function ConfirmPlan({searchParams}:{searchParams:Promise<{plan?:string}>}){
 const {plan:id}=await searchParams;const plan=typeof id==='string'?planById(id):undefined;if(!plan)redirect('/plans');
 const session=await currentSession();
 const members=session&&!session.admin?await getRestoredRows<MemberRecord>(session,'ppps_members','select=source_record_id,full_name,email,membership_tier,annual_fee_minor,legacy_status,membership_number,joined_on,archived_at&owner_user_id=eq.'+encodeURIComponent(session.user.id)+'&limit=2'):null;
 const member=members?.length===1?members[0]:null;
 const selectable=Boolean(member&&!member.archived_at&&!member.membership_number&&['registered','pending_review','plan_selected'].includes(member.legacy_status));
 const mode=paymentMode();
 const orders=session&&!session.admin&&member?await getRestoredRows<CheckoutOrder>(session,'ppps_membership_checkout','select='+orderFields+'&member_id=eq.'+encodeURIComponent(member.source_record_id)+'&order=created_at.desc&limit=30'):null;
 const invoices=session&&!session.admin&&member&&['active','expired'].includes(member.legacy_status)?await getInvoices(session):null;
 const eligible=Boolean(member&&!member.archived_at&&member.membership_tier===plan.tier&&member.annual_fee_minor===plan.fee&&(member.legacy_status==='pending_payment'||(['active','expired'].includes(member.legacy_status)&&invoices?.some(x=>x.subject==='membership'&&x.status==='issued'&&x.amount_minor===plan.fee&&x.owner_user_id===session?.user.id))));
 const settled=member?.legacy_status==='pending_payment'&&orders?.some(o=>o.mode===mode&&o.cycle_key==='initial'&&o.status==='verified');
 const block=session?.admin?'Use your member account to continue.':session&&members===null?'Membership service is temporarily unavailable.':member?.archived_at?'Your membership is archived. Contact the Secretariat.':session&&members&&members.length>1?'Your account requires review. Contact the Secretariat.':settled?'Your payment is already verified. The Secretariat is reconciling your records.':member&&!selectable&&!eligible?'This plan is not available for your current membership. Contact the Secretariat to change your approved tier.':eligible&&!checkoutEnabled()?'Online checkout is not yet enabled. Contact the Secretariat for assistance.':null;
 return <section className="mp-confirm-page"><div className="mp-confirm-shell"><Link href="/" aria-label="PPPS Africa home"><img className="mp-confirm-logo" src={asset('pppsklogo')} alt="Public Policy Professionals Society of Kenya" width="76" height="76"/></Link><PlanConfirmation plan={{id:plan.id,title:plan.title,description:plan.id==='professional'?'Full membership — the most popular tier':plan.description,fee:plan.fee}} signedIn={Boolean(session)} hasMember={Boolean(member)} selectable={selectable} eligible={eligible} testMode={mode==='test'} block={block}/></div></section>;
}
