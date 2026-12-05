import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {PDFDocument,rgb,degrees} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';

// Stamps member details onto the template's approved artwork PDF (page 1).
// Field sizes come from the supplied 5796 × 8197 px (600 DPI) Graduate generator
// and scale with the artwork's actual page width.
const SOURCE_WIDTH_PX=5796;
const PX_TO_PT=72/600;
// size/min/max are in source pixels. Name is centred on its marker; the
// numbers start at their marker, right after the printed "Membership ID:" / "Cert No." labels.
export const fieldStyles={
 recipient:{size:250,min:120,maxWidth:4300,align:'center'},
 membership:{size:140,min:70,maxWidth:2100,align:'left'},
 certificate:{size:130,min:70,maxWidth:2100,align:'left'},
 year:{size:88,min:56,maxWidth:2100,align:'left'},
 issued:{size:88,min:56,maxWidth:2100,align:'left'},
 expiry:{size:88,min:56,maxWidth:2100,align:'left'}
};
const INK=rgb(0.067,0.067,0.067);
let fontBytes;
async function loadFont(){
 fontBytes??=readFile(path.join(process.cwd(),'node_modules','@fontsource','cinzel','files','cinzel-latin-700-normal.woff'));
 return fontBytes;
}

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

/**
 * @param {Uint8Array|ArrayBuffer} artwork template PDF bytes
 * @param {{id:string,enabled:boolean,x:number,y:number}[]} layout field positions in % of the page
 * @param {Partial<Record<string,string>>} values text per field id
 * @param {{preview?:boolean,title?:string}} options preview adds a "PREVIEW — NOT ISSUED" watermark
 */
export async function stampCertificate(artwork,layout,values,{preview=false,title='Membership certificate'}={}){
 const doc=await PDFDocument.load(artwork,{updateMetadata:false});
 doc.registerFontkit(fontkit);
 const bytes=await loadFont();
 const font=await doc.embedFont(bytes,{subset:true});
 const glyphs=fontkit.create(bytes);
 const hasGlyph=cp=>cp===32||glyphs.hasGlyphForCodePoint(cp);
 const page=doc.getPage(0);
 const {width,height}=page.getSize();
 const scale=width/(SOURCE_WIDTH_PX*PX_TO_PT);
 const pt=px=>px*PX_TO_PT*scale;
 const warnings=[];
 for(const field of layout){
  const style=fieldStyles[field.id];const raw=values[field.id];
  if(!field.enabled||!style||typeof raw!=='string'||!raw.trim())continue;
  const {text,changed}=fitToFont(raw,hasGlyph);
  if(changed)warnings.push(field.id);
  if(!text)continue;
  const cx=width*field.x/100,cy=height*(1-field.y/100);
  // Keep left-aligned numbers inside the page margin as well as their max width.
  const room=style.align==='center'?pt(style.maxWidth):Math.min(pt(style.maxWidth),width-cx-pt(150));
  let size=pt(style.size);
  while(size>pt(style.min)&&font.widthOfTextAtSize(text,size)>room)size-=pt(2);
  const textWidth=font.widthOfTextAtSize(text,size);
  // Vertically centre on the marker using cap height (Cinzel caps ≈ 0.7 em).
  const baseline=cy-size*0.35;
  const x=style.align==='center'?cx-textWidth/2:cx;
  page.drawText(text,{x,y:baseline,size,font,color:INK});
 }
 if(preview){
  const mark='PREVIEW — NOT ISSUED';const size=width*0.075,w=font.widthOfTextAtSize(mark,size);
  const angle=-30*Math.PI/180;
  page.drawText(mark,{x:width/2-Math.cos(angle)*w/2,y:height/2-Math.sin(angle)*w/2,size,font,color:rgb(0.65,0.17,0.17),opacity:0.28,rotate:degrees(-30)});
 }
 doc.setTitle(preview?title+' (preview)':title);
 doc.setProducer('PPPS Africa');doc.setCreator('PPPS Africa certificate service');
 return {pdf:Buffer.from(await doc.save()),warnings};
}
