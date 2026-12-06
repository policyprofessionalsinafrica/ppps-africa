import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {PDFDocument,rgb,degrees} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import {SOURCE} from './certificate-fields.mjs';
import {GOLD,segments} from './certificate-layout.mjs';
import {fitToFont} from './certificate-issue-pdf.mjs';
import {builtinBackground} from './certificate-background.mjs';

// Draws a v3 layout (all wording as live text) on the built-in blank background, or on the
// template's own artwork PDF. Layout rules mirror the browser editor: line boxes of
// size × lineHeight with glyphs centred in them, letter-spacing after every glyph, lines aligned
// at x, optional word wrap at `wrap` px and shrink-to-fit at `maxWidth` px.

const fontFiles={cinzel700:['cinzel','cinzel-latin-700-normal.woff'],quicksand400:['quicksand','quicksand-latin-400-normal.woff'],quicksand700:['quicksand','quicksand-latin-700-normal.woff'],poppins600:['poppins','poppins-latin-600-normal.woff']};
let fontCache;
function fontBytes(){fontCache??=Promise.all(Object.entries(fontFiles).map(async([id,[pkg,file]])=>[id,await readFile(path.join(process.cwd(),'node_modules','@fontsource',pkg,'files',file))])).then(Object.fromEntries);return fontCache;}
const hex=c=>{const n=parseInt(String(c).slice(1),16);return Number.isFinite(n)?[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]:[0.07,0.07,0.07];};
function goldAt(t){t=Math.max(0,Math.min(1,t));for(let i=1;i<GOLD.length;i++){const [o1,c1]=GOLD[i-1],[o2,c2]=GOLD[i];if(t<=o2){const k=(t-o1)/(o2-o1||1),a=hex(c1),b=hex(c2);return rgb(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k);}}return rgb(...hex(GOLD[GOLD.length-1][1]));}

/**
 * @param {Uint8Array|ArrayBuffer|null} artwork template PDF bytes (only used when layout.background==='template')
 * @param {{elements:object[],background:string}} layout v3 layout
 * @param {Record<string,string>} values recipient, membership, certificate, tier, year, issued, expiry
 */
