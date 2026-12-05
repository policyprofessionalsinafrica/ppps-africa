import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {PDFDocument,PDFName,PDFRawStream,rgb,degrees} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import {elements,GOLD,PAGE,cleanDesignText} from './certificate-design.mjs';
import {fitToFont} from './certificate-issue-pdf.mjs';

// Renders the PPPSK HTML certificate design onto the template's blank artwork (page 1).
// Layout follows browser rules: line boxes of size × line-height, glyphs centred in them using
// hhea metrics, kerning from the font, letter-spacing after every character, lines centred.

const fontFiles={
 cinzel700:['cinzel','cinzel-latin-700-normal.woff'],
 quicksand400:['quicksand','quicksand-latin-400-normal.woff'],
 quicksand700:['quicksand','quicksand-latin-700-normal.woff'],
 poppins600:['poppins','poppins-latin-600-normal.woff'],
};
let fontCache;
function loadFontBytes(){
 fontCache??=Promise.all(Object.entries(fontFiles).map(async([id,[pkg,file]])=>[id,await readFile(path.join(process.cwd(),'node_modules','@fontsource',pkg,'files',file))])).then(Object.fromEntries);
 return fontCache;
}

function hex(c){const n=parseInt(c.slice(1),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];}
function goldAt(t){
 t=Math.max(0,Math.min(1,t));
 for(let i=1;i<GOLD.length;i++){const [o1,c1]=GOLD[i-1],[o2,c2]=GOLD[i];if(t<=o2){const k=(t-o1)/(o2-o1||1),a=hex(c1),b=hex(c2);return rgb(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k);}}
 const l=hex(GOLD[GOLD.length-1][1]);return rgb(l[0],l[1],l[2]);
}

/** Lays out one run: returns clusters with x offsets (units) and total width incl. letter-spacing. */
function shape(F,text,size,ls){
 const run=F.fk.layout(text);const scale=size/F.fk.unitsPerEm;
 const out=[];let x=0;
 run.glyphs.forEach((g,i)=>{
  const chars=String.fromCodePoint(...(g.codePoints.length?g.codePoints:[32]));
  const adv=run.positions[i].xAdvance*scale;
  out.push({chars,x:x+run.positions[i].xOffset*scale,adv});
  x+=adv+ls*[...chars].length;
 });
 return {clusters:out,width:x};
}

/**
 * @param {Uint8Array|ArrayBuffer} artwork blank template PDF
 * @param {{design:string,text:Record<string,string>}} design saved template design
 * @param {{recipient:string,membership:string,certificate:string}} values member values
 * @param {{preview?:boolean,title?:string,tier?:string}} options
 */
