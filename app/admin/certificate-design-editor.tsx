'use client';
import '@fontsource/cinzel/700.css';
import '@fontsource/quicksand/400.css';
import '@fontsource/quicksand/700.css';
import '@fontsource/poppins/600.css';
import {useCallback,useEffect,useLayoutEffect,useRef,useState,type CSSProperties,type ClipboardEvent,type FormEvent,type KeyboardEvent} from 'react';
import {elements,GOLD,defaultText,designFor,isDesign,textKeys,type DesignText,type ElementId,type ElementSpec,type TextKey} from '../server/certificate-design.mjs';

type Template={id:string;title:string;category:string;assignment:string;active:boolean;preview_layout?:unknown};
const fontFamily={cinzel700:'"Cinzel",serif',quicksand400:'"Quicksand",sans-serif',quicksand700:'"Quicksand",sans-serif',poppins600:'"Poppins",sans-serif'} as const;
const fontWeight={cinzel700:700,quicksand400:400,quicksand700:700,poppins600:600} as const;
const u=(n:number)=>`calc(var(--pcd-u) * ${n})`;
const gold=`linear-gradient(90deg,${GOLD.map(([o,c])=>c+' '+o*100+'%').join(',')})`;
function box(id:ElementId):CSSProperties{
 const s:ElementSpec=elements[id];
 return {top:u(s.top),left:u(s.cx),fontFamily:fontFamily[s.font],fontWeight:fontWeight[s.font],fontSize:u(s.size),lineHeight:s.lh,letterSpacing:u(s.ls),color:s.color==='gold'?'transparent':s.color,
  ...(s.color==='gold'?{backgroundImage:gold,WebkitBackgroundClip:'text',backgroundClip:'text',WebkitTextFillColor:'transparent'}:{}),
  ...(s.wrap?{width:u(s.wrap),whiteSpace:'normal'}:{})};
}
function valueStyle(id:'mid'|'certno'):CSSProperties{const v=elements[id].value!;return {fontFamily:fontFamily[v.font],fontWeight:fontWeight[v.font],fontSize:u(v.size),lineHeight:1,letterSpacing:u(v.ls),color:v.color};}
const multiline:TextKey[]=['org','chairSub'];

