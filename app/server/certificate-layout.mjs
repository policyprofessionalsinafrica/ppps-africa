// Certificate template layout (v3): every line of wording is a text element with its own position,
// font, size, colour, alignment and width. Positions and sizes are in pixels of the 5796 × 8197 px
// (600 DPI, A4-proportioned) certificate frame. y is the top of the first line box; x is the left
// edge, centre or right edge of the text depending on align. The admin editor (CSS) and the PDF
// renderer follow the same rules, so what you see is what is printed.
import {SOURCE,FONTS} from './certificate-fields.mjs';

export const VERSION=3;
export const GOLD=[[0,'#f6d76b'],[0.28,'#f0c64c'],[0.5,'#d79a2a'],[0.6,'#c98620'],[0.78,'#e3aa31'],[1,'#efbd3f']];
export const TOKENS={
 recipient:{label:'Recipient name',sample:'Dr. Jane Wanjiku'},
 membership:{label:'Membership number',sample:'PPPSK-0000-A-000/2026'},
 certificate:{label:'Certificate number',sample:'CERT-001/2026'},
 tier:{label:'Membership tier',sample:'an Associate Member'},
 year:{label:'Issue year',sample:'2026'},
 issued:{label:'Issue date',sample:'27 November 2026'},
 expiry:{label:'Expiry date',sample:'27 November 2027'},
};
export const TOKEN_IDS=Object.keys(TOKENS);
export const ELEMENT_IDS=['org','membership','certify','recipient','desc','mid','sg','chair','chairSub','certno','year','issued','expiry'];
export const ELEMENT_INFO={
 org:{label:'Society name'},membership:{label:'MEMBERSHIP heading'},certify:{label:'“This is to certify that”'},recipient:{label:'Recipient name'},
 desc:{label:'Description'},mid:{label:'Membership ID line'},sg:{label:'Secretary General'},chair:{label:'Chairman'},chairSub:{label:'Chairman — committee'},
 certno:{label:'Cert No. line'},year:{label:'Issue year'},issued:{label:'Issue date'},expiry:{label:'Expiry date'},
};
const ALIGNS=['left','center','right'];
const control=/[\u0000-\u0009\u000b-\u001f\u007f]/;
const MAX_TEXT=400,MAX_LINES=6;

const C=SOURCE.width/924;                       // px per unit of the original 924 × 1308 HTML design
const px=u=>Math.round(u*C);

/** The PPPSK certificate wording and positions (from the approved HTML generator). */
export function defaultElements(){
 const dark={color:'#2f2f2f',font:'quicksand400',maxWidth:null,wrap:null,lineHeight:1.2,spacing:0,vfont:null,vsize:null,vcolor:null,enabled:true,align:'center'};
 const value={vfont:'cinzel700',vcolor:'#0d0d0d'};
 return [
  {...dark,id:'org',text:'PUBLIC POLICY PROFESSIONALS\nSOCIETY OF KENYA - PPPSK',x:px(540),y:px(331),size:px(20.5),lineHeight:1.27,spacing:1,color:'#2b2b2b'},
  {...dark,id:'membership',text:'MEMBERSHIP',x:px(540),y:px(411),size:px(64),lineHeight:1.15,spacing:-3,font:'poppins600',color:'gold'},
  {...dark,id:'certify',text:'This is to certify that',x:px(540),y:px(632),size:px(22)},
  {...dark,id:'recipient',text:'{recipient}',x:px(548),y:px(693),size:px(48),spacing:2,font:'cinzel700',color:'#0d0d0d',maxWidth:4400},
  {...dark,id:'desc',text:"is {tier} of the Society and subscribes to the Society's Professional Standards and Code of Conduct.",x:px(540),y:px(801),size:px(20.5),lineHeight:1.27,wrap:px(562)},
  {...dark,id:'mid',text:'Membership ID.: {membership}',x:px(611),y:px(906),size:px(23),color:'#2a2a2a',...value,vsize:px(22),spacing:0},
  {...dark,id:'sg',text:'Secretary General',x:px(315),y:px(1112),size:px(22.5),font:'quicksand700',color:'#2a2a2a'},
  {...dark,id:'chair',text:'Chairman,',x:px(762),y:px(1112),size:px(22.5),font:'quicksand700',color:'#2a2a2a'},
  {...dark,id:'chairSub',text:'Membership & Quality\nAssurance Committee',x:px(762),y:px(1139),size:px(16.5),lineHeight:1.27},
  {...dark,id:'certno',text:'Cert No.: {certificate}',x:px(571),y:px(1231),size:px(19.5),color:'#2a2a2a',...value,vsize:px(19.5)},
  {...dark,id:'year',enabled:false,text:'{year}',x:4950,y:700,size:110,font:'cinzel700',color:'#0d0d0d'},
  {...dark,id:'issued',enabled:false,text:'Issued: {issued}',x:1600,y:7980,size:95,align:'left',color:'#2a2a2a'},
  {...dark,id:'expiry',enabled:false,text:'Expires: {expiry}',x:4200,y:7980,size:95,align:'left',color:'#2a2a2a'},
 ];
}
export function defaultLayout(){return {version:VERSION,background:'builtin',elements:defaultElements()};}

