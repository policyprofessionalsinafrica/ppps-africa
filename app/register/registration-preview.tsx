'use client';
import {useActionState,useEffect,useRef,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {PasswordField} from '../auth/password-field';
import {submitApplicationAction,type RegistrationState} from './actions';
import {sectors,experience,expertiseOptions,counties} from './options';
import {safeRegistrationNext} from '../server/plan-confirmation';
const empty:RegistrationState={ok:false,message:''};
function Field({name,label,type='text',required=false,maxLength=500}:{name:string;label:string;type?:string;required?:boolean;maxLength?:number}){return <label>{label}<input name={name} type={type} required={required} maxLength={maxLength}/></label>}
export function RegistrationPreview({signedIn,email,plan}:{signedIn:boolean;email?:string;plan?:{id:string;title:string;fee:number}}){
 const planSummary=plan?<div className="auth-selected-plan"><div><small>YOUR SELECTED MEMBERSHIP</small><strong>{plan.title}</strong><span>KSh {new Intl.NumberFormat('en-KE').format(plan.fee/100)} / year</span></div><Link href="/plans">Change plan</Link></div>:null;
 const loginHref=plan?'/login?next=plan%3A'+plan.id:'/login';
 const [signup,setSignup]=useState<RegistrationState>(empty);
 const [verify,setVerify]=useState<RegistrationState>(empty);
 const [resend,setResend]=useState<RegistrationState>(empty);
 const [pending,setPending]=useState<null|'signup'|'verify'|'resend'>(null);
 const inFlight=useRef(false);
 const creating=pending==='signup',checking=pending==='verify',resending=pending==='resend';
 async function send(action:'signup'|'verify'|'resend',event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(inFlight.current)return;
  const form=event.currentTarget,fd=new FormData(form);
  const set=action==='signup'?setSignup:action==='verify'?setVerify:setResend;
  const enteredEmail=String(fd.get('email')??'').trim();
  inFlight.current=true;setPending(action);set({ok:false,message:'',email:enteredEmail});
  const abort=new AbortController(),timer=window.setTimeout(()=>abort.abort(),25000);
  try{
   const body={action,email:enteredEmail,plan:plan?.id,password:fd.get('password'),confirm:fd.get('confirm'),adult:fd.get('adult'),code:fd.get('code')};
   const response=await fetch('/api/auth/registration',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',body:JSON.stringify(body),signal:abort.signal});
   if(!response.headers.get('content-type')?.includes('application/json'))throw Error('The registration service returned an unexpected response. Refresh the page or contact support.');
   const data=await response.json();
   if(typeof data.message!=='string')throw Error('The registration service did not confirm the request.');
   set({ok:response.ok&&data.ok===true,message:data.message,email:typeof data.email==='string'?data.email:enteredEmail});
   if(response.ok&&data.ok===true&&safeRegistrationNext(data.next)){window.location.assign(data.next);return;}
  }catch(err){set({ok:false,email:enteredEmail,message:err instanceof Error&&err.name==='AbortError'?'The registration service timed out. Your signup could not be confirmed. Try signing in before retrying.':err instanceof Error?err.message:'Could not reach registration service. Check your connection and retry.'});}
  finally{window.clearTimeout(timer);inFlight.current=false;setPending(null);}
 }
 const [application,submit,submitting]=useActionState(submitApplicationAction,empty);
 const [verifyOnly,setVerifyOnly]=useState(false);
 const [showCode,setShowCode]=useState(false);
 const [step,setStep]=useState(0);
 const [country,setCountry]=useState('Kenya');
 const [profile,setProfile]=useState('');
 const [selected,setSelected]=useState<string[]>([]);
 const [stepError,setStepError]=useState('');
 const [password,setPassword]=useState('');
 const [confirmation,setConfirmation]=useState('');
 const criteria=[password.length>=12,/[A-Z]/.test(password),/[0-9]/.test(password),/[^a-zA-Z0-9]/.test(password)];
 useEffect(()=>{const pane=document.querySelector('.auth-register-scroll');if(pane)pane.scrollTop=0;},[step,signup.ok,verifyOnly]);
 const stages=['Personal Information','Location & profile','Professional details','Declarations'];
 const descriptions=['Let’s start with your basic details and how we can reach you.','Tell us where you are based and give us a brief overview of who you are.','Help us understand your professional background so we can connect you with the right people and opportunities.','Review your application and confirm your declarations.'];
 const cutoff=new Date();cutoff.setFullYear(cutoff.getFullYear()-18);
 function next(button:HTMLButtonElement){const form=button.form;if(!form)return;setStepError('');const fields=form.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('[data-stage="'+step+'"] input,[data-stage="'+step+'"] textarea,[data-stage="'+step+'"] select');for(const field of fields){if(!field.reportValidity())return;}if(step===2&&!selected.length){setStepError('Select at least one area of expertise.');return;}setStep(s=>Math.min(s+1,3));}
 if(!signedIn)return <div className="auth-register-panel"><p className="auth-kicker">MEMBERSHIP REGISTRATION · ACCOUNT</p><div className="auth-card-mark"><i className="bi bi-person-plus" aria-hidden="true"/></div><h2>{signup.ok||verifyOnly?'Check your email':'Create your account'}</h2>{planSummary}<p className="auth-subtitle">{signup.ok||verifyOnly?'Click the confirmation link in your email to verify your account. You do not need to create another account.':'Start your membership journey with PPPS Africa.'}</p>{!signup.ok&&!verifyOnly&&<form method="post" action="/api/auth/registration" onSubmit={e=>void send('signup',e)} className="auth-fields" aria-busy={creating}><label>Email address<input name="email" type="email" autoComplete="email" maxLength={254} defaultValue={signup.email??''} required/></label><PasswordField label="Password (12 characters minimum)" newPassword value={password} onChange={setPassword}/>{password&&<div className="auth-password-checks"><div className="auth-strength" aria-label="Password strength">{criteria.map((met,i)=><span key={i} className={met?'met':''}/>)}</div><strong>{criteria[0]&&criteria.filter(Boolean).length>=3?'Strong':criteria[0]?'Fair':'Too short'}</strong><div>{['12+ characters','Uppercase letter','Number','Special character'].map((label,i)=><span key={label} className={criteria[i]?'met':''}>{criteria[i]?'✓':'○'} {label}</span>)}</div></div>}<PasswordField name="confirm" label="Confirm password" newPassword value={confirmation} onChange={setConfirmation}/>{confirmation&&<p className={password===confirmation?'auth-match':'auth-field-error'}>{password===confirmation?'✓ Passwords match':'Passwords do not match'}</p>}<label className="auth-declaration"><input name="adult" type="checkbox" value="yes" required/> I meet the membership age requirement of 18 or older.</label><button type="submit" className="auth-primary" disabled={pending!==null}>{creating?<><span className="auth-signin-spinner" aria-hidden="true"/> Creating account…</>:'Create account'}</button>{creating&&<p role="status">Submitting your registration securely…</p>}</form>}{signup.message&&<div className="auth-notice" role="status">{signup.message}<div className="auth-recovery-links"><Link href={loginHref}>Log in</Link><Link href="/login/recover">Forgot password?</Link></div></div>}{!signup.ok&&!verifyOnly&&<button type="button" className="auth-secondary" disabled={creating} onClick={()=>setVerifyOnly(true)}>Resend confirmation email</button>}
 {(signup.ok||verifyOnly)&&<><h3>Verify your email</h3><p>Open the email from PPPS Africa and click Confirm my email. After confirmation you can continue your membership application. Check your spam folder if the email does not arrive.</p><button type="button" className="auth-secondary" onClick={()=>setShowCode(v=>!v)}>{showCode?'Hide code entry':'Use an older verification code instead'}</button>{showCode&&<form method="post" action="/api/auth/registration" onSubmit={e=>void send('verify',e)} className="auth-fields" aria-busy={checking}><label>Email address<input name="email" type="email" maxLength={254} defaultValue={signup.email??''} required/></label><label>Email verification code<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" maxLength={10} required/></label><button type="submit" className="auth-primary" disabled={pending!==null}>{checking?'Verifying…':'Verify and continue'}</button>{verify.message&&<p role="status">{verify.message}</p>}</form>}<form method="post" action="/api/auth/registration" onSubmit={e=>void send('resend',e)} className="auth-fields" aria-busy={resending}><label>Email for confirmation link<input name="email" type="email" maxLength={254} defaultValue={signup.email??''} required/></label><button type="submit" className="auth-secondary" disabled={pending!==null}>{resending?'Requesting…':'Resend confirmation link'}</button>{resend.message&&<p role="status">{resend.message}</p>}</form></>}
 <p className="auth-bottom">Already have an account? <Link href={loginHref}>Sign in</Link> · <Link href="/login/recover">Forgot password?</Link></p><p>Read our <Link href="/privacy">Privacy Policy</Link> and <Link href="/terms">Terms &amp; Conditions</Link>.</p></div>;
 return <div className="auth-register-panel"><p className="auth-kicker">MEMBERSHIP APPLICATION · STEP {step+1} OF 4</p><div className="auth-progress auth-stage-progress">{stages.map((v,i)=><button key={v} type="button" aria-label={v} title={v} aria-current={i===step?'step':undefined} className={i<=step?'is-current':''} disabled={i>step} onClick={()=>{setStep(i);setStepError('')}}/>)}</div><h2>{stages[step]}</h2>{planSummary}<p>{descriptions[step]}</p><form className="auth-fields auth-application" action={submit} onSubmit={e=>{if(step!==3){e.preventDefault();return;}if(!selected.length){e.preventDefault();setStep(2);setStepError('Select at least one area of expertise.');}}}>
 <input type="hidden" name="preferred_plan" value={plan?.id??''}/><div data-stage="0" hidden={step!==0}>
  <h3>Full Name &amp; Credentials</h3>
  <div className="auth-two"><label>First Name *<input name="first_name" autoComplete="given-name" required maxLength={100}/></label><label>Last Name *<input name="last_name" autoComplete="family-name" required maxLength={100}/></label></div>
  <label>Email address *<input type="email" value={email??''} readOnly aria-describedby="verified-email-note"/></label><small id="verified-email-note">Your verified account email. Your password is already set.</small>
  <h3>Identity &amp; Contact</h3>
  <div className="auth-two"><label>ID type (optional)<select name="id_type" defaultValue=""><option value="">Select ID type</option><option>National ID</option><option>Passport</option><option>Other</option></select></label><label>Gender *<select name="gender" defaultValue="" required><option value="">Select gender</option><option>Male</option><option>Female</option><option>Other / Prefer not to say</option></select></label><label>Date of birth *<input name="date_of_birth" type="date" max={cutoff.toISOString().slice(0,10)} required/><small>Must be at least 18 years old.</small></label><label>Mobile number *<input name="phone" type="tel" autoComplete="tel" placeholder="+254..." maxLength={40} minLength={5} required/></label></div>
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
 <div className="auth-step-controls"><button type="button" className="auth-secondary" disabled={!step||submitting} onClick={()=>{setStep(s=>s-1);setStepError('')}}>Back</button>{step<3?<button type="button" className="auth-primary" onClick={e=>next(e.currentTarget)}>{['Continue to location','Continue to Professional','Declarations'][step]}</button>:<button type="submit" className="auth-primary" disabled={submitting}>{submitting?'Submitting…':'Submit application'}</button>}</div>{application.message&&<p role="alert">{application.message}</p>}</form><p><Link href="/account">My account</Link> · <Link href="/account/request?type=account_access">Existing membership or help</Link></p></div>;
}
