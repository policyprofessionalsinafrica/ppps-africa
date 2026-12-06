import {PDFDocument,PDFName,PDFNumber,PDFRawStream} from 'pdf-lib';
import sharp from 'sharp';
// Shrinks uploaded files while keeping them visually sharp. Anything unexpected falls back to the untouched original.
const MAX_SIDE=1800;           // longest side of embedded scans, in pixels (about 150 dpi on A4)
const JPEG_QUALITY=78;         // mozjpeg at 78 is visually indistinguishable on documents at a fraction of the size
const MIN_IMAGE_BYTES=40*1024; // leave small images alone
const num=(v:unknown)=>v instanceof PDFNumber?v.asNumber():NaN;

/** Re-encodes the JPEG images inside a PDF (scans and photos) and rewrites the file with compressed object streams. */
export async function compressPdf(input:ArrayBuffer|Uint8Array):Promise<Uint8Array<ArrayBuffer>>{
 const original=new Uint8Array(input instanceof Uint8Array?input:new Uint8Array(input));
 try{
  const doc=await PDFDocument.load(original,{updateMetadata:false});
  let changed=false;
  for(const [ref,obj] of doc.context.enumerateIndirectObjects()){
   if(!(obj instanceof PDFRawStream))continue;
   const d=obj.dict;
   if(d.get(PDFName.of('Subtype'))!==PDFName.of('Image')||d.get(PDFName.of('Filter'))!==PDFName.of('DCTDecode'))continue;
   if(d.get(PDFName.of('ImageMask'))||num(d.get(PDFName.of('BitsPerComponent')))!==8)continue;
   const cs=d.get(PDFName.of('ColorSpace')),channels=cs===PDFName.of('DeviceRGB')?3:cs===PDFName.of('DeviceGray')?1:0;
   if(!channels||obj.contents.length<MIN_IMAGE_BYTES)continue;
   try{
    const meta=await sharp(obj.contents,{failOn:'none'}).metadata();
    if(meta.channels!==channels||!meta.width||!meta.height)continue;
    const scale=Math.min(1,MAX_SIDE/Math.max(meta.width,meta.height));
    const w=Math.max(1,Math.round(meta.width*scale)),h=Math.max(1,Math.round(meta.height*scale));
    const out=await sharp(obj.contents,{failOn:'none'}).resize(w,h,{fit:'fill',kernel:'lanczos3'}).jpeg({quality:JPEG_QUALITY,mozjpeg:true,chromaSubsampling:'4:2:0'}).toBuffer();
    if(out.length>obj.contents.length*0.9)continue;
    const nd=d.clone();nd.set(PDFName.of('Width'),PDFNumber.of(w));nd.set(PDFName.of('Height'),PDFNumber.of(h));nd.set(PDFName.of('Length'),PDFNumber.of(out.length));nd.delete(PDFName.of('DecodeParms'));
    doc.context.assign(ref,PDFRawStream.of(nd,new Uint8Array(out)));changed=true;
   }catch{/* keep this image as is */}
  }
  const saved=await doc.save({useObjectStreams:true,addDefaultPage:false});
  return (changed||saved.length<original.length*0.97)&&saved.length<original.length?new Uint8Array(saved):original;
 }catch{return original;}
}

/** Photos: WebP at quality 82, longest side 2000px. Returns null when the image cannot be processed. */
export async function compressPhoto(input:ArrayBuffer|Uint8Array):Promise<Uint8Array<ArrayBuffer>|null>{
 try{return new Uint8Array(await sharp(input instanceof Uint8Array?input:new Uint8Array(input),{failOn:'none'}).rotate().resize({width:2000,height:2000,fit:'inside',withoutEnlargement:true})  .webp({quality:82,effort:5}).toBuffer());}catch{return null;}
}
