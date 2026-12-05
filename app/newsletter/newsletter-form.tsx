'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
export function NewsletterForm(){
 const [token,setToken]=useState(''),[email,setEmail]=useState(''),[consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[success,setSuccess]=useState(false);
 const trap=useRef<HTMLInputElement>(null);
 useEffect(()=>{const t=new URLSearchParams(window.location.hash.slice(1)).get('confirm');if(t){setToken(t);window.history.replaceState(null,'',window.location.pathname);}},[]);
 async function submit(e:React.FormEvent){e.preventDefault();if(busy)return;setBusy(true);setMessage('');
  try{const r=await fetch('/api/newsletter',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(token?{action:'confirm',token}:{action:'request',email,consent,website:trap.current?.value??''}),signal:AbortSignal.timeout(30000)});
   const d=await r.json();setSuccess(r.ok&&d.ok===true);setMessage(typeof d.message==='string'?d.message:'Unable to process your subscription.');
  }catch{setMessage('Newsletter service is temporarily unavailable. Please try again.');}finally{setBusy(false);}
 }
 return <form onSubmit={submit} className="auth-fields" style={{display:'grid',gap:14}}>
 {token?<p>Click below to confirm your newsletter subscription.</p>:<><label>Email address<input type="email" required autoComplete="email" maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} placeholder="Enter your email address"/></label><label style={{display:'flex',alignItems:'flex-start',gap:8}}><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)}/> I agree to receive PPPSK newsletter emails. I can unsubscribe at any time.</label><div hidden aria-hidden="true"><input ref={trap} tabIndex={-1} autoComplete="off" name="website"/></div></>}
 <button className="mp-confirm-button" type="submit" disabled={busy||success||(!token&&!consent)}>{busy?'Please wait…':token?'Confirm subscription':'Subscribe to Newsletter'}</button>
 {message&&<p role={success?'status':'alert'} className={success?'mp-success':'mp-error'}>{message}</p>}
 <small>Read our <Link href="/privacy">Privacy Policy</Link>. Your subscription is separate from membership.</small>
 </form>
}
