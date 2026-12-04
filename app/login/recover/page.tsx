import Link from 'next/link';
import {RecoveryForm} from './form';
export const dynamic='force-dynamic';
export const metadata={title:'Account password recovery',robots:{index:false,follow:false}};
export default function RecoveryPage(){return <section className="auth-screen auth-login"><div className="auth-card"><h1>Recover your account</h1>{process.env.PPPS_RECOVERY_ENABLED==='1'?<RecoveryForm/>:<><p>Secure recovery email delivery has not yet been enabled. Contact the Secretariat if you need account access.</p><Link href="/contact">Contact support</Link><p><Link href="/login">Back to login</Link></p></>}</div></section>;}
