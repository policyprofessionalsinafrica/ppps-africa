import Link from 'next/link';
import {currentSession} from '../../server/session';
import {PlanAction} from '../plan-action';
import {referencePattern} from '../../server/paystack-validation';
export const dynamic='force-dynamic';
export const metadata={title:'Payment confirmation',robots:{index:false,follow:false}};
export default async function PaymentReturn({searchParams}:{searchParams:Promise<{reference?:string;trxref?:string}>}){
 const {reference,trxref}=await searchParams;const ref=reference??trxref??'';const session=await currentSession();
 return <section className="mp-page"><div className="mp-shell"><div className="mp-panel mp-return"><p className="mp-eyebrow">PAYMENT CONFIRMATION</p><h1>Thank you for returning</h1><p>A completed checkout must be verified before a payment is recorded. Do not make a second payment while verification is pending.</p>{!referencePattern.test(ref)?<p>Payment reference is unavailable. View your payment history or contact the Secretariat.</p>:session&&!session.admin?<PlanAction action="verify" reference={ref} label="Verify payment"/>:<p><Link href="/login">Sign in to check your payment</Link>. The payment webhook can also record the result independently.</p>}<Link className="mp-btn mp-outline" href="/account">Back to my account</Link></div></div></section>;
}
