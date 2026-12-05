'use client';
import {useActionState,useEffect,useRef,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {PasswordField} from '../auth/password-field';
import {submitApplicationAction,type RegistrationState} from './actions';
import {sectors,experience,expertiseOptions,counties} from './options';

const empty:RegistrationState={ok:false,message:''};
const registrationStages=['Personal Information','Location & profile','Professional details','Documents & Declaration'];
const stageNotes=['Name, contact & identity details','Region, county & brief bio','Organisation, sector & expertise','Supporting documents & final sign-off'];
export function RegistrationPreview({signedIn,email,plan,logo}:{signedIn:boolean;email?:string;plan?:{id:string;title:string;fee:number};logo:string}){
 const planSummary=<div className="auth-selected-plan" aria-label="Selected membership"><div><small>YOUR SELECTED MEMBERSHIP</small><strong>{plan?.title??'No plan selected'}</strong><span>{plan?'KSh '+new Intl.NumberFormat('en-KE').format(plan.fee/100)+' / year':'Choose your membership category before invoice generation.'}</span></div><Link href="/plans">{plan?'Change plan':'Choose plan'}</Link></div>;
 const loginHref=plan?'/login?next=plan%3A'+plan.id:'/login';
 const [signup,setSignup]=useState<RegistrationState>(empty);
 const [resend,setResend]=useState<RegistrationState>(empty);
 const [pending,setPending]=useState<null|'signup'|'resend'>(null);
 const inFlight=useRef(false);
 const formRef=useRef<HTMLFormElement>(null);
 const autoSubmit=useRef(false);
 const creating=pending==='signup',resending=pending==='resend';
 async function send(action:'signup'|'resend',event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(inFlight.current)return;
  const form=event.currentTarget,fd=new FormData(form);
  const set=action==='signup'?setSignup:setResend;
  const enteredEmail=String(fd.get('email')??guestEmail).trim();
  inFlight.current=true;setPending(action);set({ok:false,message:'',email:enteredEmail});
  const abort=new AbortController(),timer=window.setTimeout(()=>abort.abort(),25000);
  try{
   const body={action,email:enteredEmail,plan:plan?.id,password:fd.get('password'),confirm:fd.get('confirm'),adult:fd.get('adult'),code:fd.get('code')};
   const response=await fetch('/api/auth/registration',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',body:JSON.stringify(body),signal:abort.signal});
   if(!response.headers.get('content-type')?.includes('application/json'))throw Error('The registration service returned an unexpected response. Refresh the page or contact support.');
   const data=await response.json();
   if(typeof data.message!=='string')throw Error('The registration service did not confirm the request.');
   set({ok:response.ok&&data.ok===true,message:data.message,email:typeof data.email==='string'?data.email:enteredEmail});
   if(action==='signup'&&response.ok&&data.ok===true){setPassword('');setConfirmation('');if(typeof data.next==='string'){autoSubmit.current=true;setGuestVerified(true);setGuestEmail(enteredEmail);}}
  }catch(err){set({ok:false,email:enteredEmail,message:err instanceof Error&&err.name==='AbortError'?'The registration service timed out. Your signup could not be confirmed. Try signing in before retrying.':err instanceof Error?err.message:'Could not reach registration service. Check your connection and retry.'});}
  finally{window.clearTimeout(timer);inFlight.current=false;setPending(null);}
 }
 const [application,submit,submitting]=useActionState(submitApplicationAction,empty);
 const [guestVerified,setGuestVerified]=useState(false);
 const [guestEmail,setGuestEmail]=useState('');
 const [statusChecking,setStatusChecking]=useState(false);
 const verified=signedIn||guestVerified;
 const [step,setStep]=useState(0);
 const [country,setCountry]=useState('Kenya');
 const [profile,setProfile]=useState('');
 const [selected,setSelected]=useState<string[]>([]);
 const [stepError,setStepError]=useState('');
 const [password,setPassword]=useState('');
 const [confirmation,setConfirmation]=useState('');
 const criteria=[password.length>=12,/[A-Z]/.test(password),/[0-9]/.test(password),/[^a-zA-Z0-9]/.test(password)];
 useEffect(()=>{const pane=document.querySelector('.auth-register-scroll');if(pane)pane.scrollTop=0;},[step]);
 const stages=registrationStages;
 const descriptions=['Let’s start with your basic details and how we can reach you.','Tell us where you are based and give us a brief overview of who you are.','Help us understand your professional background so we can connect you with the right people and opportunities.','Review your application and confirm your declarations.'];
 useEffect(()=>{if(guestVerified&&autoSubmit.current){autoSubmit.current=false;formRef.current?.requestSubmit();}},[guestVerified]);
 const cutoff=new Date();cutoff.setFullYear(cutoff.getFullYear()-18);
 function next(button:HTMLButtonElement){const form=button.form;if(!form)return;setStepError('');const fields=form.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('[data-stage="'+step+'"] input,[data-stage="'+step+'"] textarea,[data-stage="'+step+'"] select');for(const field of fields){if(!field.reportValidity())return;}if(step===0&&!verified&&!signup.ok&&password!==confirmation){setStepError('Passwords do not match.');return;}if(step===2&&!selected.length){setStepError('Select at least one area of expertise.');return;}setStep(s=>Math.min(s+1,3));}

 async function checkSession(){
  if(statusChecking)return;setStatusChecking(true);setStepError('');
  try{const r=await fetch('/api/auth/registration',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',body:JSON.stringify({action:'check_session',email:guestEmail})});const d=await r.json();if(r.ok&&d.ok){autoSubmit.current=true;setGuestVerified(true);setPassword('');setConfirmation('');}else setStepError('Confirm your email or sign in in another tab, then try again here.');}catch{setStepError('Could not check your account. Try again.');}finally{setStatusChecking(false);}
 }
 return <div className="auth-register-layout auth-reference-layout"><aside className="auth-intro auth-brand auth-reference-brand"><Link className="auth-home" href="/">← Back to Home</Link><div className="auth-brand-content"><h1>Shape <em>Kenya's</em> policy future.</h1><p>Join Kenya's network of public policy professionals driving evidence-based solutions for sustainable development.</p><ol className="auth-reference-steps" aria-label="Registration progress">{stages.map((title,i)=><li key={title} aria-current={i===step?'step':undefined} className={i===step?'active':i<step?'done':''}><span>{i<step?'✓':i+1}</span><div><strong>STEP {String(i+1).padStart(2,'0')}</strong><p>{title}<small>{stageNotes[i]}</small></p></div></li>)}</ol></div><div className="auth-reference-footer"><p>Already a member? <Link href={loginHref}>Proceed to Login</Link></p><p>Questions? <Link href="/contact">Contact us</Link></p></div></aside><div className="auth-register-scroll" role="region" aria-label="Membership registration form" tabIndex={0}><div className="auth-reference-mobile"><Link href="/">← Home</Link><span>Membership registration</span><img src={logo} alt="PPPSK logo" width="40" height="40"/></div><div className="auth-register-panel auth-reference-panel"><img className="auth-registration-seal" src={logo} alt="" aria-hidden="true" width="76" height="76"/><p className="auth-kicker">MEMBERSHIP APPLICATION · STEP {step+1} OF 4</p><div className="auth-progress auth-stage-progress">{stages.map((v,i)=><button key={v} type="button" aria-label={v} title={v} aria-current={i===step?'step':undefined} className={i<=step?'is-current':''} disabled={i>step} onClick={()=>{setStep(i);setStepError('')}}/>)}</div>{planSummary}<h2>{stages[step]}</h2><p>{descriptions[step]}</p><form ref={formRef} className="auth-fields auth-application" action={submit} onSubmit={e=>{if(step!==3){e.preventDefault();return;}if(!selected.length){e.preventDefault();setStep(2);setStepError('Select at least one area of expertise.');return;}if(!verified){e.preventDefault();if(!signup.ok)void send('signup',e);}}}>
 <input type="hidden" name="preferred_plan" value={plan?.id??''}/><div data-stage="0" hidden={step!==0}>
  <h3>Full Name &amp; Credentials</h3>
  <div className="auth-two"><label>First Name *<input name="first_name" autoComplete="given-name" required maxLength={100}/></label><label>Last Name *<input name="last_name" autoComplete="family-name" required maxLength={100}/></label></div>
  {verified?<><label>Email address *<input name="expected_email" type="email" value={email??guestEmail} readOnly aria-describedby="verified-email-note"/></label><small id="verified-email-note">Your verified account email.</small></>:<fieldset className="auth-fields" style={{border:0,padding:0,margin:0,minWidth:0}} disabled={signup.ok||creating}><label>Email address<input name="email" type="email" autoComplete="email" maxLength={254} value={guestEmail} onChange={e=>setGuestEmail(e.target.value)} required/></label><h3>Set your password</h3><div className="auth-two auth-password-pair"><div><PasswordField label="Password (12 characters minimum)" newPassword value={password} onChange={setPassword}/>{password&&<div className="auth-password-checks"><div className="auth-strength" aria-label="Password strength">{criteria.map((met,i)=><span key={i} className={met?'met':''}/>)}</div><strong>{criteria[0]&&criteria.filter(Boolean).length>=3?'Strong':criteria[0]?'Fair':'Too short'}</strong><div>{['12+ characters','Uppercase letter','Number','Special character'].map((label,i)=><span key={label} className={criteria[i]?'met':''}>{criteria[i]?'✓':'○'} {label}</span>)}</div></div>}</div><div><PasswordField name="confirm" label="Confirm password" newPassword value={confirmation} onChange={setConfirmation}/>{confirmation&&<p className={password===confirmation?'auth-match':'auth-field-error'}>{password===confirmation?'✓ Passwords match':'Passwords do not match'}</p>}</div></div><label className="auth-declaration"><input name="adult" type="checkbox" value="yes" required/> I meet the membership age requirement of 18 or older.</label></fieldset>}
  <h3>Identity &amp; Contact</h3>
  <div className="auth-two"><label>National ID / Passport type (optional)<select name="id_type" defaultValue=""><option value="">Select document type</option><option>National ID</option><option>Passport</option><option>Other</option></select></label><label>Gender *<select name="gender" defaultValue="" required><option value="">Select gender</option><option>Male</option><option>Female</option><option>Other / Prefer not to say</option></select></label><label>Date of birth *<input name="date_of_birth" type="date" max={cutoff.toISOString().slice(0,10)} required/><small>Must be at least 18 years old.</small></label><label>Mobile number *<input name="phone" type="tel" autoComplete="tel" placeholder="+254 7XX XXX XXX" maxLength={40} minLength={5} required/></label></div>
 </div>
 <div data-stage="1" hidden={step!==1}>
  <h3>Where are you based?</h3><div className="auth-two"><label>Country / Region *<select name="country_choice" value={country} onChange={e=>setCountry(e.target.value)} required><option>Kenya</option><option value="Other">Other country / region</option></select></label>{country==='Kenya'?<label>County of residence<select name="county_region" defaultValue=""><option value="">Select county</option>{counties.map(v=><option key={v}>{v}</option>)}</select></label>:<><label>Country / Region name *<input name="other_country" required maxLength={100}/></label><label>Region of residence<input name="county_region" maxLength={100}/></label></>}</div>
  <h3>Your Profile</h3><label>Brief individual / corporate profile *<textarea name="brief_profile" required value={profile} onChange={e=>setProfile(e.target.value)} maxLength={10000} rows={5} placeholder="Share a brief overview of your background and interests."/><small>{profile.trim()?profile.trim().split(/\s+/).length:0} words</small></label>
 </div>
 <div data-stage="2" hidden={step!==2}>
  <h3>Your Organisation</h3><label>Organisation / Institution<input name="organisation" maxLength={500} placeholder="Leave blank if self-employed"/><small>Leave blank if self-employed or currently between roles.</small></label>
  <label>Position / Title *<input name="position" maxLength={500} placeholder="e.g. Policy Analyst" required/></label>
  <div className="auth-two"><label>Sector *<select name="sector" defaultValue="" required><option value="">Select sector</option>{sectors.map(v=><option key={v}>{v}</option>)}</select></label><label>Years of experience in policy or related fields *<select name="years_experience" defaultValue="" required><option value="">Select range</option>{experience.map(v=><option key={v}>{v}</option>)}</select></label></div>
  <fieldset className="auth-expertise"><legend>Areas of Expertise *</legend><p>Select all areas that apply to your work or interest. At least one is required.</p><div className="auth-expertise-grid">{expertiseOptions.map(v=><label key={v} className="auth-expertise-option"><input type="checkbox" name="expertise" value={v} checked={selected.includes(v)} onChange={e=>{setSelected(prev=>e.target.checked?[...prev,v]:prev.filter(x=>x!==v));setStepError('');}}/>{v}</label>)}</div></fieldset>
  <h3>Your Motivation</h3><label>Why would you like to join PPPSK? *<textarea name="motivation" maxLength={10000} rows={5} required placeholder="Share what draws you to the society — your goals, what you hope to contribute, and what you'd like to gain from membership..."/></label>
 </div>
 <div data-stage="3" hidden={step!==3}><h3>Membership declaration</h3><p>After submission, upload your CV and academic certificates in My Account. PDFs are stored privately and are available only to you and authorized administrators.</p><label className="auth-declaration"><input name="declare" type="checkbox" value="yes" required/> I confirm my application is accurate, I meet the membership age requirement, and I agree to the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</label></div>
 {stepError&&<p className="auth-field-error" role="alert">{stepError}</p>}
 <div className="auth-step-controls"><button type="button" className="auth-secondary" disabled={!step||submitting} onClick={()=>{setStep(s=>s-1);setStepError('')}}>Back</button>{step<3?<button type="button" className="auth-primary" onClick={e=>next(e.currentTarget)}>{['Continue to location','Continue to Professional','Declarations'][step]}</button>:verified?<button type="submit" className="auth-primary" disabled={submitting}>{submitting?'Submitting…':'Submit application'}</button>:signup.ok?<button type="button" className="auth-primary" disabled={statusChecking} onClick={()=>void checkSession()}>{statusChecking?'Checking…':'I have confirmed my email'}</button>:<button type="submit" className="auth-primary" disabled={creating}>{creating?'Creating account…':'Create account & submit'}</button>}</div>{application.message&&<p role="alert">{application.message}</p>}{signup.message&&!verified&&<div className="auth-notice" role="status">{signup.message}</div>}{!verified&&signup.ok&&<div className="auth-notice"><h3>Verify your email</h3><p>Your form is complete. Open the account confirmation link in another tab, then return here and click I have confirmed my email. We will submit your completed application automatically.</p><p><Link href={loginHref} target="_blank" rel="noopener">Sign in in a new tab</Link> · <Link href="/login/recover" target="_blank" rel="noopener">Forgot password?</Link></p></div>}</form>{!verified&&signup.ok&&<form className="auth-fields" method="post" action="/api/auth/registration" onSubmit={e=>void send('resend',e)}><input type="hidden" name="email" value={guestEmail}/><button type="submit" className="auth-secondary" disabled={resending}>{resending?'Requesting…':'Resend confirmation link'}</button>{resend.message&&<p role="status">{resend.message}</p>}</form>}{!verified&&<p>Already registered? <Link href={loginHref}>Sign in</Link> · <Link href="/login/recover">Forgot password?</Link></p>}<p><Link href="/account">My account</Link> · <Link href="/account/request?type=account_access">Existing membership or help</Link></p></div></div></div>;
}
