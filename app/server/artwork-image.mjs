import {inflateSync} from 'node:zlib';
import {PDFDocument,PDFName,PDFRawStream,PDFArray,PDFNumber} from 'pdf-lib';
import sharp from 'sharp';

// Returns the largest image on page 1 of a template artwork PDF, as {type,bytes} (JPEG or PNG),
// so the editor can show it as the certificate background. Handles plain JPEG (DCTDecode),
// Flate-wrapped JPEG ([/FlateDecode /DCTDecode]) and Flate-compressed RGB/greyscale pixels.
function names(filter){if(!filter)return [];if(filter instanceof PDFName)return [filter.asString()];if(filter instanceof PDFArray)return filter.asArray().map(x=>x instanceof PDFName?x.asString():'');return [''];}
function num(d,key){const v=d.lookup(PDFName.of(key));return v instanceof PDFNumber?v.asNumber():Number(v?.toString());}
export async function artworkBackgroundImage(artwork){
 const doc=await PDFDocument.load(artwork,{updateMetadata:false});
 const xo=doc.getPage(0).node.Resources()?.lookup(PDFName.of('XObject'));
 if(!xo)return null;
 let best=null;
 for(const [,ref] of xo.entries()){
  const obj=doc.context.lookup(ref);
  if(!(obj instanceof PDFRawStream))continue;
  const d=obj.dict;if(d.lookup(PDFName.of('Subtype'))!==PDFName.of('Image'))continue;
  const w=num(d,'Width'),h=num(d,'Height');if(!(w>0&&h>0))continue;
  if(!best||w*h>best.w*best.h)best={w,h,d,obj};
 }
 if(!best)return null;
 const filters=names(best.d.lookup(PDFName.of('Filter')));
 let bytes=Buffer.from(best.obj.contents);
 for(const f of filters){
  if(f==='/FlateDecode'){bytes=inflateSync(bytes);continue;}
  if(f==='/DCTDecode')return {type:'image/jpeg',bytes};
  return null; // other encodings are not supported
 }
 // Raw pixels after Flate: 8-bit RGB or greyscale without predictor.
 const cs=best.d.lookup(PDFName.of('ColorSpace')),bpc=num(best.d,'BitsPerComponent');
 const channels=cs===PDFName.of('DeviceRGB')?3:cs===PDFName.of('DeviceGray')?1:0;
 if(!channels||bpc!==8||best.d.lookup(PDFName.of('DecodeParms'))||bytes.length!==best.w*best.h*channels)return null;
 return {type:'image/png',bytes:await sharp(bytes,{raw:{width:best.w,height:best.h,channels}}).png().toBuffer()};
}
