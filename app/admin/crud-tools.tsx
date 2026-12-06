'use client';
import {useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import type {SaveResult} from './manage-actions';

export type CrudField={name:string;label:string;type?:'text'|'email'|'number'|'date'|'tel'|'select'|'textarea';value?:string|number|null;options?:{value:string;label:string}[];required?:boolean;max?:number;min?:number};

/** Inline Edit / Delete controls for one record. `save` and `remove` call server actions. */
export function RowTools({fields,save,remove,confirmDelete,canEdit=true,canDelete=true,extra}:{fields:CrudField[];save:(f:FormData)=>Promise<SaveResult>;remove?:()=>Promise<SaveResult>;confirmDelete?:string;canEdit?:boolean;canDelete?:boolean;extra?:React.ReactNode}){
 const router=useRouter();const [open,setOpen]=useState(false);const [pending,start]=useTransition();const [msg,setMsg]=useState('');
 function submit(f:FormData){start(async()=>{const x=await save(f);setMsg(x.ok?'':x.message);if(x.ok){setOpen(false);router.refresh();}});}
 function del(){if(!remove||!window.confirm(confirmDelete??'Delete this record? This cannot be undone.'))return;start(async()=>{const x=await remove();setMsg(x.ok?'':x.message);if(x.ok)router.refresh();});}
 return <div className="rt">
  <div className="rt-buttons">{canEdit&&<button type="button" className="ap-secondary" disabled={pending} aria-expanded={open} onClick={()=>{setOpen(!open);setMsg('');}}>{open?'Cancel':'Edit'}</button>}{extra}{canDelete&&remove&&<button type="button" className="ap-secondary rt-danger" disabled={pending} onClick={del}>Delete</button>}</div>
  {open&&<form className="rt-form" action={submit}>{fields.map(x=><label key={x.name}><span>{x.label}{x.required?' *':''}</span>
   {x.type==='select'?<select name={x.name} defaultValue={String(x.value??'')} required={x.required}>{(x.options??[]).map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>
   :x.type==='textarea'?<textarea name={x.name} defaultValue={String(x.value??'')} rows={4} maxLength={x.max} required={x.required}/>
   :<input name={x.name} type={x.type??'text'} defaultValue={x.value===null||x.value===undefined?'':String(x.value)} required={x.required} maxLength={x.max} min={x.min}/>}</label>)}
   <div className="rt-actions"><button className="ap-primary" disabled={pending}>{pending?'Saving…':'Save changes'}</button></div></form>}
  {msg&&<p role="alert" className="rt-msg">{msg}</p>}
 </div>;
}
