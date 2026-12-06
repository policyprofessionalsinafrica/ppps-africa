'use client';
import {useActionState} from 'react';
import {requestTraining} from './actions';
export function TrainingRequest({email}:{email:string}){
 const [state,action,pending]=useActionState(requestTraining,{ok:false,message:''});
 if(state.ok)return <p role="status">{state.message}</p>;
 return <form className="auth-fields" action={action}><label>Organization name *<input name="organisation" required maxLength={120}/></label><label>Contact name *<input name="contact" required maxLength={120}/></label><label>Email address *<input value={email} type="email" readOnly/></label><label>Office phone number (optional)<input name="phone" type="tel" maxLength={40}/></label><label>Training needs *<input name="training" required maxLength={120}/></label><label>Number of participants (optional)<input name="seats" type="number" min={1} max={9999}/></label><label>Additional requirements<textarea name="notes" maxLength={1000} rows={4}/></label><label className="auth-declaration"><input type="checkbox" name="consent" value="yes" required/> I agree to be contacted about this training request.</label><button className="auth-primary" type="submit" disabled={pending}>{pending?'Submitting…':'Submit training request'}</button>{state.message&&<p role="alert">{state.message}</p>}</form>
}
