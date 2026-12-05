'use client';
import {useState,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
export function MemberLinkForm({memberId,email}:{memberId:string;email:string}){
 const router=useRouter();const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function assign(action:'create-login'|'assign-login',password?:string){
  if(!window.confirm((action==='create-login'?'Create a login without sending a verification email, and assign it to ':'Assign the existing confirmed login for ')+email+'? Only continue if this is the correct member.'))return;
  setBusy(true);setMessage('');
  try{const r=await fetch('/api/admin/members/manage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,member:memberId,password,confirmation:'ASSIGN'})});const d=await r.json();if(!r.ok||!d.ok)throw Error(d.error||'Account action failed');setMessage('Login account assigned.');router.refresh();}catch(e){setMessage(e instanceof Error?e.message:'Account action failed');}finally{setBusy(false);}
 }
 function create(e:FormEvent<HTMLFormElement>){e.preventDefault();const form=e.currentTarget,fd=new FormData(form),password=String(fd.get('password')??'');if(password!==String(fd.get('confirm')??'')){setMessage('Passwords do not match.');return;}form.reset();void assign('create-login',password);}
 return <section className="ap-document-panel"><h3>Login account</h3><p>{email}</p><button type="button" className="ap-secondary" disabled={busy} onClick={()=>void assign('assign-login')}>Assign existing account</button><details><summary>Create account with password</summary><form onSubmit={create}><label>Email<input value={email} type="email" readOnly/></label><label>Password<input name="password" type="password" minLength={12} maxLength={128} autoComplete="new-password" required disabled={busy}/></label><label>Confirm password<input name="confirm" type="password" minLength={12} maxLength={128} autoComplete="new-password" required disabled={busy}/></label><button type="submit" className="ap-primary" disabled={busy}>{busy?'Working…':'Create and assign account'}</button></form></details>{message&&<p role="status">{message}</p>}</section>;
}