// Click-to-edit certificate. Saved wording is stored with the template; sample member values are preview-only.
export function CertificateDesignEditor({template,onBack,onSaved,onLegacy}:{template:Template;onBack:()=>void;onSaved:()=>void;onLegacy:()=>void}){
 const initial=isDesign(template.preview_layout)?template.preview_layout.text:defaultText(template.assignment);
 const [text,setText]=useState<DesignText>(initial),[version,setVersion]=useState(0);
 const [sample,setSample]=useState({recipient:'Dr. Jane Wanjiku',membership:'PPPSK-0000-A-000/2026',certificate:'CERT-001/2026'});
 const [title,setTitle]=useState(template.title),[active,setActive]=useState(template.active),[busy,setBusy]=useState<null|'save'|'preview'|'artwork'>(null),[message,setMessage]=useState(''),[dirty,setDirty]=useState(false);
 const [bgState,setBgState]=useState<'loading'|'ok'|'error'>('loading'),[bgVersion,setBgVersion]=useState(0);
 const refs=useRef<Partial<Record<TextKey,HTMLElement|null>>>({});
 const nameRef=useRef<HTMLDivElement>(null),idRef=useRef<HTMLElement>(null),certRef=useRef<HTMLElement>(null),sheet=useRef<HTMLDivElement>(null),file=useRef<HTMLInputElement>(null);

 // Fill the editable elements (uncontrolled so the caret never jumps while typing).
 useLayoutEffect(()=>{for(const k of textKeys){const el=refs.current[k];if(el)el.innerText=text[k];}},[version]);// eslint-disable-line react-hooks/exhaustive-deps
 useLayoutEffect(()=>{if(nameRef.current&&nameRef.current.textContent!==sample.recipient)nameRef.current.textContent=sample.recipient;if(idRef.current&&idRef.current.textContent!==sample.membership)idRef.current.textContent=sample.membership;if(certRef.current&&certRef.current.textContent!==sample.certificate)certRef.current.textContent=sample.certificate;},[sample,version]);

 const fitName=useCallback(()=>{const el=nameRef.current,sh=sheet.current;if(!el||!sh)return;const unit=sh.clientWidth/924,s=elements.name;let size=s.size;el.style.fontSize=size*unit+'px';while(el.scrollWidth>s.maxWidth!*unit&&size>s.minSize!){size-=1;el.style.fontSize=size*unit+'px';}},[]);
 useEffect(()=>{fitName();},[sample.recipient,version,bgState,fitName]);
 useEffect(()=>{const sh=sheet.current;if(!sh)return;const ro=new ResizeObserver(()=>fitName());ro.observe(sh);document.fonts?.ready.then(fitName);return()=>ro.disconnect();},[fitName]);

 function read(k:TextKey){const el=refs.current[k];if(!el)return;const v=el.innerText.replace(/\n$/,'');setText(t=>({...t,[k]:v}));setDirty(true);}
 function keyDown(k:TextKey,e:KeyboardEvent<HTMLElement>){if(e.key==='Enter'){e.preventDefault();if(multiline.includes(k))document.execCommand('insertLineBreak');}}
 function paste(e:ClipboardEvent<HTMLElement>,single:boolean){e.preventDefault();let s=e.clipboardData.getData('text/plain');if(single)s=s.replace(/\s*\n\s*/g,' ');document.execCommand('insertText',false,s);}
 const editable=(k:TextKey)=>({ref:(el:HTMLElement|null)=>{refs.current[k]=el;},contentEditable:true,suppressContentEditableWarning:true,spellCheck:false,onInput:()=>read(k),onKeyDown:(e:KeyboardEvent<HTMLElement>)=>keyDown(k,e),onPaste:(e:ClipboardEvent<HTMLElement>)=>paste(e,!multiline.includes(k))});
 const sampleEditable=(k:keyof typeof sample)=>({contentEditable:true,suppressContentEditableWarning:true,spellCheck:false,onInput:(e:FormEvent<HTMLElement>)=>{const v=(e.currentTarget.textContent??'');setSample(s=>({...s,[k]:v}));},onKeyDown:(e:KeyboardEvent<HTMLElement>)=>{if(e.key==='Enter')e.preventDefault();},onPaste:(e:ClipboardEvent<HTMLElement>)=>paste(e,true)});

 async function save(){
  if(busy)return;setBusy('save');setMessage('');
  try{const r=await fetch('/api/admin/certificates/templates',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:template.id,title,active,preview_layout:designFor(template.assignment,text)})});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error??'Save failed');setDirty(false);setMessage('Certificate design saved. Issued certificates for '+template.assignment+' now use this wording.');onSaved();}
  catch(e){setMessage(e instanceof Error?e.message:'Save failed');}finally{setBusy(null);}
 }
 async function previewPdf(){
  if(busy)return;setBusy('preview');setMessage('');const win=window.open('','_blank');
  try{const r=await fetch('/api/admin/certificates/issue',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({mode:'preview',template:template.id,design:designFor(template.assignment,text),recipient:sample.recipient.trim()||'Member name',membership:sample.membership.trim()||'MEMBERSHIP-ID',certificate:sample.certificate.trim()||'CERT-000/0000'})});
   if(!r.ok){const d=await r.json().catch(()=>({}));throw Error(d.error??'Preview failed');}
   const url=URL.createObjectURL(await r.blob());if(win)win.location.href=url;else window.open(url,'_blank');setTimeout(()=>URL.revokeObjectURL(url),120000);
   const w=r.headers.get('X-Certificate-Warnings');if(w)setMessage('Some characters are not in the certificate fonts and were simplified ('+w+'). Check the PDF.');}
  catch(e){win?.close();setMessage(e instanceof Error?e.message:'Preview failed');}finally{setBusy(null);}
 }
 async function replaceArtwork(f:File){
  if(!window.confirm('Replace the artwork for “'+template.title+'” with '+f.name+'?\n\nUse the BLANK background (logo, seal and signatures only — no wording). The previous file is kept in private storage.'))return;
  setBusy('artwork');setMessage('');
  try{const form=new FormData();form.set('replace',template.id);form.set('file',f);const r=await fetch('/api/admin/certificates/templates',{method:'POST',body:form});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error??'Upload failed');setBgState('loading');setBgVersion(v=>v+1);setMessage('Artwork replaced.');onSaved();}
  catch(e){setMessage(e instanceof Error?e.message:'Upload failed');}finally{setBusy(null);if(file.current)file.current.value='';}
 }
 function reset(){if(!window.confirm('Reset all wording on this certificate to the standard text?'))return;setText(defaultText(template.assignment));setVersion(v=>v+1);setDirty(true);}
 function back(){if(dirty&&!window.confirm('Leave without saving your changes?'))return;onBack();}

 const bg='/api/admin/certificates/templates?artwork='+encodeURIComponent(template.id)+'&v='+bgVersion;
 return <section className="pcd-editor">
  <div className="ap-layout-toolbar"><button className="ap-secondary" onClick={back}>‹ Templates</button><div className="ap-layout-title"><strong>{template.title}</strong><small>{template.category} · {template.assignment}</small></div><label className="ap-layout-active">ACTIVE <input type="checkbox" checked={active} onChange={e=>{setActive(e.target.checked);setDirty(true);}}/></label><button className="ap-secondary" disabled={busy!==null} onClick={()=>void previewPdf()}>{busy==='preview'?'Rendering…':'Preview PDF'}</button><button className="ap-primary" disabled={busy!==null||!title.trim()} onClick={()=>void save()}>{busy==='save'?'Saving…':dirty?'Save design •':'Save design'}</button></div>
  {message&&<p role="status" className="ap-cert-message">{message}</p>}
  <div className="pcd-grid">
   <aside className="pcd-side">
    <p className="ap-cert-label">SAMPLE MEMBER (PREVIEW ONLY)</p>
    <label>Member name<input value={sample.recipient} maxLength={120} onChange={e=>setSample(s=>({...s,recipient:e.target.value}))}/></label>
    <label>Membership ID<input value={sample.membership} maxLength={60} onChange={e=>setSample(s=>({...s,membership:e.target.value}))}/></label>
    <label>Cert No.<input value={sample.certificate} maxLength={60} onChange={e=>setSample(s=>({...s,certificate:e.target.value}))}/></label>
    <small>These come from the member when you issue. They are not saved with the template.</small>
    <hr/>
    <label>Template name<input value={title} maxLength={100} onChange={e=>{setTitle(e.target.value);setDirty(true);}}/></label>
    <button type="button" className="ap-secondary" onClick={reset}>Reset wording</button>
    <label className="pcd-file">Replace artwork (blank PDF)<input ref={file} type="file" accept=".pdf,application/pdf" disabled={busy!==null} onChange={e=>{const f=e.target.files?.[0];if(f)void replaceArtwork(f);}}/></label>
    <small>Click any wording on the certificate to edit it. The logo, seal and signatures are part of the artwork and cannot be changed here.</small>
    <button type="button" className="pcd-link" onClick={()=>{if(dirty&&!window.confirm('Switch editors without saving?'))return;onLegacy();}}>Old field-position editor</button>
   </aside>
   <div className="pcd-stage">
    {bgState==='error'&&<p className="pcd-warn">The template artwork could not be shown as a background. Upload the blank certificate background as a PDF (one page, JPEG image) using “Replace artwork”.</p>}
    <div className="pcd-sheet" ref={sheet}>
     <img className="pcd-bg" src={bg} alt="" draggable={false} onLoad={()=>setBgState('ok')} onError={()=>setBgState('error')}/>
     <div className="pcd-t" style={box('org')} {...editable('org')}/>
     <div className="pcd-t" style={box('membership')} {...editable('membership')}/>
     <div className="pcd-t" style={box('certify')} {...editable('certify')}/>
     <div className="pcd-t pcd-var" style={box('name')} ref={nameRef} {...sampleEditable('recipient')}/>
     <div className="pcd-t" style={box('desc')} {...editable('desc')}/>
     <div className="pcd-t" style={box('mid')}><span {...editable('midLabel')}/><b className="pcd-var" style={valueStyle('mid')} ref={idRef} {...sampleEditable('membership')}/></div>
     <div className="pcd-t" style={box('sg')} {...editable('sg')}/>
     <div className="pcd-t" style={box('chair')} {...editable('chair')}/>
     <div className="pcd-t" style={box('chairSub')} {...editable('chairSub')}/>
     <div className="pcd-t" style={box('certno')}><span {...editable('certLabel')}/><b className="pcd-var" style={valueStyle('certno')} ref={certRef} {...sampleEditable('certificate')}/></div>
    </div>
    <p className="ap-muted">Dashed outline = member details (filled in when issuing). “Preview PDF” shows exactly what will be issued, with a PREVIEW watermark.</p>
   </div>
  </div>
 </section>;
}
