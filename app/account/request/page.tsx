import Link from 'next/link';
import {currentSession,getRestoredRows} from '../../server/session';
import type {IntakeRecord} from '../../server/restored-types';
import {RequestForm} from './form';
import {signInHref} from '../../server/plan-confirmation';
export const dynamic='force-dynamic';
export const metadata={title:'Membership and conference requests',robots:{index:false,follow:false}};
export default async function RequestPage({searchParams}:{searchParams:Promise<{type?:string}>}){const {type}=await searchParams;const initial=['account_access','membership_interest','conference_interest'].includes(type??'')?type!:'account_access';const session=await currentSession();
 const rows=session?await getRestoredRows<IntakeRecord>(session,'ppps_intake_requests','select=id,request_type,topic,message,status,created_at&user_id=eq.'+encodeURIComponent(session.user.id)+'&order=created_at.desc&limit=25'):null;
 return <section className="auth-screen auth-login"><div className="auth-card"><Link href="/">← Home</Link><h1>Membership & conference requests</h1><p>Submit an enquiry for the Secretariat. This is a request for review, not automatic enrolment or membership approval.</p>{session?<><RequestForm initialType={initial}/><h2>My requests</h2>{rows===null?<p>Request history unavailable.</p>:rows.length?<ul>{rows.map(r=><li key={r.id}>{r.topic} · {r.status}</li>)}</ul>:<p>No requests yet.</p>}</>:<><p>Sign in using a verified account to submit a request. Existing members without a new account should contact the Secretariat to arrange secure account recovery.</p><Link href={signInHref('/account/request?type='+initial)} className="auth-primary">Sign in</Link><p><Link href="/contact">Contact the Secretariat</Link></p></>}<p><Link href="/privacy">Privacy Policy</Link></p></div></section>;
}