const KEYS=['id','enabled','text','x','y','size','font','color','align','maxWidth','wrap','lineHeight','spacing','vfont','vsize','vcolor'];
const num=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
export function validateText(t){return typeof t==='string'&&t.length<=MAX_TEXT&&!control.test(t)&&t.split('\n').length<=MAX_LINES;}
export function validateElement(e){
 if(!e||typeof e!=='object'||Array.isArray(e))return false;
 if(!Object.keys(e).every(k=>KEYS.includes(k))||KEYS.some(k=>!(k in e)))return false;
 const valueStyle=e.vfont===null&&e.vsize===null&&e.vcolor===null||Object.hasOwn(FONTS,e.vfont)&&num(e.vsize,20,1200)&&hex(e.vcolor);
 return ELEMENT_IDS.includes(e.id)&&typeof e.enabled==='boolean'&&validateText(e.text)&&num(e.x,0,SOURCE.width)&&num(e.y,0,SOURCE.height)&&num(e.size,20,1200)
  &&Object.hasOwn(FONTS,e.font)&&(e.color==='gold'||hex(e.color))&&ALIGNS.includes(e.align)&&(e.maxWidth===null||num(e.maxWidth,100,SOURCE.width))
  &&(e.wrap===null||num(e.wrap,200,SOURCE.width))&&num(e.lineHeight,0.8,2.5)&&num(e.spacing,-60,200)&&Boolean(valueStyle);
}
/** Stored form: {version:3, background:'builtin'|'template', elements:[13 elements]}. */
export function validateLayoutV3(v){
 return Boolean(v&&typeof v==='object'&&!Array.isArray(v)&&v.version===VERSION&&Object.keys(v).every(k=>k==='version'||k==='background'||k==='elements')
  &&(v.background==='builtin'||v.background==='template')&&Array.isArray(v.elements)&&v.elements.length===ELEMENT_IDS.length
  &&new Set(v.elements.map(e=>e?.id)).size===ELEMENT_IDS.length&&v.elements.every(validateElement));
}
export function isLayoutV3(v){return validateLayoutV3(v);}

/** Layout to edit/render for a template: saved v3 as is, otherwise the standard PPPSK layout. */
export function layoutFor(stored){return validateLayoutV3(stored)?{version:VERSION,background:stored.background,elements:stored.elements.map(e=>({...e}))}:defaultLayout();}

/** Splits "Membership ID.: {membership}" into plain and token segments. */
export function segments(text){
 const out=[];const re=/\{(recipient|membership|certificate|tier|year|issued|expiry)\}/g;let last=0,m;
 while((m=re.exec(text))){if(m.index>last)out.push({token:null,text:text.slice(last,m.index)});out.push({token:m[1],text:m[0]});last=m.index+m[0].length;}
 if(last<text.length)out.push({token:null,text:text.slice(last)});
 return out;
}
/** Sample values used by the editor and previews. */
export function sampleValues(tierWordingText){return Object.fromEntries(TOKEN_IDS.map(k=>[k,k==='tier'&&tierWordingText?tierWordingText:TOKENS[k].sample]));}

export function tierWording(tier){
 const t=String(tier??'').trim().replace(/\s+member$/i,'');
 if(!t)return 'a Member';
 const name=t.charAt(0).toUpperCase()+t.slice(1).toLowerCase();
 return (/^[aeiou]/i.test(name)?'an ':'a ')+name+' Member';
}