export async function renderDesignCertificate(artwork,design,values,{preview=false,title='Membership certificate',tier=''}={}){
 const text=cleanDesignText(design?.text,tier);
 const doc=await PDFDocument.load(artwork,{updateMetadata:false});
 doc.registerFontkit(fontkit);
 const bytes=await loadFontBytes();
 const fonts={};
 for(const [id,b] of Object.entries(bytes)){
  const fk=fontkit.create(b);
  fonts[id]={pdf:await doc.embedFont(b,{subset:true}),fk,has:cp=>cp===32||fk.hasGlyphForCodePoint(cp)};
 }
 const page=doc.getPage(0);
 const {width:W,height:H}=page.getSize();
 const u=W/PAGE.width;                       // points per design unit
 const warnings=new Set();
 const fit=(s,F,key)=>{const r=fitToFont(s,F.has);if(r.changed&&key)warnings.add(key);return r.text;};

 // runs: [{text,font,size,color,ls}] → measured + drawn centred on cx
 function measure(runs){return runs.map(r=>({...r,shaped:shape(fonts[r.font],r.text,r.size,r.ls)}));}
 function drawLine(spec,runs,lineIndex){
  const m=measure(runs);const total=m.reduce((s,r)=>s+r.shaped.width,0);
  const base=fonts[spec.font].fk,lh=spec.size*spec.lh;
  const asc=base.ascent/base.unitsPerEm*spec.size,desc=-base.descent/base.unitsPerEm*spec.size;
  const baseline=spec.top+lineIndex*lh+(lh-(asc+desc))/2+asc;
  let x=spec.cx-total/2;const x0=x;
  for(const r of m){
   for(const c of r.shaped.clusters){
    if(c.chars.trim()){
     const color=r.color==='gold'?goldAt((x+c.x+c.adv/2-x0)/(total||1)):rgb(...hex(r.color));
     page.drawText(c.chars,{x:(x+c.x)*u,y:H-baseline*u,size:r.size*u,font:fonts[r.font].pdf,color});
    }
   }
   x+=r.shaped.width;
  }
  return total;
 }
 const simple=(id,str,key)=>{const s=elements[id];str.split('\n').forEach((line,i)=>{const t=fit(line,fonts[s.font],key);if(t)drawLine(s,[{text:t,font:s.font,size:s.size,color:s.color,ls:s.ls}],i);});};

 simple('org',text.org);
 simple('membership',text.membership);
 simple('certify',text.certify);

 // Name: shrink to fit like the editor (1-unit steps).
 {const s=elements.name;const t=fit(values.recipient??'',fonts[s.font],'recipient');
  let size=s.size;while(size>s.minSize&&shape(fonts[s.font],t,size,s.ls).width>s.maxWidth)size-=1;
  if(t)drawLine({...s,size},[{text:t,font:s.font,size,color:s.color,ls:s.ls}],0);}

 // Description: greedy word wrap at the editor's box width.
 {const s=elements.desc,F=fonts[s.font];const words=fit(text.desc,F).split(' ').filter(Boolean);
  const w=str=>shape(F,str,s.size,s.ls).width;const lines=[];let cur='';
  for(const word of words){const next=cur?cur+' '+word:word;if(cur&&w(next)>s.wrap){lines.push(cur);cur=word;}else cur=next;}
  if(cur)lines.push(cur);
  lines.forEach((l,i)=>drawLine(s,[{text:l,font:s.font,size:s.size,color:s.color,ls:s.ls}],i));}

 const labelled=(id,label,value,key)=>{const s=elements[id],v=s.value;
  const runs=[];const a=fit(label,fonts[s.font])+(/\s$/.test(label)?' ':'');if(a)runs.push({text:a,font:s.font,size:s.size,color:s.color,ls:s.ls});
  const b=fit(value??'',fonts[v.font],key);if(b)runs.push({text:b,font:v.font,size:v.size,color:v.color,ls:v.ls});
  if(runs.length)drawLine(s,runs,0);};
 labelled('mid',text.midLabel,values.membership,'membership');
 simple('sg',text.sg);simple('chair',text.chair);simple('chairSub',text.chairSub);
 labelled('certno',text.certLabel,values.certificate,'certificate');

 if(preview){
  const font=fonts.cinzel700.pdf;const mark='PREVIEW — NOT ISSUED';const size=W*0.075,w=font.widthOfTextAtSize(mark,size);const a=-30*Math.PI/180;
  page.drawText(mark,{x:W/2-Math.cos(a)*w/2,y:H/2-Math.sin(a)*w/2,size,font,color:rgb(0.65,0.17,0.17),opacity:0.28,rotate:degrees(-30)});
 }
 doc.setTitle(preview?title+' (preview)':title);
 doc.setProducer('PPPS Africa');doc.setCreator('PPPS Africa certificate service');
 return {pdf:Buffer.from(await doc.save()),warnings:[...warnings]};
}

/** Returns the largest JPEG image on page 1 of the artwork PDF (the blank background), or null. */
export async function artworkBackgroundJpeg(artwork){
 const doc=await PDFDocument.load(artwork,{updateMetadata:false});
 const page=doc.getPage(0);const res=page.node.Resources();const xo=res?.lookup(PDFName.of('XObject'));
 if(!xo)return null;let best=null;
 for(const [,ref] of xo.entries()){
  const obj=doc.context.lookup(ref);
  if(!(obj instanceof PDFRawStream))continue;
  const d=obj.dict;if(d.lookup(PDFName.of('Subtype'))!==PDFName.of('Image'))continue;
  const filter=d.lookup(PDFName.of('Filter'));const name=filter instanceof PDFName?filter:filter?.get?.(0);
  if(name!==PDFName.of('DCTDecode'))continue;
  const area=Number(d.lookup(PDFName.of('Width'))?.toString())*Number(d.lookup(PDFName.of('Height'))?.toString());
  if(!best||area>best.area)best={area,bytes:obj.contents};
 }
 return best?Buffer.from(best.bytes):null;
}
