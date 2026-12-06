'use client';
import {useState} from 'react';
import Link from 'next/link';
import {pillars,modes,groupByQuarter,dateRange,feeText,matchesMode,type CalendarRow} from './calendar-format';

export function CalendarView({rows}:{rows:CalendarRow[]}){
 const [pillar,setPillar]=useState('all'),[mode,setMode]=useState('all');
 const shown=rows.filter(r=>(pillar==='all'||r.pillar===pillar)&&matchesMode(r.mode,mode));
 const groups=groupByQuarter(shown);
 const chip=(on:boolean,label:string,set:()=>void,count?:number)=><button type="button" key={label} className={'tc-chip'+(on?' tc-chip-on':'')} aria-pressed={on} onClick={set}>{label}{count!==undefined&&<b>{count}</b>}</button>;
 return <div className="tc">
  <div className="tc-filters" role="group" aria-label="Filter by pillar">{chip(pillar==='all','All Pillars',()=>setPillar('all'))}{pillars.filter(p=>rows.some(r=>r.pillar===p)).map(p=>chip(pillar===p,p,()=>setPillar(p)))}</div>
  <div className="tc-filters" role="group" aria-label="Filter by mode">{modes.map(([k,t])=>chip(mode===k,t,()=>setMode(k)))}</div>
  <p className="tc-count" role="status">{shown.length} session{shown.length===1?'':'s'}</p>
  {groups.length?groups.map(g=><section key={g.key} className="tc-group"><h2>{g.label}</h2>
   <div className="tc-table-wrap"><table className="tc-table"><thead><tr><th>Programme</th><th>Dates</th><th>Venue</th><th>Mode</th><th>Fee</th><th><span className="tc-sr">Details</span></th></tr></thead><tbody>
    {g.rows.map(r=><tr key={r.title+r.starts_on}><td data-label="Programme"><strong>{r.title}</strong></td><td data-label="Dates">{dateRange(r.starts_on,r.ends_on)}</td><td data-label="Venue">{r.venue}</td><td data-label="Mode">{r.mode}</td><td data-label="Fee">{feeText(r.fee_kes,r.fee_usd)}</td><td data-label="">{r.slug?<Link href={'/academy/programmes/'+r.slug}>View →</Link>:null}</td></tr>)}
   </tbody></table></div></section>)
   :<div className="tc-empty" role="status"><h2>No sessions match</h2><p>Try another pillar or mode.</p></div>}
 </div>;
}
