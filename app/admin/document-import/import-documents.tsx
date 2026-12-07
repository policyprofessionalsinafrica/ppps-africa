'use client';
import {TablerIcon} from '../../tabler-icon';
import {useState} from 'react';
import Link from 'next/link';
import {unzipSync,strFromU8} from 'fflate';
type Item={member:string;slot:string;name:string;label:string;original:string;bytes:Uint8Array;status:'ready'|'uploading'|'done'|'skipped'|'failed';note?:string};
const entryPattern=/^(?:.*\/)?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/(cv|academic-[1-9][0-9]?)\.pdf$/;
// Minimal CSV parser for the package manifest (quoted fields allowed).
function parseCsv(text:string){const rows:string[][]=[];let row:string[]=[],cell='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(c==='"')quoted=false;else cell+=c;}else if(c==='"')quoted=true;else if(c===','){row.push(cell);cell='';}else if(c==='\n'){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell='';}else cell+=c;}if(cell||row.length){row.push(cell);rows.push(row);}return rows;}
function put(url:string,bytes:Uint8Array){return new Promise<void>((resolve,reject)=>{const x=new XMLHttpRequest();x.open('PUT',url);x.timeout=180000;x.setRequestHeader('Content-Type','application/pdf');x.setRequestHeader('x-upsert','false');x.onload=()=>x.status>=200&&x.status<300?resolve():reject(Error(x.status===409||x.status===400&&/exists/i.test(x.responseText)?'Already uploaded':'Storage HTTP '+x.status));x.onerror=()=>reject(Error('Network error'));x.ontimeout=()=>reject(Error('Upload timed out'));x.send(new Blob([bytes as BlobPart],{type:'application/pdf'}));});}

export function ImportDocuments(){
 const [items,setItems]=useState<Item[]>([]),[message,setMessage]=useState(''),[running,setRunning]=useState(false);
 function update(i:number,patch:Partial<Item>){setItems(prev=>prev.map((it,j)=>j===i?{...it,...patch}:it));}
 async function load(file:File){
  setMessage('');setItems([]);
  try{
   const files=unzipSync(new Uint8Array(await file.arrayBuffer()));
   const manifestKey=Object.keys(files).find(k=>/(^|\/)manifest\.csv$/.test(k));
   const info=new Map<string,{name:string;label:string;original:string}>();
   if(manifestKey){const [head,...rows]=parseCsv(strFromU8(files[manifestKey]));const col=(n:string)=>head.indexOf(n);for(const r of rows){const p=r[col('Package path')];if(p)info.set(p,{name:r[col('Member')],label:r[col('Profile slot')],original:r[col('Original file')]});}}
   const list:Item[]=[];
   for(const [key,bytes] of Object.entries(files)){const m=entryPattern.exec(key);if(!m)continue;if(strFromU8(bytes.subarray(0,5))!=='%PDF-'){setMessage(key+' is not a PDF and was skipped.');continue;}const meta=info.get(m[1]+'/'+m[2]+'.pdf');list.push({member:m[1],slot:m[2],name:meta?.name??m[1],label:meta?.label??m[2],original:meta?.original??'',bytes,status:'ready'});}
   list.sort((a,b)=>a.name.localeCompare(b.name)||a.slot.localeCompare(b.slot,undefined,{numeric:true}));
   setItems(list);if(!list.length)setMessage('No documents found. The ZIP must contain <member-id>/<cv|academic-N>.pdf files.');
  }catch{setMessage('Could not read that ZIP file.');}
 }
 async function run(){
  if(running)return;setRunning(true);setMessage('');let done=0,skipped=0,failed=0;
  for(let i=0;i<items.length;i++){
   const it=items[i];if(it.status==='done'||it.status==='skipped')continue;
   update(i,{status:'uploading',note:undefined});
   try{
    const r=await fetch('/api/admin/documents/import',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({action:'prepare',member:it.member,slot:it.slot,size:it.bytes.length})});
    const d=await r.json().catch(()=>({}));
    if(r.status===409&&d.exists){update(i,{status:'skipped',note:'Already uploaded'});skipped++;continue;}
    if(!r.ok||!d.uploadUrl)throw Error(d.error??'HTTP '+r.status);
    await put(d.uploadUrl,it.bytes);update(i,{status:'done'});done++;
   }catch(e){const msg=e instanceof Error?e.message:'Failed';if(msg==='Already uploaded'){update(i,{status:'skipped',note:msg});skipped++;}else{update(i,{status:'failed',note:msg});failed++;}}
  }
  setRunning(false);setMessage(done+' uploaded, '+skipped+' already present, '+failed+' failed.'+(failed?' Select “Upload” again to retry the failed ones.':''));
 }
 const pending=items.some(i=>i.status==='ready'||i.status==='failed');
 return <section><label style={{display:'grid',gap:6,margin:'16px 0'}}><strong>Document package (ZIP)</strong><input type="file" accept=".zip,application/zip" disabled={running} onChange={e=>{const f=e.target.files?.[0];if(f)void load(f);}}/></label>
  {items.length>0&&<><p>{items.length} documents for {new Set(items.map(i=>i.member)).size} members. Each goes into the matching CV or academic slot on the member’s profile; slots that already have a file are left unchanged.</p>
  <button type="button" className="ap-primary" disabled={running||!pending} onClick={()=>void run()}>{running?'Uploading…':'Upload'}</button>
  <table style={{width:'100%',borderCollapse:'collapse',marginTop:16,fontSize:14}}><thead><tr style={{textAlign:'left'}}><th>Member</th><th>Slot</th><th>Original file</th><th>Status</th></tr></thead><tbody>{items.map((it,i)=><tr key={it.member+it.slot} style={{borderTop:'1px solid #e3ebe4'}}><td><Link href={'/admin/members/'+it.member}>{it.name}</Link></td><td>{it.label}</td><td style={{wordBreak:'break-all'}}>{it.original}</td><td>{{ready:'Ready',uploading:'Uploading…',done:<><TablerIcon name="check" size={14}/> Uploaded</>,skipped:'Already present',failed:<><TablerIcon name="x" size={14}/> {it.note??'Failed'}</>}[it.status]}</td></tr>)}</tbody></table></>}
  {message&&<p role="status">{message}</p>}
 </section>;
}
