'use client';
import {useEffect,useRef,type RefObject} from 'react';
const PREFIX='ppps-draft:';
const MAX_AGE=14*24*60*60*1000;
// Never kept in the browser: files, secrets, identity numbers, honeypots and consent/declaration ticks.
const skip=(el:Element)=>{const n=(el as HTMLInputElement).name;return !n||/^(id_number|password|website|declare|consent|\$ACTION)/.test(n)||(el as HTMLInputElement).type==='file'||(el as HTMLInputElement).type==='password'||(el as HTMLInputElement).type==='hidden';};
export function clearFormDrafts(){try{Object.keys(localStorage).filter(k=>k.startsWith(PREFIX)).forEach(k=>localStorage.removeItem(k));}catch{}}
/** Saves typed answers on this device as the person types and puts them back after an accidental close or refresh. */
export function useFormDraft(form:RefObject<HTMLFormElement|null>,key:string,enabled:boolean,step?:number,setStep?:(n:number)=>void){
 const stepRef=useRef(step);stepRef.current=step;
 useEffect(()=>{
  const f=form.current;if(!f||!enabled)return;
  const storeKey=PREFIX+key;
  const setNative=(el:HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement,v:string)=>{const proto=el instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:el instanceof HTMLSelectElement?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value')?.set?.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));};
  try{
   const raw=localStorage.getItem(storeKey);
   if(raw){const d=JSON.parse(raw) as {t:number;step?:number;f:Record<string,string[]>};
    if(Date.now()-d.t>MAX_AGE)localStorage.removeItem(storeKey);
    else{
     for(const [name,vals] of Object.entries(d.f)){
      const els=Array.from(f.elements).filter(e=>(e as HTMLInputElement).name===name&&!skip(e)) as (HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement)[];
      for(const el of els){
       if(el instanceof HTMLInputElement&&(el.type==='checkbox'||el.type==='radio')){const want=vals.includes(el.value);if(el.checked!==want)el.click();}
       else if(vals[0]!==undefined&&el.value!==vals[0])setNative(el,vals[0]);
      }
     }
     if(setStep&&typeof d.step==='number'&&d.step>0)setStep(d.step);
    }
   }
  }catch{}
  let timer:number|undefined;
  const save=()=>{window.clearTimeout(timer);timer=window.setTimeout(()=>{try{
   const out:Record<string,string[]>={};
   for(const e of Array.from(f.elements)){if(skip(e))continue;const el=e as HTMLInputElement;
    if(el.type==='checkbox'||el.type==='radio'){if(el.checked)(out[el.name]??=[]).push(el.value);}
    else if(el.value!=='')(out[el.name]??=[]).push(el.value);}
   if(Object.keys(out).length)localStorage.setItem(storeKey,JSON.stringify({t:Date.now(),step:stepRef.current,f:out}));else localStorage.removeItem(storeKey);
  }catch{}},400);};
  f.addEventListener('input',save);f.addEventListener('change',save);
  return()=>{window.clearTimeout(timer);f.removeEventListener('input',save);f.removeEventListener('change',save);};
 },[form,key,enabled]);// eslint-disable-line react-hooks/exhaustive-deps
 // keep the saved step current when only the step changes
 useEffect(()=>{if(!enabled)return;try{const k=PREFIX+key;const raw=localStorage.getItem(k);if(raw){const d=JSON.parse(raw);d.step=step;localStorage.setItem(k,JSON.stringify(d));}}catch{}},[step,enabled,key]);
}
