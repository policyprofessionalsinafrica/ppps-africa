'use client';
import {useState,useRef,type FormEvent} from 'react';
import {unzipSync,strFromU8} from 'fflate';
const archiveDigest='634a31d69f09039822aa039cf4029c83dd4766766daa0ceffd4919aed58e7007';
const manifestDigest='4d43f608927f59b74f67c1b1b85305168dcd92e61fb03199aba25e04577ab55c';
const digest=async(v:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',v)),b=>b.toString(16).padStart(2,'0')).join('');
type Entry={path:string;sha256:string;bytes:number};
export function TransferOnce(){const [progress,setProgress]=useState(''),[busy,setBusy]=useState(false),[failed,setFailed]=useState<string[]>([]);const lock=useRef(false);
 async function run(e:FormEvent<HTMLFormElement>){e.preventDefault();if(lock.current)return;const file=new FormData(e.currentTarget).get('archive');if(!(file instanceof File)||file.size<=0||file.size>100*1024*1024){setProgress('Choose the original prepared ZIP archive.');return;}lock.current=true;setBusy(true);setFailed([]);try{
 const bytes=await file.arrayBuffer();if(await digest(bytes)!==archiveDigest){setProgress('This archive is not the verified original package. No files transferred.');return;}
 const zip=unzipSync(new Uint8Array(bytes));const manifest=strFromU8(zip['manifest.json']);const manifestBytes=new TextEncoder().encode(manifest);if(await digest(new Uint8Array(manifestBytes).buffer)!==manifestDigest)throw Error('Manifest checksum mismatch');
 const entries=JSON.parse(manifest) as Entry[];if(entries.length!==104)throw Error('Invalid archive inventory');
 let done=0,attached=0,released=0,review=0;const errors:string[]=[];for(const entry of entries){setProgress('Verified '+done+' / '+entries.length+' · attaching original PDFs…');const pdf=zip[entry.path];if(!pdf||pdf.length!==entry.bytes){errors.push(entry.path+': missing original');continue;}try{const body=new FormData();body.set('manifest',manifest);body.set('path',entry.path);body.set('file',new Blob([new Uint8Array(pdf)],{type:'application/pdf'}),entry.path.split('/').at(-1));const r=await fetch('/api/admin/original-transfer',{method:'POST',body});const result=await r.json();if(!r.ok||result.ok!==true)throw Error(result.error??'Transfer failed');done++;if(result.attached)attached++;if(result.released)released++;if(result.review)review++;}catch(error){errors.push(entry.path+': '+(error instanceof Error?error.message:'Transfer failed'));}}
 setFailed(errors);setProgress(done+' / '+entries.length+' original PDFs verified in storage; '+attached+' attached to records; '+released+' approved for verified owners; '+review+' require review. '+errors.length+' failed.');}
 catch(error){setProgress(error instanceof Error?error.message:'Transfer failed.');}finally{setBusy(false);lock.current=false;}}
 return <form onSubmit={run} style={{display:'grid',gap:16,marginTop:24}}><label>Verified private document archive<input type="file" name="archive" accept=".zip,application/zip" required disabled={busy}/></label><button type="submit" disabled={busy} className="conf-button">{busy?'Transferring originals…':'Transfer original PDFs securely'}</button><p role="status">{progress}</p>{failed.length>0&&<ul>{failed.map(x=><li key={x}>{x}</li>)}</ul>}<p><a href="/admin/members">Return to member profiles</a></p></form>
}
