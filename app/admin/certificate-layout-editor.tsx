'use client';
import '@fontsource/cinzel/700.css';
import '@fontsource/quicksand/400.css';
import '@fontsource/quicksand/700.css';
import '@fontsource/poppins/600.css';
import {useCallback,useEffect,useLayoutEffect,useRef,useState,type PointerEvent,type KeyboardEvent} from 'react';
import {FIELD_INFO,FONTS,SOURCE,LINE_HEIGHT,defaultFields,fieldsFor,dateValues,type Field,type FieldKey,type FontKey,type Align} from '../server/certificate-fields.mjs';

type Template={id:string;title:string;category:string;assignment:string;active:boolean;preview_layout?:unknown};
const today=new Date().toISOString().slice(0,10);
const sampleDates=dateValues(today)!;
const samples:Record<FieldKey,string>={recipient:'Dr. Jane Wanjiku',membership:'PPPSK-0000-A-000/2026',certificate:'CERT-001/2026',year:sampleDates.year,issued:sampleDates.issued,expiry:sampleDates.expiry};

// Field template editor: background artwork with draggable, styled fields (5796 × 8197 px frame).
export function CertificateLayoutEditor({template,onBack,onSaved}:{template:Template;onBack:()=>void;onSaved:()=>void}){
 const [fields,setFields]=useState<Field[]>(()=>fieldsFor(template.preview_layout,template.assignment));
 const [selected,setSelected]=useState<FieldKey>('recipient'),[active,setActive]=useState(template.active),[busy,setBusy]=useState<null|'save'|'preview'|'artwork'>(null),[message,setMessage]=useState(''),[dirty,setDirty]=useState(false);
 const [bg,setBg]=useState<'loading'|'ok'|'error'>('loading'),[bgVersion,setBgVersion]=useState(0),[scale,setScale]=useState(0);
 const canvas=useRef<HTMLDivElement>(null),file=useRef<HTMLInputElement>(null),boxes=useRef<Partial<Record<FieldKey,HTMLDivElement|null>>>({});
 const drag=useRef<{id:FieldKey;dx:number;dy:number}|null>(null);
 const field=fields.find(f=>f.id===selected)!;

 function update(id:FieldKey,patch:Partial<Field>){setFields(prev=>prev.map(f=>f.id===id?{...f,...patch}:f));setDirty(true);}

 // Shrink text that is wider than its max width, like the PDF stamper does.
 const fit=useCallback(()=>{const el=canvas.current;if(!el)return;const k=el.clientWidth/SOURCE.width;setScale(k);
  for(const f of fields){const box=boxes.current[f.id];if(!box)continue;let size=f.size;box.style.fontSize=size*k+'px';
   const max=Math.min(f.maxWidth??Infinity,f.align==='center'?2*Math.min(f.x,SOURCE.width-f.x):f.align==='left'?SOURCE.width-f.x:f.x)*k;
   while(box.scrollWidth>max&&size>Math.max(f.size*0.35,20)){size-=2;box.style.fontSize=size*k+'px';}}},[fields]);
 useLayoutEffect(()=>{fit();},[fit]);
 useEffect(()=>{const el=canvas.current;if(!el)return;const ro=new ResizeObserver(()=>fit());ro.observe(el);document.fonts?.ready.then(fit);return()=>ro.disconnect();},[fit]);

 function pointerDown(e:PointerEvent<HTMLDivElement>,f:Field){
  e.preventDefault();setSelected(f.id);const el=canvas.current;if(!el)return;const r=el.getBoundingClientRect(),k=r.width/SOURCE.width;
  drag.current={id:f.id,dx:(e.clientX-r.left)/k-f.x,dy:(e.clientY-r.top)/k-f.y};e.currentTarget.setPointerCapture(e.pointerId);
 }
 function pointerMove(e:PointerEvent<HTMLDivElement>){
  const d=drag.current,el=canvas.current;if(!d||!el)return;const r=el.getBoundingClientRect(),k=r.width/SOURCE.width;
  update(d.id,{x:Math.round(Math.max(0,Math.min(SOURCE.width,(e.clientX-r.left)/k-d.dx))),y:Math.round(Math.max(0,Math.min(SOURCE.height,(e.clientY-r.top)/k-d.dy)))});
 }
 function nudge(e:KeyboardEvent<HTMLDivElement>,f:Field){const step=e.shiftKey?50:5;const m:Record<string,[number,number]>={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]};const v=m[e.key];if(!v)return;e.preventDefault();update(f.id,{x:Math.max(0,Math.min(SOURCE.width,f.x+v[0])),y:Math.max(0,Math.min(SOURCE.height,f.y+v[1]))});}

 async function save(){
  if(busy)return;setBusy('save');setMessage('');
  try{const r=await fetch('/api/admin/certificates/templates',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:template.id,title:template.title,active,preview_layout:{version:2,fields}})});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error??'Save failed');setDirty(false);setMessage('Template saved.');onSaved();}
  catch(e){setMessage(e instanceof Error?e.message:'Save failed');}finally{setBusy(null);}
 }
 async function preview(){
  if(busy)return;setBusy('preview');setMessage('');const win=window.open('','_blank');
  try{const r=await fetch('/api/admin/certificates/issue',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({mode:'preview',template:template.id,layout:{version:2,fields},recipient:samples.recipient,membership:samples.membership,certificate:samples.certificate,issued:today})});
   if(!r.ok){const d=await r.json().catch(()=>({}));throw Error(d.error??'Preview failed');}
   const url=URL.createObjectURL(await r.blob());if(win)win.location.href=url;else window.open(url,'_blank');setTimeout(()=>URL.revokeObjectURL(url),120000);}
  catch(e){win?.close();setMessage(e instanceof Error?e.message:'Preview failed');}finally{setBusy(null);}
 }
 async function replaceArtwork(f:File){
  if(!window.confirm('Replace the background for “'+template.title+'” with '+f.name+'?\n\nUse the blank background for this tier (wording printed, no member name or numbers). The previous file is kept in private storage.'))return;
  setBusy('artwork');setMessage('');
  try{const form=new FormData();form.set('replace',template.id);form.set('file',f);const r=await fetch('/api/admin/certificates/templates',{method:'POST',body:form});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error??'Upload failed');setBg('loading');setBgVersion(v=>v+1);setMessage('Background replaced. Check the field positions, then Save.');onSaved();}
  catch(e){setMessage(e instanceof Error?e.message:'Upload failed');}finally{setBusy(null);if(file.current)file.current.value='';}
 }
 function resetPositions(){if(!window.confirm('Reset all fields to the standard PPPSK positions and styles?'))return;setFields(defaultFields(template.assignment));setDirty(true);}
 function back(){if(dirty&&!window.confirm('Leave without saving your changes?'))return;onBack();}

 const bgUrl='/api/admin/certificates/templates?artwork='+encodeURIComponent(template.id)+'&v='+bgVersion;
 const pt=(px:number)=>Math.round(px*72/600*10)/10;
 return <section className="cfe">
  <div className="cfe-toolbar">
   <button type="button" className="cfe-back" onClick={back}>‹ Templates</button>
   <div className="cfe-title"><strong>{template.title}</strong><small>{template.category} · {template.assignment}</small></div>
   <label className="cfe-active">ACTIVE<button type="button" role="switch" aria-checked={active} className="cfe-switch" onClick={()=>{setActive(a=>!a);setDirty(true);}}><span/></button></label>
   <button type="button" className="cfe-btn" disabled={busy!==null} onClick={()=>void preview()}>{busy==='preview'?'Rendering…':'Preview PDF'}</button>
   <button type="button" className="cfe-btn cfe-primary" disabled={busy!==null} onClick={()=>void save()}>{busy==='save'?'Saving…':'Save'}</button>
  </div>
  {message&&<p role="status" className="ap-cert-message">{message}</p>}
  <div className="cfe-grid">
   <aside className="cfe-side">
    <p className="cfe-label">FIELDS</p>
    <ul className="cfe-fields">{fields.map(f=><li key={f.id} className={(f.id===selected?'on ':'')+(f.enabled?'':'off')}>
     <button type="button" role="switch" aria-checked={f.enabled} aria-label={'Show '+FIELD_INFO[f.id].label} className="cfe-switch sm" onClick={()=>update(f.id,{enabled:!f.enabled})}><span/></button>
     <button type="button" className="cfe-field-name" onClick={()=>setSelected(f.id)}>{FIELD_INFO[f.id].label}</button></li>)}</ul>
    <div className="cfe-props">
     <p className="cfe-label">{FIELD_INFO[field.id].label.toUpperCase()}</p>
     <p className="cfe-help">{FIELD_INFO[field.id].help}</p>
     <div className="cfe-row2"><label>X<input type="number" min={0} max={SOURCE.width} value={field.x} onChange={e=>update(field.id,{x:Math.max(0,Math.min(SOURCE.width,Math.round(Number(e.target.value)||0)))})}/></label><label>Y<input type="number" min={0} max={SOURCE.height} value={field.y} onChange={e=>update(field.id,{y:Math.max(0,Math.min(SOURCE.height,Math.round(Number(e.target.value)||0)))})}/></label></div>
     <label className="cfe-l">FONT<select value={field.font} onChange={e=>update(field.id,{font:e.target.value as FontKey})}>{(Object.keys(FONTS) as FontKey[]).map(k=><option key={k} value={k}>{FONTS[k].label}</option>)}</select></label>
     <div className="cfe-row2"><label className="cfe-l">SIZE (PX)<input type="number" min={20} max={1200} value={field.size} onChange={e=>update(field.id,{size:Math.max(20,Math.min(1200,Math.round(Number(e.target.value)||20)))})}/><small>{pt(field.size)}pt @ 600 DPI</small></label>
      <label className="cfe-l">COLOR<span className="cfe-color"><input type="color" value={field.color} onChange={e=>update(field.id,{color:e.target.value})}/><code>{field.color}</code></span></label></div>
     <p className="cfe-l">ALIGN</p>
     <div className="cfe-seg">{(['left','center','right'] as Align[]).map(a=><button type="button" key={a} aria-pressed={field.align===a} onClick={()=>update(field.id,{align:a})}>{a.toUpperCase()}</button>)}</div>
     <label className="cfe-l">MAX WIDTH (PX)<input type="number" min={100} max={SOURCE.width} placeholder="None" value={field.maxWidth??''} onChange={e=>{const v=e.target.value;update(field.id,{maxWidth:v===''?null:Math.max(100,Math.min(SOURCE.width,Math.round(Number(v)||100)))});}}/></label>
    </div>
    <div className="cfe-tools">
     <button type="button" className="cfe-link" onClick={resetPositions}>Reset to standard positions</button>
     <label className="cfe-link">Replace background (PDF)<input ref={file} type="file" accept=".pdf,application/pdf" hidden disabled={busy!==null} onChange={e=>{const f=e.target.files?.[0];if(f)void replaceArtwork(f);}}/></label>
    </div>
   </aside>
   <div className="cfe-main">
    {bg==='error'&&<p className="cfe-warn">The background image could not be read from this template’s PDF. Use “Replace background (PDF)” to upload the blank certificate background.</p>}
    <div className="cfe-canvas" ref={canvas} onPointerMove={pointerMove} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}>
     <img src={bgUrl} alt="" draggable={false} onLoad={()=>setBg('ok')} onError={()=>setBg('error')}/>
     {fields.filter(f=>f.enabled).map(f=><div key={f.id} ref={el=>{boxes.current[f.id]=el;}} tabIndex={0} role="button" aria-label={'Move '+FIELD_INFO[f.id].label}
      className={'cfe-box'+(f.id===selected?' sel':'')}
      style={{left:(f.x/SOURCE.width*100)+'%',top:(f.y/SOURCE.height*100)+'%',transform:f.align==='center'?'translateX(-50%)':f.align==='right'?'translateX(-100%)':undefined,fontFamily:FONTS[f.font].css,fontWeight:FONTS[f.font].weight,fontSize:f.size*scale+'px',lineHeight:LINE_HEIGHT,color:f.color,textAlign:f.align}}
      onPointerDown={e=>pointerDown(e,f)} onKeyDown={e=>nudge(e,f)} onFocus={()=>setSelected(f.id)}>{samples[f.id]}</div>)}
    </div>
    <div className="cfe-foot"><span>DRAG TO REPOSITION · CLICK TO SELECT</span><span>{scale?'1 : '+(1/scale).toFixed(1):''} · {SOURCE.width} × {SOURCE.height} px</span></div>
   </div>
  </div>
 </section>;
}
