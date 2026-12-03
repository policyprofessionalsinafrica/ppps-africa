import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import sharp from 'sharp';

const prefix='/ppps-reference/';
const raster=/\.(?:png|jpe?g|webp)$/i;
export async function createImageOptimizer(entries,target){
 const output=path.join(target,'optimized');
 fs.mkdirSync(output,{recursive:true});
 const jobs=new Map(),used=new Map();
 let originalBytes=0,optimizedBytes=0,variants=0;
 const digest=(bytes)=>createHash('sha256').update(bytes).digest('hex').slice(0,24);
 function source(url){
   if(!url.startsWith(prefix))return null;
   const rel=decodeURIComponent(url.slice(prefix.length).split(/[?#]/)[0]);
   if(!raster.test(rel)||!entries.has(rel))return null;
   return {rel,buffer:entries.get(rel)};
 }
 async function get(url,width){
   const s=source(url);if(!s)return null;
   const id=digest(s.buffer);
   if(!used.has(id)){used.set(id,s.buffer.length);originalBytes+=s.buffer.length}
   const key=id+'-'+width;
   if(!jobs.has(key))jobs.set(key,(async()=>{
     const meta=await sharp(s.buffer).metadata();
     if(!meta.width||!meta.height)return null;
     const wanted=Math.min(meta.width,width);
     const {data,info}=await sharp(s.buffer).rotate().resize({width:wanted,withoutEnlargement:true}).webp({quality:84,effort:4}).toBuffer({resolveWithObject:true});
     // Very small original images can be cheaper without recompression.
     if(data.length>=s.buffer.length&&wanted===meta.width)return {url,width:meta.width,height:meta.height,optimized:false};
     const file=digest(data)+'.webp',dest=path.join(output,file);
     if(!fs.existsSync(dest)){fs.writeFileSync(dest,data);optimizedBytes+=data.length;variants++}
     return {url:prefix+'optimized/'+file,width:info.width,height:info.height,optimized:true};
   })());
   return jobs.get(key);
 }
 const attr=(tag,name)=>tag.match(new RegExp('\\s'+name+'\\s*=\\s*(["\\\'])([\\s\\S]*?)\\1','i'))?.[2];
 const unset=(tag,name)=>tag.replace(new RegExp('\\s'+name+'\\s*=\\s*(?:"[^"]*"|\\\'[^\\\']*\\\'|[^\\s>]+)','gi'),'');
 const put=(tag,name,value)=>unset(tag,name).replace(/\s*\/?>$/, ' '+name+'="'+String(value).replace(/"/g,'&quot;')+'">');
 async function transform(html,route){
   const imgs=[...html.matchAll(/<img\b[^>]*>/gi)];
   const replacements=new Map();
   for(const m of imgs){
     const tag=m[0],url=attr(tag,'src');
     if(!url||!source(url))continue;
     const w=Number(attr(tag,'width'))||0,h=Number(attr(tag,'height'))||0;
     const logo=/pppsklogo/i.test(url);
     const requested=w>0?Math.min(1600,Math.max(96,w*2)):1440;
     const best=await get(url,requested);
     if(!best)continue;
     let result=put(tag,'src',best.url);
     result=put(result,'decoding','async');
     const above=logo&&(w===70||(/\/$/.test(route)&&w===260));
     result=put(result,'loading',above?'eager':'lazy');
     if(above&&w===260)result=put(result,'fetchpriority','high');
     // Keep fixed image dimensions, and supply intrinsic dimensions only if absent.
     if(!w&&!h){result=put(put(result,'width',best.width),'height',best.height)}
     if(!w&&best.width>=480){
       const small=await get(url,480),medium=await get(url,960);
       const options=[small,medium,best].filter(Boolean).filter((v,i,all)=>all.findIndex(x=>x.width===v.width)===i).sort((a,b)=>a.width-b.width);
       if(options.length>1){result=put(result,'srcset',options.map(v=>v.url+' '+v.width+'w').join(', '));result=put(result,'sizes','(max-width: 767px) 100vw, 50vw')}
     }
     replacements.set(tag,result);
   }
   html=html.replace(/<img\b[^>]*>/gi,tag=>replacements.get(tag)||tag);
   const backgrounds=[...html.matchAll(/url\(\s*(["']?)(\/ppps-reference\/assets\/[^"')]+)\1\s*\)/gi)];
   for(const match of backgrounds){
     const url=match[2];if(!source(url))continue;
     const best=await get(url,1600);if(!best)continue;
     html=html.split(match[0]).join('url("'+best.url+'")');
     if(route==='/'&&/heroimage\.png$/i.test(url)){
       const mobile=await get(url,800);
       if(mobile&&mobile.url!==best.url){
         // The original hero background is inline; a media-specific override prevents
         // downloading a desktop-sized image on a phone.
         const escaped=best.url.replace(/[.*+?^$()|[\]\\]/g,'\\$&');
         html=html.replace(new RegExp('<div\\b[^>]*style=([\\\"\\\'])[^>]*'+escaped+'[^>]*>','i'),tag=>tag.replace(/^<div\b/,'<div data-ppps-hero="true"'));
         const markup='<link rel="preload" as="image" href="'+mobile.url+'" media="(max-width: 767px)" fetchpriority="high"><link rel="preload" as="image" href="'+best.url+'" media="(min-width: 768px)" fetchpriority="high"><style>@media(max-width:767px){[data-ppps-hero]{background-image:url("'+mobile.url+'")!important}}</style>';
         html=html.replace(/<\/head>/i,markup+'</head>');
       }else html=html.replace(/<\/head>/i,'<link rel="preload" as="image" href="'+best.url+'" fetchpriority="high"></head>');
     }
   }
   return html;
 }
 return {transform,stats:()=>({uniqueSources:used.size,originalBytes,optimizedBytes,variants})};
}
