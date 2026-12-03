'use client';
import {useState} from 'react';
const steps=['Personal information','Location & profile','Professional details','Documents & Declaration'];
function Field({label,type='text'}:{label:string,type?:string}){return <label>{label}<input type={type} disabled placeholder={type==='file'?undefined:label}/></label>}
export function RegistrationPreview(){
 const [step,setStep]=useState(0);
 return <div className="auth-register-panel"><p className="auth-kicker">MEMBERSHIP REGISTRATION · STEP {step+1} OF 4</p><div className="auth-progress" aria-label={'Step '+(step+1)+' of 4'}>{steps.map((s,i)=><button type="button" key={s} aria-label={s} aria-current={i===step?'step':undefined} className={i<=step?'is-current':''} onClick={()=>setStep(i)}/>)}</div><h2>{steps[step]}</h2><p className="auth-notice" role="status">Registration preview. Fields and submission will be enabled after secure authentication and storage are connected. Do not enter or upload personal information yet.</p><div className="auth-fields" key={step}>
 {step===0&&<><div className="auth-two"><Field label="First name"/><Field label="Last name"/></div><Field label="Email address" type="email"/><Field label="Phone number" type="tel"/></>}
 {step===1&&<><Field label="Country or region"/><Field label="County"/><label>Brief bio<textarea disabled rows={4} placeholder="Brief bio"/></label></>}
 {step===2&&<><Field label="Organisation"/><Field label="Sector"/><Field label="Area of expertise"/></>}
 {step===3&&<><Field label="CV" type="file"/><Field label="Certificates" type="file"/><label className="auth-declaration"><input disabled type="checkbox"/> I confirm that my information is accurate.</label></>}
 </div><div className="auth-step-controls"><button type="button" className="auth-secondary" disabled={step===0} onClick={()=>setStep(s=>s-1)}>Previous</button>{step<3?<button type="button" className="auth-primary" onClick={()=>setStep(s=>s+1)}>Next</button>:<button type="button" className="auth-primary" disabled>Submit application</button>}</div></div>
}
