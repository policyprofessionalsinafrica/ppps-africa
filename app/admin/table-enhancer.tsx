'use client';
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';

/** Gives every hand-built admin table the same labelled-card layout on phones: copies each header into data-label and opts the table into the stacked style. */
export function TableEnhancer(){
 const path=usePathname();
 useEffect(()=>{
  const root=document.getElementById('admin-content');if(!root)return;
  const run=()=>{root.querySelectorAll<HTMLTableElement>('table.ap-invoice-table:not(.ap-stack-table)').forEach(t=>{
   const heads=Array.from(t.querySelectorAll('thead th')).map(h=>(h.textContent??'').trim());if(!heads.length)return;
   t.querySelectorAll('tbody tr').forEach(tr=>Array.from(tr.children).forEach((c,i)=>{if(c.tagName==='TD'&&!c.hasAttribute('data-label'))c.setAttribute('data-label',heads[i]||'');}));
   t.classList.add('ap-stack-table');});};
  run();const obs=new MutationObserver(run);obs.observe(root,{childList:true,subtree:true});return()=>obs.disconnect();
 },[path]);
 return null;
}
