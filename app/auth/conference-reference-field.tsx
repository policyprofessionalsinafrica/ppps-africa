'use client';
import {useState} from 'react';
import {conferenceReferencePattern} from '../server/conference-reference';
export function ConferenceReferenceField({initialValue=''}:{initialValue?:string}){
 const [shown,setShown]=useState(false);
 return <label className="auth-password-label">PPPSK conference reference (optional)<span className="auth-password-wrap"><input name="conference_reference" type={shown?'text':'password'} defaultValue={initialValue} autoComplete="off" spellCheck={false} autoCapitalize="characters" pattern={conferenceReferencePattern} maxLength={22} placeholder="PPPSK-CONF-2026-0012" aria-describedby="conference-reference-hint"/><button type="button" className="auth-eye" onClick={()=>setShown(v=>!v)} aria-label={shown?'Hide conference reference':'Show conference reference'} aria-pressed={shown}><i className={'bi '+(shown?'bi-eye-slash':'bi-eye')} aria-hidden="true"/></button></span><small id="conference-reference-hint">Enter only the PPPSK-issued conference reference. Do not enter your National ID or passport number. Leave blank if you have no conference reference.</small></label>;
}
export function ConferenceReferenceDisplay({value}:{value?:string|null}){
 const [shown,setShown]=useState(false);
 return value?<span>{shown?value:'••••••••'} <button type="button" className="ap-secondary" onClick={()=>setShown(v=>!v)} aria-label={shown?'Hide conference reference':'Show conference reference'} aria-pressed={shown}><i className={'bi '+(shown?'bi-eye-slash':'bi-eye')} aria-hidden="true"/></button> <small>Self-reported; not verified attendance.</small></span>:<span>-</span>;
}
