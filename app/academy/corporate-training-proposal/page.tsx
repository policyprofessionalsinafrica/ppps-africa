import Link from 'next/link';
import {currentSession} from '../../server/session';
import {TrainingRequest} from './training-request';
export const dynamic='force-dynamic';
export const metadata={title:'Request a Corporate Training Proposal'};
export default async function CorporateTraining(){const session=await currentSession();return <section className="ppps-service-shell"><article className="ppps-service-card"><h1>Request a Corporate Training Proposal</h1><p>Complete the form below and our team will be in touch to discuss a customized programme for your organization.</p>{session&&!session.admin?<TrainingRequest email={session.user.email??''}/>:<><p>Sign in with a verified account to submit your organization’s request securely.</p><Link className="conf-button" href="/login?next=corporate-training">Sign in to submit</Link><p><Link href="/contact">Contact the Secretariat</Link> if you do not have an account.</p></>}</article></section>}
