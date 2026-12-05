'use client';
import {useEffect,useState,type FormEvent} from 'react';
type Doc={key:string;name:string};
export function MemberDocuments({memberId}:{memberId:string}){
 const [files,setFiles]=useState<Doc[]|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const base='/api/account/documents?member='+encodeURIComponent(memberId);
 async function load(){try{const r=await fetch(base,{cache:'no-store'});const d=await r.json();if(!r.ok||!Array.isArray(d.files))throw Error();setFiles(d.files);}catch{setFiles(null);setMessage('Document service unavailable.');}}
 useEffect(()=>{void load()},[memberId]);
 async function upload(e:FormEvent<HTMLFormElement>){e.preventDefault();const form=e.currentTarget,body=new FormData(form);body.set('member',memberId);setBusy(true);setMessage('');try{const r=await fetch(base,{method:'POST',body});const d=await r.json();if(!r.ok)throw Error(d.error);form.reset();await load();}catch(e){setMessage(e instanceof Error?e.message:'Upload failed');}finally{setBusy(false);}}
 async function remove(file:Doc){if(!window.confirm('Permanently delete this uploaded document?'))return;setBusy(true);setMessage('');try{const r=await fetch(base+'&file='+encodeURIComponent(file.key),{method:'DELETE'});const d=await r.json();if(!r.ok)throw Error(d.error);await load();}catch(e){setMessage(e instanceof Error?e.message:'Deletion failed');}finally{setBusy(false);}}
 return <section className="ap-profile-card"><h3>Uploaded supporting documents</h3><p>Private PDF files, up to 20 MB each. Visible to the verified member and administrators.</p>{message&&<p role="status">{message}</p>}{files===null?<p>{message?'Documents could not be loaded.':'Checking documents…'}</p>:!files.length?<p>No uploaded documents.</p>:<ul>{files.map(file=><li key={file.key}><strong>{file.name}</strong> <a target="_blank" rel="noopener noreferrer" href={base+'&file='+encodeURIComponent(file.key)}>View</a> · <a href={base+'&file='+encodeURIComponent(file.key)+'&download=1'}>Download</a> · <button type="button" disabled={busy} onClick={()=>void remove(file)}>Delete</button></li>)}</ul>}<form onSubmit={upload}><label>Upload PDF<input type="file" name="file" accept="application/pdf,.pdf" required disabled={busy}/></label><button type="submit" className="conf-button" disabled={busy}>{busy?'Working…':'Upload document'}</button></form></section>;
}
