'use client';
import {useState} from 'react';
import Link from 'next/link';
import {CoreIcon} from './coreui-icon';

type Menu=readonly [string,readonly (readonly [string,string])[]];
export function DesktopMenus({menus}:{menus:readonly Menu[]}){
 const [open,setOpen]=useState<string|null>(null);
 return <nav className="ref-menu" aria-label="Main navigation"><Link href="/">Home</Link>{menus.map(([title,items],i)=>{
  const id='desktop-menu-'+i;
  return <div className="ref-hover-group" key={title} onPointerEnter={e=>{if(e.pointerType==='mouse')setOpen(title);}} onPointerLeave={e=>{if(e.pointerType==='mouse'&&!e.currentTarget.contains(document.activeElement))setOpen(current=>current===title?null:current);}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(current=>current===title?null:current);}} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();setOpen(null);e.currentTarget.querySelector('button')?.focus();}}}>
   <button type="button" aria-expanded={open===title} aria-controls={id} onClick={()=>setOpen(current=>current===title?null:title)}>{title}<CoreIcon name="chevron" size={13}/></button>
   <div className="ref-menu-list" id={id} hidden={open!==title}>{items.map(([label,href])=><Link key={label} href={href} onClick={()=>setOpen(null)}>{label}</Link>)}</div>
  </div>;
 })}</nav>;
}
