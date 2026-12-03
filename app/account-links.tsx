import Link from 'next/link';
import {CoreIcon} from './coreui-icon';
export function AccountLinks(){return <div className="ppps-account-actions"><Link href="/login" className="ppps-login-link"><CoreIcon name="user" size={14}/> Login</Link><Link href="/register" className="ppps-register-link">Become a Member</Link></div>}