export async function renderLayoutCertificate(artwork,layout,values,{preview=false,title='Membership certificate',qr=null}={}){
 const doc=artwork&&layout.background==='template'?await PDFDocument.load(artwork,{updateMetadata:false}):await PDFDocument.create();
 doc.registerFontkit(fontkit);
 let page;
 if(artwork&&layout.background==='template')page=doc.getPage(0);
 else{page=doc.addPage([595.276,841.89]);const img=await doc.embedJpg(builtinBackground());page.drawImage(img,{x:0,y:0,width:595.276,height:841.89});}
 const {width:W,height:H}=page.getSize();
 const k=W/SOURCE.width;                                   // points per source pixel
 const bytes=await fontBytes();const fonts={};
 for(const [id,b] of Object.entries(bytes)){const fk=fontkit.create(b);fonts[id]={id,pdf:await doc.embedFont(b,{subset:true}),fk,has:cp=>cp===32||fk.hasGlyphForCodePoint(cp)};}
 const warnings=new Set();

 function shape(F,text,size,ls){
  const run=F.fk.layout(text),scale=size/F.fk.unitsPerEm,out=[];let x=0;
  run.glyphs.forEach((g,i)=>{const chars=String.fromCodePoint(...(g.codePoints.length?g.codePoints:[32]));const adv=run.positions[i].xAdvance*scale;out.push({chars,x:x+run.positions[i].xOffset*scale,adv});x+=adv+ls*[...chars].length;});
  return {clusters:out,width:x};
 }
 const widthOf=(F,t,size,ls)=>t?shape(F,t,size,ls).width:0;

 for(const el of layout.elements){
  if(!el.enabled)continue;
  const base=fonts[el.font];
  // Styled pieces: plain text in the element style, tokens in the value style (when set).
  const style=(token)=>token&&el.vfont?{F:fonts[el.vfont],scaleSize:el.vsize/el.size,color:el.vcolor}:{F:base,scaleSize:1,color:el.color};
  // Paragraphs → words, each word carrying its style.
  const paragraphs=el.text.split('\n').map(line=>{
   const words=[];let pendingSpace=false;
   for(const seg of segments(line)){
    const st=style(seg.token);
    const raw=seg.token?String(values[seg.token]??''):seg.text;
    if(seg.token&&!raw.trim()){continue;}
    const fit=fitToFont(raw,st.F.has);if(fit.changed)warnings.add(el.id);
    const lead=/^\s/.test(raw),trail=/\s$/.test(raw);
    const parts=fit.text.split(' ').filter(Boolean);
    parts.forEach((p,i)=>{words.push({text:p,st,space:words.length>0&&(i>0||pendingSpace||lead)});});
    pendingSpace=trail;
   }
   return words;
  });

  let size=el.size;
  const room=Math.min(el.maxWidth??Infinity,el.align==='center'?2*Math.min(el.x,SOURCE.width-el.x):el.align==='left'?SOURCE.width-el.x:el.x);
  const lineWidth=(words,s)=>{let w=0;words.forEach((wd,i)=>{const F=wd.st.F,sz=s*wd.st.scaleSize;if(i&&wd.space)w+=widthOf(F,' ',sz,el.spacing*s/el.size);w+=widthOf(F,wd.text,sz,el.spacing*s/el.size);});return w;};
  const layoutLines=s=>{
   const lines=[];
   for(const words of paragraphs){
    if(!el.wrap){lines.push(words);continue;}
    let cur=[];for(const wd of words){const next=[...cur,wd];if(cur.length&&lineWidth(next,s)>el.wrap){lines.push(cur);cur=[{...wd,space:false}];}else cur=next;}
    lines.push(cur);
   }
   return lines;
  };
  let lines=layoutLines(size);
  if(!el.wrap){const min=Math.max(el.size*0.35,20);while(size>min&&Math.max(0,...lines.map(l=>lineWidth(l,size)))>room){size-=2;lines=layoutLines(size);}}

  const lh=size*el.lineHeight,asc=base.fk.ascent/base.fk.unitsPerEm*size,desc=-base.fk.descent/base.fk.unitsPerEm*size;
  const ls=el.spacing*size/el.size;
  lines.forEach((words,li)=>{
   if(!words.length)return;
   const total=lineWidth(words,size);
   const baseline=el.y+li*lh+(lh-(asc+desc))/2+asc;
   let x=el.align==='center'?el.x-total/2:el.align==='right'?el.x-total:el.x;const x0=x;
   words.forEach((wd,i)=>{
    const F=wd.st.F,sz=size*wd.st.scaleSize;
    if(i&&wd.space)x+=widthOf(F,' ',sz,ls);
    const sh=shape(F,wd.text,sz,ls);
    if(wd.st.color==='gold'){
     for(const c of sh.clusters){if(c.chars.trim())page.drawText(c.chars,{x:(x+c.x)*k,y:H-baseline*k,size:sz*k,font:F.pdf,color:goldAt((x+c.x+c.adv/2-x0)/(total||1))});}
    }else{
     const color=rgb(...hex(wd.st.color));
     for(const c of sh.clusters){if(c.chars.trim())page.drawText(c.chars,{x:(x+c.x)*k,y:H-baseline*k,size:sz*k,font:F.pdf,color});}
    }
    x+=sh.width;
   });
  });
 }
 if(qr&&qr.png){
  // Verification QR: bottom-right on a white tile so it scans on any artwork.
  const img=await doc.embedPng(qr.png),size=48,x=W-size-30,y=26;
  page.drawRectangle({x:x-5,y:y-13,width:size+10,height:size+17,color:rgb(1,1,1),opacity:0.92});
  page.drawImage(img,{x,y,width:size,height:size});
  const cf=fonts.cinzel700.pdf,label=String(qr.serial||''),cs=5.5,cw=cf.widthOfTextAtSize(label,cs);
  page.drawText(label,{x:x+size/2-cw/2,y:y-8,size:cs,font:cf,color:rgb(0.2,0.2,0.2)});
 }
 if(preview){
  const mf=fonts.cinzel700.pdf;const mark='PREVIEW — NOT ISSUED';const size=W*0.075,w=mf.widthOfTextAtSize(mark,size),a=-30*Math.PI/180;
  page.drawText(mark,{x:W/2-Math.cos(a)*w/2,y:H/2-Math.sin(a)*w/2,size,font:mf,color:rgb(0.65,0.17,0.17),opacity:0.28,rotate:degrees(-30)});
 }
 doc.setTitle(preview?title+' (preview)':title);doc.setProducer('PPPS Africa');doc.setCreator('PPPS Africa certificate service');
 return {pdf:Buffer.from(await doc.save()),warnings:[...warnings]};
}
