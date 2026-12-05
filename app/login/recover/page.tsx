import {RecoveryForm} from './form';
import {AuthShell} from '../../auth/auth-shell';
export const dynamic='force-dynamic';
export const metadata={title:'Reset your password',robots:{index:false,follow:false},referrer:'no-referrer'};
export default function RecoveryPage(){return <AuthShell><RecoveryForm/></AuthShell>;}
