'use client';
import {useState} from 'react';
// Raw ID numbers are posted only to the server action, which stores a keyed hash.
export function IdNumberField({required,savedHint}:{required:boolean;savedHint?:string|null}){
 const [shown,setShown]=useState(false);
 return <label className="auth-password-label">National ID / Passport Number {required?'*':'(leave blank to keep)'}<span className="auth-password-wrap"><input name="id_number" type={shown?'text':'password'} autoComplete="off" spellCheck={false} autoCapitalize="characters" required={required} minLength={4} maxLength={24} pattern="[A-Za-z0-9 \-/.]{4,24}" placeholder={savedHint?'Saved: •••'+savedHint:'National ID or Passport number'} aria-describedby="id-number-hint"/><button type="button" className="auth-eye" onClick={()=>setShown(v=>!v)} aria-label={shown?'Hide ID number':'Show ID number'} aria-pressed={shown}><i className={'bi '+(shown?'bi-eye-slash':'bi-eye')} aria-hidden="true"/></button></span><small id="id-number-hint">Stored securely as a one-way hash. Only the last 3 characters are kept for reference.</small></label>;
}
