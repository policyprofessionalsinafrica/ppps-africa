'use client';
import {useState} from 'react';
export function PasswordField({name='password',label='Password',newPassword=false,value,onChange}:{name?:string;label?:string;newPassword?:boolean;value?:string;onChange?:(v:string)=>void}){
 const [shown,setShown]=useState(false);
 return <label className="auth-password-label">{label}<span className="auth-password-wrap"><input name={name} type={shown?'text':'password'} autoComplete={newPassword?'new-password':'current-password'} minLength={newPassword?12:undefined} maxLength={newPassword?128:1024} required placeholder={newPassword?'At least 12 characters':'Enter your password'} value={value} onChange={onChange?e=>onChange(e.target.value):undefined}/><button type="button" className="auth-eye" onClick={()=>setShown(v=>!v)} aria-label={(shown?'Hide ':'Show ')+label.toLowerCase()} aria-pressed={shown}><i className={'bi '+(shown?'bi-eye-slash':'bi-eye')} aria-hidden="true"/></button></span></label>;
}
