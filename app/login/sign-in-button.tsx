'use client';
import {useFormStatus} from 'react-dom';
export function SignInButton(){
 const {pending}=useFormStatus();
 return <><button className="auth-primary auth-signin-button" type="submit" disabled={pending} aria-busy={pending}>{pending?<><span className="auth-signin-spinner" aria-hidden="true"/> Signing in…</>:<>Sign in <i className="bi bi-arrow-right" aria-hidden="true"/></>}</button><span className="auth-signin-status" role="status" aria-live="polite">{pending?'Verifying your account securely…':''}</span></>;
}
