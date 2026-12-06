'use client';
import {useEffect,useRef} from 'react';
declare global{interface Window{turnstile?:{render:(el:HTMLElement,o:Record<string,unknown>)=>string;remove:(id:string)=>void}}}
const SITE_KEY=process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
let loading:Promise<void>|null=null;
const load=()=>loading??=new Promise<void>(res=>{if(window.turnstile)return res();const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.async=true;s.onload=()=>res();s.onerror=()=>res();document.head.appendChild(s);});
/** Renders a Turnstile challenge inside the enclosing <form> (adds the hidden cf-turnstile-response field). Pass `resetKey` to get a fresh token after each submission. */
export function TurnstileWidget({resetKey}:{resetKey?:unknown}){
 const box=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  if(!SITE_KEY||!box.current)return;let id:string|undefined,dead=false;const el=box.current;
  void load().then(()=>{if(!dead&&window.turnstile)id=window.turnstile.render(el,{sitekey:SITE_KEY,theme:'light'});});
  return()=>{dead=true;if(id&&window.turnstile)window.turnstile.remove(id);};
 },[resetKey]);
 return SITE_KEY?<div ref={box} className="ts-widget" style={{margin:'.6rem 0',minHeight:65}}/>:null;
}
