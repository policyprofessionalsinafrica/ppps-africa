import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {PDFDocument,rgb,degrees} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import {SOURCE,LINE_HEIGHT,fromLegacy} from './certificate-fields.mjs';

const INK=rgb(0.067,0.067,0.067);

// Cinzel (latin subset) renders lowercase as small capitals, matching the approved certificate.
// Characters it cannot draw are transliterated (é → e) or dropped, and reported back.
export function fitToFont(value,hasGlyph){
 const cleaned=String(value).replace(/[‘’ʼ]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-').replace(/\s+/g,' ').trim();
 let out='';
 for(const ch of cleaned){
  if(hasGlyph(ch.codePointAt(0))){out+=ch;continue;}
  const base=ch.normalize('NFKD').replace(/[̀-ͯ]/g,'');
  out+=[...base].filter(c=>hasGlyph(c.codePointAt(0))).join('');
 }
 return {text:out,changed:out!==cleaned};
}

const fontFiles={cinzel700:['cinzel','cinzel-latin-700-normal.woff'],quicksand400:['quicksand','quicksand-latin-400-normal.woff'],quicksand700:['quicksand','quicksand-latin-700-normal.woff'],poppins600:['poppins','poppins-latin-600-normal.woff']};
const fontCache={};
function fontFile(id){const [pkg,file]=fontFiles[id]??fontFiles.cinzel700;return fontCache[id]??=readFile(path.join(process.cwd(),'node_modules','@fontsource',pkg,'files',file));}
function hexColor(c){const n=parseInt(String(c).slice(1),16);return Number.isFinite(n)?rgb((n>>16&255)/255,(n>>8&255)/255,(n&255)/255):INK;}

/**
 * Stamps member details onto the template's artwork PDF (page 1).
 * @param {Uint8Array|ArrayBuffer} artwork template PDF bytes
 * @param {object[]} layout v2 fields (px in the 5796 × 8197 frame, with font/size/colour/align) or legacy % markers
 * @param {Partial<Record<string,string>>} values text per field id
 * @param {{preview?:boolean,title?:string}} options preview adds a "PREVIEW — NOT ISSUED" watermark
 */
export async function stampCertificate(artwork,layout,values,{preview=false,title='Membership certificate'}={}){
 const fields=layout.every(f=>'font' in f)?layout:fromLegacy(layout);
 const doc=await PDFDocument.load(artwork,{updateMetadata:false});
 doc.registerFontkit(fontkit);
 const page=doc.getPage(0);
 const {width,height}=page.getSize();
 const k=width/SOURCE.width;                   // points per source pixel
 const fonts={};
 async function font(id){if(!fonts[id]){const bytes=await fontFile(id);const fk=fontkit.create(bytes);fonts[id]={pdf:await doc.embedFont(bytes,{subset:true}),fk,has:cp=>cp===32||fk.hasGlyphForCodePoint(cp)};}return fonts[id];}
 const warnings=[];
 for(const field of fields){
  const raw=values[field.id];
  if(!field.enabled||typeof raw!=='string'||!raw.trim())continue;
  const F=await font(field.font);
  const {text,changed}=fitToFont(raw,F.has);
  if(changed)warnings.push(field.id);
  if(!text)continue;
  const upm=F.fk.unitsPerEm;
  const widthAt=s=>{const run=F.fk.layout(text);return run.positions.reduce((a,p)=>a+p.xAdvance,0)/upm*s;};
  const anchor=field.x*k;
  // Keep text inside its max width and inside the page.
  const room=Math.min(field.maxWidth?field.maxWidth*k:Infinity,field.align==='center'?2*Math.min(anchor,width-anchor):field.align==='left'?width-anchor-6:anchor-6);
  let size=field.size*k;const min=Math.max(field.size*0.35,20)*k;
  while(size>min&&widthAt(size)>room)size-=k*2;
  const w=widthAt(size),asc=F.fk.ascent/upm*size,desc=-F.fk.descent/upm*size,lh=LINE_HEIGHT*size;
  const baseline=field.y*k+(lh-(asc+desc))/2+asc;
  let x=field.align==='center'?anchor-w/2:field.align==='right'?anchor-w:anchor;
  const color=hexColor(field.color);
  const run=F.fk.layout(text);const scale=size/upm;
  run.glyphs.forEach((g,i)=>{const chars=String.fromCodePoint(...(g.codePoints.length?g.codePoints:[32]));if(chars.trim())page.drawText(chars,{x:x+run.positions[i].xOffset*scale,y:height-baseline,size,font:F.pdf,color});x+=run.positions[i].xAdvance*scale;});
 }
 if(preview){
  const mf=(await font('cinzel700')).pdf;
  const mark='PREVIEW — NOT ISSUED';const size=width*0.075,w=mf.widthOfTextAtSize(mark,size);
  const angle=-30*Math.PI/180;
  page.drawText(mark,{x:width/2-Math.cos(angle)*w/2,y:height/2-Math.sin(angle)*w/2,size,font:mf,color:rgb(0.65,0.17,0.17),opacity:0.28,rotate:degrees(-30)});
 }
 doc.setTitle(preview?title+' (preview)':title);
 doc.setProducer('PPPS Africa');doc.setCreator('PPPS Africa certificate service');
 return {pdf:Buffer.from(await doc.save()),warnings};
}
