export type CalendarRow={title:string;slug:string|null;pillar:string;mode:string;starts_on:string;ends_on:string;venue:string;fee_kes:number|null;fee_usd:number|null};
export const pillars=['Professional Certification Programmes','Executive Seminars','Professional Workshops','Policy Simulation Laboratory','Executive Education Programmes','Masterclass Series','Executive Fellowship','Conferences, Forums & Policy Dialogues'];
export const modes:[string,string][]=[['all','All Modes'],['physical','Physical Training'],['residential','Residential'],['virtual','Virtual'],['hybrid','Hybrid']];
const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sept','Oct','Nov','Dec'];
const parts=(d:string)=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(d);return m?{y:+m[1],m:+m[2]-1,d:+m[3]}:null;};
/** "7 Dec – 18 Dec 2026"; when the months differ the year is repeated: "25 Oct 2027 – 5 Nov 2027". */
export function dateRange(from:string,to:string){const a=parts(from),b=parts(to);if(!a||!b)return from;const left=a.d+' '+months[a.m],right=b.d+' '+months[b.m];
 return a.y===b.y&&a.m===b.m?left+' – '+right+' '+b.y:left+' '+a.y+' – '+right+' '+b.y;}
export function quarterKey(from:string){const a=parts(from);return a?a.y+'-Q'+(Math.floor(a.m/3)+1):'';}
export function quarterLabel(key:string){const m=/^(\d{4})-Q([1-4])$/.exec(key);if(!m)return key;const q=+m[2];const span=['Jan – Mar','Apr – Jun','Jul – Sep','Oct – Dec'][q-1];return 'Q'+q+' '+m[1]+' · '+span;}
export function feeText(kes:number|null,usd:number|null){if(kes==null&&usd==null)return 'Contact us';const f=(n:number)=>n.toLocaleString('en-US');return 'From '+(kes!=null?'Ksh '+f(kes):'')+(kes!=null&&usd!=null?' / ':'')+(usd!=null?'US$'+f(usd):'');}
export function matchesMode(mode:string,filter:string){return filter==='all'||mode.toLowerCase().includes(filter);}
/** Sessions grouped by quarter, in date order. */
export function groupByQuarter(rows:CalendarRow[]){const sorted=[...rows].sort((x,y)=>x.starts_on.localeCompare(y.starts_on)||x.title.localeCompare(y.title));const out:{key:string;label:string;rows:CalendarRow[]}[]=[];for(const r of sorted){const k=quarterKey(r.starts_on);let g=out[out.length-1];if(!g||g.key!==k){g={key:k,label:quarterLabel(k),rows:[]};out.push(g);}g.rows.push(r);}return out;}
