'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
export type SelectedMember={source_record_id:string;full_name:string;membership_tier:string|null;membership_number:string|null};
type Fields={recipient:string;membership:string;certificate:string;issued:string};
const year=new Date().getFullYear();
async function errorText(r:Response){try{const d=await r.json();return typeof d.error==='string'?d.error:'Request failed';}catch{return 'Request failed';}}
const warningText=(w:string|null)=>w?'Some characters in '+w.split(',').map(f=>({recipient:'the name',membership:'the membership ID',certificate:'the certificate number'}[f]??f)).join(', ')+' are not in the certificate font and were simplified. Check the preview.':'';

// Name, Membership ID and Cert No. are pre-filled from the member record and freely editable before issuing.
export function CertificateIssueForm({member}:{member:SelectedMember}){
 const [fields,setFields]=useState<Fields>({recipient:member.full_name,membership:member.membership_number??'',certificate:'',issued:new Date().toISOString().slice(0,10)});
 const [previewUrl,setPreviewUrl]=useState(''),[busy,setBusy]=useState<null|'preview'|'issue'|'release'>(null),[message,setMessage]=useState(''),[issuedKey,setIssuedKey]=useState(''),[released,setReleased]=useState(false);
 const timer=useRef<number|undefined>(undefined);
 useEffect(()=>()=>{if(previewUrl)URL.revokeObjectURL(previewUrl);},[previewUrl]);
 function set(k:keyof Fields,v:string){setFields(f=>({...f,[k]:v}));setIssuedKey('');setReleased(false);window.clearTimeout(timer.current);timer.current=window.setTimeout(()=>void preview({...fields,[k]:v}),700);}
 async function call(mode:'preview'|'issue',values:Fields){if(mode==='preview')values={recipient:values.recipient||'Member name',membership:values.membership||'MEMBERSHIP-ID',certificate:values.certificate||'CERT-000/'+year,issued:values.issued};return fetch('/api/admin/certificates/issue',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({mode,member:member.source_record_id,...values})});}
 async function preview(values=fields){
  setBusy('preview');setMessage('');
  try{const r=await call('preview',values);if(!r.ok)throw Error(await errorText(r));const blob=await r.blob();setPreviewUrl(URL.createObjectURL(blob));setMessage(warningText(r.headers.get('X-Certificate-Warnings')));}
  catch(e){setMessage(e instanceof Error?e.message:'Preview failed');}finally{setBusy(null);}
 }
 useEffect(()=>{void preview();},[]);// eslint-disable-line react-hooks/exhaustive-deps
 async function issue(){
  if(!window.confirm('Issue this certificate?\n\nName: '+fields.recipient+'\nMembership ID: '+fields.membership+'\nCert No.: '+fields.certificate+'\nIssue date: '+fields.issued+'\n\nA final PDF without the preview watermark will be saved and released to the member’s account.'))return;
  setBusy('issue');setMessage('');
  try{const r=await call('issue',fields);if(!r.ok)throw Error(await errorText(r));const d=await r.json();setIssuedKey(d.key);const rel=await fetch('/api/admin/document-release',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:d.key,ack:true})});if(rel.ok){setReleased(true);setMessage('Certificate issued and released. It now appears under Issued and in the member’s account.');}else setMessage('Certificate issued and saved privately, but could not be released automatically. Use Release to member below.');}
  catch(e){setMessage(e instanceof Error?e.message:'Issuing failed');}finally{setBusy(null);}
 }
 async function release(){
  if(!issuedKey||!window.confirm('Release this certificate to '+fields.recipient+'? It will appear in their account for download.'))return;
  setBusy('release');setMessage('');
  try{const r=await fetch('/api/admin/document-release',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:issuedKey,ack:true})});if(!r.ok)throw Error(r.status===409?'Release was refused. Check the member has a membership number.':await errorText(r));setReleased(true);setMessage('Released. The member can now download the certificate from My Account.');}
  catch(e){setMessage(e instanceof Error?e.message:'Release failed');}finally{setBusy(null);}
 }
 const field=(k:keyof Fields,label:string,max:number,hint:string,placeholder='')=><label>{label}<input value={fields[k]} maxLength={max} placeholder={placeholder} onChange={e=>set(k,e.target.value)} required/><small>{hint}</small></label>;
 return <section className="ap-cert-editor ap-cert-issue"><h3>Certificate details — {member.full_name}</h3><p className="ap-muted">{member.membership_tier} · uses the {member.membership_tier} certificate design. Edit the text below; the preview updates automatically.</p>
  <div className="ap-cert-issue-grid"><div className="ap-cert-issue-fields">
   {field('recipient','Name on certificate',120,'Include titles such as Dr. or Prof. if wanted. Lowercase letters print as small capitals.')}
   {field('membership','Membership ID',60,'Defaults to the member’s membership number.')}
   {field('certificate','Cert No.',60,'Make sure this number has not been used before.','CERT-001/'+year)}
   <label>Issue date<input type="date" value={fields.issued} onChange={e=>set('issued',e.target.value)} required/><small>Used for the issue year, issue date and expiry (one year later) when the template shows them.</small></label>
   <div className="ap-cert-actions"><button type="button" className="ap-secondary" disabled={busy!==null} onClick={()=>void preview()}>{busy==='preview'?'Updating…':'Refresh preview'}</button><button type="button" className="ap-primary" disabled={busy!==null||Boolean(issuedKey)||!fields.recipient.trim()||!fields.membership.trim()||!fields.certificate.trim()} onClick={()=>void issue()}>{busy==='issue'?'Issuing…':'Issue certificate'}</button></div>
   {issuedKey&&<div className="ap-cert-actions"><a className="ap-secondary" target="_blank" rel="noopener noreferrer" href={'/api/admin/documents?key='+encodeURIComponent(issuedKey)}>View issued PDF</a><a className="ap-secondary" href={'/api/admin/documents?download=1&key='+encodeURIComponent(issuedKey)}>Download</a><button type="button" className="ap-primary" disabled={busy!==null||released} onClick={()=>void release()}>{released?'Released':busy==='release'?'Releasing…':'Release to member'}</button></div>}
   {message&&<p className="ap-cert-message" role="status">{message}</p>}
   <p><Link href={'/admin/members/'+member.source_record_id}>Open member profile</Link></p>
  </div>
  <div className="ap-cert-issue-preview">{previewUrl?<iframe title="Certificate preview" src={previewUrl+'#toolbar=0&view=FitH'}/>:<p className="ap-muted">{busy==='preview'?'Rendering preview…':'Preview unavailable.'}</p>}<small>Preview carries a “PREVIEW — NOT ISSUED” watermark. The issued PDF does not.</small></div></div>
 </section>;
}
