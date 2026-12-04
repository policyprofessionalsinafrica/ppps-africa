'use client';
import {useState,useRef,type FormEvent} from 'react';
import {unzipSync} from 'fflate';
const archiveDigest='634a31d69f09039822aa039cf4029c83dd4766766daa0ceffd4919aed58e7007';
const digest=async(v:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',v)),b=>b.toString(16).padStart(2,'0')).join('');
type TransferResult={ok?:boolean;attached?:boolean;released?:boolean;review?:boolean;error?:string;uploadId?:string;uploadUrl?:string};
async function action(body:Record<string,unknown>):Promise<TransferResult>{
 const r=await fetch('/api/admin/original-transfer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(150000)});
 let data:TransferResult;try{data=await r.json();}catch{throw Error('Transfer API returned HTTP '+r.status);}
 if(!r.ok||!data.ok)throw Error(data.error||'Transfer API HTTP '+r.status);return data;
}
function uploadDirect(url:string,file:File,report:(s:string)=>void):Promise<void>{
 return new Promise((resolve,reject)=>{
  const x=new XMLHttpRequest();x.open('PUT',url);x.timeout=120000;x.setRequestHeader('Content-Type','application/pdf');x.setRequestHeader('x-upsert','false');x.setRequestHeader('Cache-Control','max-age=0');
  x.upload.onprogress=e=>report(e.lengthComputable?'Uploading directly to private storage '+Math.round(e.loaded/e.total*100)+'%':'Uploading directly '+Math.round(e.loaded/1024)+' KB');
  x.upload.onload=()=>report('PDF sent · awaiting storage confirmation…');
  x.onload=()=>x.status>=200&&x.status<300?resolve():reject(Error('Private storage upload rejected (HTTP '+x.status+')'));
  x.onerror=()=>reject(Error('Direct storage upload connection failed.'));x.ontimeout=()=>reject(Error('Direct upload timed out; retry this original PDF.'));x.onabort=()=>reject(Error('Transfer cancelled'));x.send(file);
 });
}
async function sendPDF(file:File,hash:string,report:(s:string)=>void):Promise<TransferResult>{
 report('Authorizing private storage upload…');
 const prepared=await action({action:'prepare',hash,size:file.size});
 if(!prepared.uploadId||!prepared.uploadUrl)throw Error('Missing private upload authorization');
 report('Sending original directly to storage…');
 await uploadDirect(prepared.uploadUrl,file,report);
 report('Verifying stored checksum and attaching to profile…');
 return action({action:'finish',hash,uploadId:prepared.uploadId});
}
export function TransferOnce(){const [progress,setProgress]=useState(''),[busy,setBusy]=useState(false),[failed,setFailed]=useState<string[]>([]),[mode,setMode]=useState<'pdf'|'zip'>('pdf');const lock=useRef(false);
 async function run(e:FormEvent<HTMLFormElement>){e.preventDefault();if(lock.current)return;const form=new FormData(e.currentTarget);lock.current=true;setBusy(true);setFailed([]);try{
 setProgress('Checking administrator session…');const health=await fetch('/api/admin/original-transfer',{cache:'no-store',signal:AbortSignal.timeout(15000)});if(!health.ok)throw Error('Sign in again as super admin and refresh.');if((await health.json()).version!=='direct-v3')throw Error('Updated transfer service is not deployed.');
 let files:File[]=[];
 if(mode==='zip'){const file=form.get('archive');if(!(file instanceof File)||file.size<=0||file.size>100*1024*1024)throw Error('Choose the verified ZIP archive.');const bytes=await file.arrayBuffer();if(await digest(bytes)!==archiveDigest)throw Error('This ZIP is not the verified package. Select the extracted original PDFs instead.');const zip=unzipSync(new Uint8Array(bytes));files=Object.entries(zip).filter(([p])=>p.toLowerCase().endsWith('.pdf')).map(([p,b])=>new File([new Uint8Array(b)],p.split('/').at(-1)??'original.pdf',{type:'application/pdf'}));}
 else files=form.getAll('pdfs').filter((x):x is File=>x instanceof File&&x.size>0);
 if(!files.length||files.length>200)throw Error('Select between 1 and 200 original PDFs.');
 const seen=new Set<string>();let done=0,attached=0,released=0,review=0,duplicates=0,processed=0;const errors:string[]=[];
 for(const file of files){processed++;const label='PDF '+processed+' / '+files.length+' · '+(file.size/1048576).toFixed(2)+' MB · ';setProgress(label+'Reading original checksum…');try{if(file.size>20*1024*1024||!file.name.toLowerCase().endsWith('.pdf'))throw Error('Invalid PDF size or extension');const hash=await digest(await file.arrayBuffer());if(seen.has(hash)){duplicates++;continue;}seen.add(hash);setProgress(label+'Sending PDF…');const result=await sendPDF(file,hash,s=>setProgress(label+s));done++;if(result.attached)attached++;if(result.released)released++;if(result.review)review++;}catch(error){const message=error instanceof Error?error.message:'Transfer failed';errors.push('PDF '+processed+': '+message);setFailed([...errors]);if(/sign in|super admin|invalid origin|not deployed/i.test(message)){setProgress('Transfer stopped: '+message+'. Refresh the page before retrying.');return;}}}
 setFailed(errors);setProgress(done+' unique originals verified in storage; '+attached+' attached to records; '+released+' approved for verified owners; '+review+' require review; '+duplicates+' duplicate files skipped; '+errors.length+' failed. You may select another batch.');}
 catch(error){setProgress(error instanceof Error?error.message:'Transfer failed.');}finally{setBusy(false);lock.current=false;}}
 return <form onSubmit={run} style={{display:'grid',gap:16,marginTop:24}}><label>File selection<select value={mode} onChange={e=>setMode(e.target.value==='zip'?'zip':'pdf')} disabled={busy}><option value="pdf">Original PDFs (multiple files)</option><option value="zip">Previously prepared ZIP</option></select></label>{mode==='pdf'?<><p>Extract your original invoice and certificate archives on your computer. Select all PDFs in one folder, transfer them, then repeat for the second folder. File names do not matter.</p><label>Original PDF files<input type="file" name="pdfs" accept=".pdf,application/pdf" multiple required disabled={busy}/></label></>:<label>Verified private document archive<input type="file" name="archive" accept=".zip,application/zip" required disabled={busy}/></label>}<button type="submit" disabled={busy} className="conf-button">{busy?'Transferring originals…':'Transfer original PDFs securely'}</button><p role="status">{progress}</p>{failed.length>0&&<ul>{failed.map((x,i)=><li key={i}>{x}</li>)}</ul>}<p><a href="/admin/members">Return to member profiles</a></p></form>
}
