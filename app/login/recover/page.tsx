import {RecoveryForm} from './form';
import {AuthShell} from '../../auth/auth-shell';
export const dynamic='force-dynamic';
export const metadata={title:'Reset your password',robots:{index:false,follow:false},referrer:'no-referrer'};
export default async function RecoveryPage({searchParams}:{searchParams:Promise<{email?:string;existing?:string}>}){const q=await searchParams;const email=typeof q.email==='string'&&q.email.length<=254&&/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(q.email)?q.email:'';return <AuthShell><RecoveryForm initialEmail={email} existing={q.existing==='1'}/></AuthShell>;}
