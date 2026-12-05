'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {safeRegistrationNext} from '../../server/plan-confirmation';
export function ConfirmEmail({signedIn,admin}:{signedIn:boolean;admin:boolean}){
 const [token,setToken]=useState('');
 const [ready,setReady]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [confirmedNext,setConfirmedNext]=useState<string|null>(null);
 const inFlight=useRef(false);
 useEffect(()=>{
  function readLink(){
   const hash=new URLSearchParams(window.location.hash.slice(1)).get('signup')??'';
   if(hash){
    if(/^(?:pkce_)?[a-f0-9]{56,64}$/i.test(hash))setToken(hash);
    else{setToken('');setMessage('This confirmation link is invalid. Request a new confirmation email.');}
    window.history.replaceState(null,'',window.location.pathname);
   }
   setReady(true);
  }
  readLink();window.addEventListener('hashchange',readLink);return()=>window.removeEventListener('hashchange',readLink);
 },[]);
 async function confirm(){
  if(!token||inFlight.current||signedIn)return;
  inFlight.current=true;setBusy(true);setMessage('');
  const controller=new AbortController(),timer=window.setTimeout(()=>controller.abort(),25000);
  try{
   const r=await fetch('/api/auth/registration',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',signal:controller.signal,body:JSON.stringify({action:'confirm_link',token_hash:token})});
   const d=await r.json();
   if(r.ok&&d.ok===true&&safeRegistrationNext(d.next)){setToken('');setConfirmedNext(d.next);return;}
   setMessage(typeof d.message==='string'?d.message:'Could not confirm your email. Request a new confirmation email.');
  }catch{setMessage('Confirmation could not be completed. Try signing in, or request a new confirmation email.');}
  finally{window.clearTimeout(timer);inFlight.current=false;setBusy(false);}
 }
 return <div className="auth-register-panel"><p className="auth-kicker">MEMBERSHIP REGISTRATION · EMAIL VERIFICATION</p><div className="auth-card-mark"><i className="bi bi-envelope-check" aria-hidden="true"/></div><h2>{confirmedNext?'Email confirmed':'Confirm your email'}</h2>{confirmedNext?<><p role="status">Your account is verified. If you completed the membership form in another tab, return to that tab to finish submitting it.</p><Link className="auth-primary" href={confirmedNext}>Continue in this tab instead</Link></>:signedIn?<><p>You are already signed in. To avoid switching accounts unexpectedly, sign out before confirming a different email.</p><Link className="auth-primary" href={admin?'/admin':'/account'}>Open your account</Link><Link href="/account/logout">Sign out</Link></>:<><p>Confirm your email to securely activate your login and continue your membership application. No verification code is required.</p>{ready&&token?<button type="button" className="auth-primary" disabled={busy} aria-busy={busy} onClick={()=>void confirm()}>{busy?<><span className="auth-signin-spinner" aria-hidden="true"/> Confirming email…</>:'Confirm my email'}</button>:ready?<p role="status">No valid confirmation link found. Return to your email or request another link.</p>:<p role="status">Checking your confirmation link…</p>}{message&&<div className="auth-notice" role="alert">{message}</div>}<p><Link href="/register">Request a new confirmation email</Link> · <Link href="/login">Sign in</Link></p></>}</div>;
}
