'use client';
import '@fontsource/cinzel/700.css';
import '@fontsource/quicksand/400.css';
import '@fontsource/quicksand/700.css';
import '@fontsource/poppins/600.css';
import {useCallback,useEffect,useLayoutEffect,useRef,useState,type CSSProperties,type PointerEvent,type KeyboardEvent} from 'react';
import {SOURCE,FONTS,dateValues,type FontKey,type Align} from '../server/certificate-fields.mjs';
import {ELEMENT_INFO,GOLD,TOKENS,TOKEN_IDS,layoutFor,defaultLayout,sampleValues,segments,tierWording,validateText,type CertElement,type CertLayout,type ElementId,type TokenKey} from '../server/certificate-layout.mjs';

type Template={id:string;title:string;category:string;assignment:string;active:boolean;preview_layout?:unknown};
const today=new Date().toISOString().slice(0,10);
const gold='linear-gradient(90deg,'+GOLD.map(([o,c])=>c+' '+o*100+'%').join(',')+')';
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const clean=(t:string)=>t.replace(/ /g,' ').replace(/\r/g,'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').replace(/\n+$/,'').split('\n').slice(0,6).join('\n').slice(0,400);

// Click-to-edit certificate template editor: every line of wording is live text that can be typed
// over directly, dragged, or styled from the side panel (5796 × 8197 px frame).
export function CertificateLayoutEditor({template,onBack,onSaved}:{template:Template;onBack:()=>void;onSaved:()=>void}){
 const [layout,setLayout]=useState<CertLayout>(()=>layoutFor(template.preview_layout));
 const [selected,setSelected]=useState<ElementId>('recipient'),[editing,setEditing]=useState<ElementId|null>(null),[active,setActive]=useState(template.active),[busy,setBusy]=useState<null|'save'|'preview'|'artwork'>(null),[message,setMessage]=useState(''),[dirty,setDirty]=useState(false);
 const [bg,setBg]=useState<'loading'|'ok'|'error'>('loading'),[bgVersion,setBgVersion]=useState(0),[scale,setScale]=useState(0),[pdf,setPdf]=useState<string|null>(null);
 const canvas=useRef<HTMLDivElement>(null),file=useRef<HTMLInputElement>(null),boxes=useRef<Partial<Record<ElementId,HTMLDivElement|null>>>({});
 const drag=useRef<{id:ElementId;dx:number;dy:number;sx:number;sy:number;moved:boolean}|null>(null);
 const samples=sampleValues(tierWording(template.assignment));const dv=dateValues(today)!;samples.year=dv.year;samples.issued=dv.issued;samples.expiry=dv.expiry;
 const el=layout.elements.find(e=>e.id===selected)!;
 const hasTokens=segments(el.text).some(s=>s.token);

 function update(id:ElementId,patch:Partial<CertElement>){setLayout(p=>({...p,elements:p.elements.map(e=>e.id===id?{...e,...patch}:e)}));setDirty(true);}
 const num=(v:string,min:number,max:number,d=0)=>clamp(Math.round((Number(v)||d)*100)/100,min,max);

 // Shrink single-line text wider than its max width (same rule as the PDF).
 const fit=useCallback(()=>{const c=canvas.current;if(!c)return;const k=c.clientWidth/SOURCE.width;setScale(k);
  for(const e of layout.elements){const box=boxes.current[e.id];if(!box||editing===e.id)continue;let size=e.size;box.style.fontSize=size*k+'px';if(e.wrap)continue;
   const max=Math.min(e.maxWidth??Infinity,e.align==='center'?2*Math.min(e.x,SOURCE.width-e.x):e.align==='left'?SOURCE.width-e.x:e.x)*k;
   while(box.scrollWidth>max&&size>Math.max(e.size*0.35,20)){size-=2;box.style.fontSize=size*k+'px';}}},[layout,editing]);
 useLayoutEffect(()=>{fit();},[fit]);
 useEffect(()=>{const c=canvas.current;if(!c)return;const ro=new ResizeObserver(()=>fit());ro.observe(c);document.fonts?.ready.then(fit);return()=>ro.disconnect();},[fit]);
 useEffect(()=>{if(!editing)return;const box=boxes.current[editing];if(!box)return;box.textContent=layout.elements.find(e=>e.id===editing)!.text;box.focus();
  const r=document.createRange();r.selectNodeContents(box);r.collapse(false);const s=getSelection();s?.removeAllRanges();s?.addRange(r);
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[editing]);
 useEffect(()=>()=>{if(pdf)URL.revokeObjectURL(pdf);},[pdf]);

 function pointerDown(e:PointerEvent<HTMLDivElement>,item:CertElement){
  if(editing===item.id)return;e.preventDefault();setSelected(item.id);setEditing(null);const c=canvas.current;if(!c)return;const r=c.getBoundingClientRect(),k=r.width/SOURCE.width;
  drag.current={id:item.id,dx:(e.clientX-r.left)/k-item.x,dy:(e.clientY-r.top)/k-item.y,sx:e.clientX,sy:e.clientY,moved:false};e.currentTarget.setPointerCapture(e.pointerId);
 }
 function pointerMove(e:PointerEvent<HTMLDivElement>){
  const d=drag.current,c=canvas.current;if(!d||!c)return;if(!d.moved&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<5)return;d.moved=true;
  const r=c.getBoundingClientRect(),k=r.width/SOURCE.width;
  update(d.id,{x:Math.round(clamp((e.clientX-r.left)/k-d.dx,0,SOURCE.width)),y:Math.round(clamp((e.clientY-r.top)/k-d.dy,0,SOURCE.height))});
 }
 function pointerUp(){const d=drag.current;drag.current=null;if(d&&!d.moved)setEditing(d.id);}
 function keyDown(e:KeyboardEvent<HTMLDivElement>,item:CertElement){
  if(editing===item.id){if(e.key==='Escape'){e.preventDefault();(e.currentTarget as HTMLElement).blur();}return;}
  if(e.key==='Enter'){e.preventDefault();setEditing(item.id);return;}
  const step=e.shiftKey?50:5;const m:Record<string,[number,number]>={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]};const v=m[e.key];if(!v)return;e.preventDefault();
  update(item.id,{x:clamp(item.x+v[0],0,SOURCE.width),y:clamp(item.y+v[1],0,SOURCE.height)});
 }
 function finishEdit(box:HTMLDivElement,id:ElementId){const text=clean(box.innerText);setEditing(null);if(text!==layout.elements.find(e=>e.id===id)!.text)update(id,{text});}

 async function save(){
  if(busy)return;setBusy('save');setMessage('');
  try{const r=await fetch('/api/admin/certificates/templates',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:template.id,title:template.title,active,preview_layout:layout})});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error??'Save failed');setDirty(false);setMessage('Template saved.');onSaved();}
  catch(e){setMessage(e instanceof Error?e.message:'Save failed');}finally{setBusy(null);}
 }
 async function preview(){
  if(busy)return;setBusy('preview');setMessage('');
  try{const r=await fetch('/api/admin/certificates/issue',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({mode:'preview',template:template.id,layout,recipient:samples.recipient,membership:samples.membership,certificate:samples.certificate,issued:today})});
   if(!r.ok){const d=await r.json().catch(()=>({}));throw Error(d.error??'Preview failed');}
   const url=URL.createObjectURL(new Blob([await r.arrayBuffer()],{type:'application/pdf'}));setPdf(url);}
  catch(e){setMessage(e instanceof Error?e.message:'Preview failed');}finally{setBusy(null);}
 }
 async function replaceArtwork(f:File){
  if(!window.confirm('Replace the uploaded background for “'+template.title+'” with '+f.name+'?\n\nUse a blank background (no printed wording, name or numbers). The previous file is kept in private storage.'))return;
  setBusy('artwork');setMessage('');
  try{const form=new FormData();form.set('replace',template.id);form.set('file',f);const r=await fetch('/api/admin/certificates/templates',{method:'POST',body:form});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error??'Upload failed');setLayout(p=>({...p,background:'template'}));setDirty(true);setBg('loading');setBgVersion(v=>v+1);setMessage('Background replaced and selected. Check the text, then Save.');onSaved();}
  catch(e){setMessage(e instanceof Error?e.message:'Upload failed');}finally{setBusy(null);if(file.current)file.current.value='';}
 }
 function resetAll(){if(!window.confirm('Reset all wording and positions to the standard PPPSK certificate?'))return;setLayout(defaultLayout());setBg('loading');setDirty(true);}
 function resetOne(){const d=defaultLayout().elements.find(e=>e.id===selected)!;update(selected,d);}
 function back(){if(dirty&&!window.confirm('Leave without saving your changes?'))return;onBack();}
 function addToken(t:TokenKey){update(selected,{text:clean(el.text+(el.text&&!/\s$/.test(el.text)?' ':'')+'{'+t+'}')});}
 function setBackground(b:'builtin'|'template'){setLayout(p=>({...p,background:b}));setBg('loading');setDirty(true);}

 const bgUrl=layout.background==='builtin'?'/api/admin/certificates/templates?background=builtin':'/api/admin/certificates/templates?artwork='+encodeURIComponent(template.id)+'&v='+bgVersion;
 const pt=(px:number)=>Math.round(px*72/600*10)/10;
 const valueStyle=el.vfont!==null;

 function content(e:CertElement):React.ReactNode{
  return segments(e.text).map((s,i)=>{
   if(!s.token)return <span key={i}>{s.text}</span>;
   const own=e.vfont!==null&&e.vsize!==null&&e.vcolor!==null;
   const st:CSSProperties=own?{fontFamily:FONTS[e.vfont!].css,fontWeight:FONTS[e.vfont!].weight,fontSize:(e.vsize!/e.size)+'em',color:e.color==='gold'?undefined:e.vcolor!}:{};
   return <span key={i} style={st}>{samples[s.token]}</span>;
  });
 }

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
    <p className="cfe-label">TEXT ON CERTIFICATE</p>
    <ul className="cfe-fields">{layout.elements.map(e=><li key={e.id} className={(e.id===selected?'on ':'')+(e.enabled?'':'off')}>
     <button type="button" role="switch" aria-checked={e.enabled} aria-label={'Show '+ELEMENT_INFO[e.id].label} className="cfe-switch sm" onClick={()=>update(e.id,{enabled:!e.enabled})}><span/></button>
     <button type="button" className="cfe-field-name" onClick={()=>setSelected(e.id)}>{ELEMENT_INFO[e.id].label}</button></li>)}</ul>
    <div className="cfe-props">
     <p className="cfe-label">{ELEMENT_INFO[el.id].label.toUpperCase()}</p>
     <label className="cfe-l">TEXT<textarea className="cfe-text" rows={el.text.includes('\n')||el.text.length>40?4:2} value={el.text} maxLength={400} onChange={e=>{if(validateText(e.target.value))update(el.id,{text:e.target.value});}}/></label>
     <div className="cfe-tokens">{TOKEN_IDS.map(t=><button type="button" key={t} title={'Insert '+TOKENS[t].label} onClick={()=>addToken(t)}>+ {TOKENS[t].label}</button>)}</div>
     <div className="cfe-row2"><label>X<input type="number" min={0} max={SOURCE.width} value={el.x} onChange={e=>update(el.id,{x:num(e.target.value,0,SOURCE.width)})}/></label><label>Y<input type="number" min={0} max={SOURCE.height} value={el.y} onChange={e=>update(el.id,{y:num(e.target.value,0,SOURCE.height)})}/></label></div>
     <label className="cfe-l">FONT<select value={el.font} onChange={e=>update(el.id,{font:e.target.value as FontKey})}>{(Object.keys(FONTS) as FontKey[]).map(k=><option key={k} value={k}>{FONTS[k].label}</option>)}</select></label>
     <div className="cfe-row2"><label className="cfe-l">SIZE (PX)<input type="number" min={20} max={1200} value={el.size} onChange={e=>update(el.id,{size:num(e.target.value,20,1200,20)})}/><small>{pt(el.size)}pt @ 600 DPI</small></label>
      <label className="cfe-l">COLOR<span className="cfe-color"><input type="color" value={el.color==='gold'?'#d79a2a':el.color} disabled={el.color==='gold'} onChange={e=>update(el.id,{color:e.target.value})}/><code>{el.color}</code></span></label></div>
     <label className="cfe-check"><input type="checkbox" checked={el.color==='gold'} onChange={e=>update(el.id,{color:e.target.checked?'gold':'#0d0d0d'})}/>Gold gradient</label>
     <p className="cfe-l">ALIGN</p>
     <div className="cfe-seg">{(['left','center','right'] as Align[]).map(a=><button type="button" key={a} aria-pressed={el.align===a} onClick={()=>update(el.id,{align:a})}>{a.toUpperCase()}</button>)}</div>
     <div className="cfe-row2"><label className="cfe-l">MAX WIDTH (PX)<input type="number" min={100} max={SOURCE.width} placeholder="None" value={el.maxWidth??''} onChange={e=>{const v=e.target.value;update(el.id,{maxWidth:v===''?null:num(v,100,SOURCE.width,100)});}}/></label>
      <label className="cfe-l">WRAP AT (PX)<input type="number" min={200} max={SOURCE.width} placeholder="No wrap" value={el.wrap??''} onChange={e=>{const v=e.target.value;update(el.id,{wrap:v===''?null:num(v,200,SOURCE.width,200)});}}/></label></div>
     <div className="cfe-row2"><label className="cfe-l">LINE HEIGHT<input type="number" step={0.05} min={0.8} max={2.5} value={el.lineHeight} onChange={e=>update(el.id,{lineHeight:num(e.target.value,0.8,2.5,1.2)})}/></label>
      <label className="cfe-l">LETTER SPACE<input type="number" step={1} min={-60} max={200} value={el.spacing} onChange={e=>update(el.id,{spacing:num(e.target.value,-60,200)})}/></label></div>
     {hasTokens&&<>
      <label className="cfe-check"><input type="checkbox" checked={valueStyle} onChange={e=>update(el.id,e.target.checked?{vfont:'cinzel700',vsize:el.size,vcolor:'#0d0d0d'}:{vfont:null,vsize:null,vcolor:null})}/>Style inserted values differently</label>
      {valueStyle&&<><label className="cfe-l">VALUE FONT<select value={el.vfont!} onChange={e=>update(el.id,{vfont:e.target.value as FontKey})}>{(Object.keys(FONTS) as FontKey[]).map(k=><option key={k} value={k}>{FONTS[k].label}</option>)}</select></label>
       <div className="cfe-row2"><label className="cfe-l">VALUE SIZE<input type="number" min={20} max={1200} value={el.vsize!} onChange={e=>update(el.id,{vsize:num(e.target.value,20,1200,20)})}/></label>
        <label className="cfe-l">VALUE COLOR<span className="cfe-color"><input type="color" value={el.vcolor!} onChange={e=>update(el.id,{vcolor:e.target.value})}/><code>{el.vcolor}</code></span></label></div></>}
     </>}
     <button type="button" className="cfe-link" onClick={resetOne}>Reset this text</button>
    </div>
    <div className="cfe-tools">
     <p className="cfe-l">BACKGROUND</p>
     <div className="cfe-seg two"><button type="button" aria-pressed={layout.background==='builtin'} onClick={()=>setBackground('builtin')}>BUILT-IN</button><button type="button" aria-pressed={layout.background==='template'} onClick={()=>setBackground('template')}>UPLOADED PDF</button></div>
     <button type="button" className="cfe-link" onClick={resetAll}>Reset to standard certificate</button>
     <label className="cfe-link">Replace uploaded background (PDF)<input ref={file} type="file" accept=".pdf,application/pdf" hidden disabled={busy!==null} onChange={e=>{const f=e.target.files?.[0];if(f)void replaceArtwork(f);}}/></label>
    </div>
   </aside>
   <div className="cfe-main">
    {bg==='error'&&<p className="cfe-warn">The background could not be shown. {layout.background==='template'?'Switch to the built-in background, or use “Replace uploaded background (PDF)” with a blank background.':'Reload the page and try again.'}</p>}
    <div className="cfe-canvas" ref={canvas} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={()=>{drag.current=null;}}>
     <img src={bgUrl} alt="" draggable={false} onLoad={()=>setBg('ok')} onError={()=>setBg('error')}/>
     {layout.elements.filter(e=>e.enabled).map(e=>{const isEditing=editing===e.id;
      return <div key={e.id+(isEditing?'-edit':'')} ref={n=>{boxes.current[e.id]=n;}} tabIndex={0} role="textbox" aria-label={'Edit '+ELEMENT_INFO[e.id].label}
       contentEditable={isEditing?('plaintext-only' as unknown as boolean):false} suppressContentEditableWarning spellCheck={false}
       className={'cfe-box'+(e.id===selected?' sel':'')+(isEditing?' editing':'')}
       style={{left:(e.x/SOURCE.width*100)+'%',top:(e.y/SOURCE.height*100)+'%',transform:e.align==='center'?'translateX(-50%)':e.align==='right'?'translateX(-100%)':undefined,fontFamily:FONTS[e.font].css,fontWeight:FONTS[e.font].weight,fontSize:e.size*scale+'px',lineHeight:e.lineHeight,letterSpacing:(e.spacing/e.size)+'em',textAlign:e.align,whiteSpace:e.wrap?'pre-wrap':'pre',width:e.wrap?e.wrap*scale+'px':undefined,
        ...(e.color==='gold'&&!isEditing?{backgroundImage:gold,WebkitBackgroundClip:'text',backgroundClip:'text',color:'transparent',WebkitTextFillColor:'transparent'}:{color:e.color==='gold'?'#d79a2a':e.color})}}
       onPointerDown={ev=>pointerDown(ev,e)} onKeyDown={ev=>keyDown(ev,e)} onFocus={()=>setSelected(e.id)}
       onBlur={isEditing?ev=>finishEdit(ev.currentTarget,e.id):undefined}
       onInput={isEditing?ev=>{update(e.id,{text:clean((ev.currentTarget as HTMLDivElement).innerText)});}:undefined}>{isEditing?null:content(e)}</div>;})}
    </div>
    <div className="cfe-foot"><span>CLICK TEXT TO TYPE · DRAG TO MOVE · ARROW KEYS TO NUDGE</span><span>{scale?'1 : '+(1/scale).toFixed(1):''} · {SOURCE.width} × {SOURCE.height} px</span></div>
   </div>
  </div>
  {pdf&&<div className="cfe-modal" role="dialog" aria-modal="true" aria-label="Certificate preview">
   <div className="cfe-modal-bar"><strong>Certificate preview</strong><span>sample member data · not issued</span>
    <a className="cfe-btn" href={pdf} target="_blank" rel="noopener noreferrer">Open in new tab</a><a className="cfe-btn" href={pdf} download="certificate-preview.pdf">Download PDF</a>
    <button type="button" className="cfe-btn cfe-primary" onClick={()=>setPdf(null)}>Close</button></div>
   <iframe title="Certificate preview" src={pdf+'#toolbar=0&navpanes=0&view=Fit'}/>
  </div>}
 </section>;
}
