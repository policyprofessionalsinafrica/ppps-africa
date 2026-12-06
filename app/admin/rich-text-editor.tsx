'use client';
import {useRef,useState} from 'react';
import {looksLikeHtml,plainToHtml} from '../server/rich-text';

const tools:{label:string;title:string;cmd:string;arg?:string}[]=[
 {label:'H2',title:'Heading',cmd:'formatBlock',arg:'h2'},{label:'H3',title:'Subheading',cmd:'formatBlock',arg:'h3'},{label:'¶',title:'Paragraph',cmd:'formatBlock',arg:'p'},
 {label:'B',title:'Bold',cmd:'bold'},{label:'I',title:'Italic',cmd:'italic'},{label:'• List',title:'Bullet list',cmd:'insertUnorderedList'},{label:'1. List',title:'Numbered list',cmd:'insertOrderedList'},{label:'Clear',title:'Clear formatting',cmd:'removeFormat'}];

export function RichTextEditor({name,defaultValue}:{name:string;defaultValue:string}){
 const initial=looksLikeHtml(defaultValue)?defaultValue:plainToHtml(defaultValue);
 const ref=useRef<HTMLDivElement>(null);const [html,setHtml]=useState(initial);
 const sync=()=>setHtml(ref.current?.innerHTML??'');
 const run=(cmd:string,arg?:string)=>{ref.current?.focus();document.execCommand(cmd,false,arg);sync();};
 const link=()=>{const url=window.prompt('Link address (https://…)');if(url&&/^(https?:\/\/|mailto:)/i.test(url))run('createLink',url);};
 return <div className="ppsk-rich">
  <div role="toolbar" aria-label="Formatting" className="ppsk-rich-bar" style={{display:'flex',gap:4,flexWrap:'wrap',marginBottom:6}}>
   {tools.map(t=><button key={t.label} type="button" className="ap-secondary" title={t.title} onMouseDown={e=>e.preventDefault()} onClick={()=>run(t.cmd,t.arg)}>{t.label}</button>)}
   <button type="button" className="ap-secondary" title="Link" onMouseDown={e=>e.preventDefault()} onClick={link}>Link</button>
  </div>
  <div ref={ref} contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label="Description" className="ppsk-rich-body" style={{minHeight:220,maxHeight:480,overflow:'auto',border:'1px solid var(--border,#ccc)',borderRadius:6,padding:'8px 12px',background:'#fff'}} onInput={sync} onBlur={sync} dangerouslySetInnerHTML={{__html:initial}}/>
  <input type="hidden" name={name} value={html}/>
 </div>;
}
