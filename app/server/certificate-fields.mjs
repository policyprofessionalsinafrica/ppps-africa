// Field-based certificate template layout (v2). Positions and sizes are in source pixels of the
// 5796 × 8197 px (600 DPI, A4-proportioned) certificate frame. y is the top of the text line box
// (line-height 1.2); x is the left edge, centre or right edge depending on align.
// The same rules are used by the admin editor (CSS) and the PDF stamper, so they match.

export const SOURCE={width:5796,height:8197};
export const LINE_HEIGHT=1.2;
export const FIELD_IDS=['recipient','membership','certificate','year','issued','expiry'];
export const FIELD_INFO={
 recipient:{label:'Recipient name',help:'Full name of the certificate recipient.'},
 membership:{label:'Membership number',help:'Membership ID printed after “Membership ID”.'},
 certificate:{label:'Certificate number',help:'Unique certificate serial, printed after “Cert No.”.'},
 year:{label:'Issue year',help:'Year the certificate was issued.'},
 issued:{label:'Issue date',help:'Date the certificate was issued.'},
 expiry:{label:'Expiry date',help:'Date the certificate expires (one year after issue).'},
};
export const FONTS={
 cinzel700:{label:'Cinzel Bold',css:'"Cinzel", serif',weight:700},
 quicksand400:{label:'Quicksand',css:'"Quicksand", sans-serif',weight:400},
 quicksand700:{label:'Quicksand Bold',css:'"Quicksand", sans-serif',weight:700},
 poppins600:{label:'Poppins SemiBold',css:'"Poppins", sans-serif',weight:600},
};
const ALIGNS=['left','center','right'];

function tierKey(tier){const t=String(tier??'').toLowerCase();return t.startsWith('assoc')?'associate':t.startsWith('grad')?'graduate':t.startsWith('prof')?'professional':'other';}

/** Defaults fitted to the PPPSK certificate backgrounds (labels printed, values blank). */
export function defaultFields(tier){
 const idX=tierKey(tier)==='associate'?3394:3457;
 const base={font:'cinzel700',color:'#0d0d0d'};
 return [
  {id:'recipient',enabled:true,x:3437,y:4347,size:300,align:'center',maxWidth:4400,...base},
  {id:'membership',enabled:true,x:idX,y:5702,size:150,align:'left',maxWidth:null,...base},
  {id:'certificate',enabled:true,x:3425,y:7741,size:115,align:'left',maxWidth:null,...base},
  {id:'year',enabled:false,x:4950,y:700,size:110,align:'center',maxWidth:null,...base},
  {id:'issued',enabled:false,x:1600,y:7980,size:95,align:'left',maxWidth:null,font:'quicksand400',color:'#2a2a2a'},
  {id:'expiry',enabled:false,x:4200,y:7980,size:95,align:'left',maxWidth:null,font:'quicksand400',color:'#2a2a2a'},
 ];
}

export function validateField(f){
 if(!f||typeof f!=='object'||Array.isArray(f))return false;
 const keys=['id','enabled','x','y','size','font','color','align','maxWidth'];
 if(!Object.keys(f).every(k=>keys.includes(k))||keys.some(k=>!(k in f)))return false;
 const num=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
 return FIELD_IDS.includes(f.id)&&typeof f.enabled==='boolean'&&num(f.x,0,SOURCE.width)&&num(f.y,0,SOURCE.height)&&num(f.size,20,1200)
  &&Object.hasOwn(FONTS,f.font)&&typeof f.color==='string'&&/^#[0-9a-f]{6}$/i.test(f.color)&&ALIGNS.includes(f.align)
  &&(f.maxWidth===null||num(f.maxWidth,100,SOURCE.width));
}
/** Stored form: {version:2, fields:[six fields]}. */
export function validateFieldLayout(v){
 return Boolean(v&&typeof v==='object'&&!Array.isArray(v)&&v.version===2&&Object.keys(v).every(k=>k==='version'||k==='fields')
  &&Array.isArray(v.fields)&&v.fields.length===FIELD_IDS.length&&new Set(v.fields.map(f=>f?.id)).size===FIELD_IDS.length&&v.fields.every(validateField));
}

// Older layouts stored % positions with the field vertically centred on its marker (Cinzel, fixed sizes).
const legacySize={recipient:250,membership:140,certificate:130,year:88,issued:88,expiry:88};
export function fromLegacy(list){
 return FIELD_IDS.map(id=>{const f=list.find(x=>x.id===id);const size=legacySize[id];
  const cx=Math.round(f.x/100*SOURCE.width),cy=f.y/100*SOURCE.height;
  return {id,enabled:f.enabled,x:cx,y:Math.max(0,Math.round(cy-1.252*size)),size,font:'cinzel700',color:'#111111',align:id==='recipient'?'center':'left',maxWidth:id==='recipient'?4300:null};});
}
function isLegacy(v){return Array.isArray(v)&&v.length===FIELD_IDS.length&&v.every(f=>f&&FIELD_IDS.includes(f.id)&&typeof f.enabled==='boolean'&&Number.isFinite(f.x)&&Number.isFinite(f.y));}

/** Layout to use for a template: saved v2 → as is; saved legacy → converted; otherwise defaults. */
export function fieldsFor(stored,tier){
 if(validateFieldLayout(stored))return stored.fields.map(f=>({...f}));
 if(isLegacy(stored))return fromLegacy(stored);
 return defaultFields(tier);
}
export function hasSavedFields(stored){return validateFieldLayout(stored)||isLegacy(stored);}

/** "27 November 2026" style dates (UTC). */
export function longDate(d){return d.getUTCDate()+' '+['January','February','March','April','May','June','July','August','September','October','November','December'][d.getUTCMonth()]+' '+d.getUTCFullYear();}
/** Issue year / issue date / expiry (one year later) from an ISO date (YYYY-MM-DD). */
export function dateValues(iso){
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso??''));if(!m)return null;
 const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));if(d.getUTCMonth()!==+m[2]-1)return null;
 const e=new Date(Date.UTC(+m[1]+1,+m[2]-1,+m[3]));if(e.getUTCMonth()!==+m[2]-1)e.setUTCDate(0);
 return {year:String(d.getUTCFullYear()),issued:longDate(d),expiry:longDate(e)};
}
