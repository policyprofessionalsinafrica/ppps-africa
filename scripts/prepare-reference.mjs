import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import {replaceReferenceIcons} from './reference-icons.mjs';

const archive = path.resolve('ppps-reference.tar.gz');
const target = path.resolve('public/ppps-reference');
if (!fs.existsSync(archive)) {
  console.log('Reference archive not present; using existing Next.js pages.');
  process.exit(0);
}
const data = gunzipSync(fs.readFileSync(archive), {maxOutputLength: 100 * 1024 * 1024});
const entries = new Map();
const field = (start,length) => data.subarray(start,start+length).toString('utf8').replace(/\0.*$/s,'').trim();
let offset = 0;
while (offset + 512 <= data.length) {
  const header = data.subarray(offset,offset+512);
  if (header.every(byte => byte === 0)) break;
  const name = field(offset,100), prefix = field(offset+345,155);
  const rel = prefix ? prefix+'/'+name : name;
  const type = field(offset+156,1);
  const rawSize = field(offset+124,12);
  if (!/^[0-7]+$/.test(rawSize)) throw new Error('Invalid TAR file size');
  const size = Number.parseInt(rawSize,8);
  if (type !== '0' && type !== '') throw new Error('Unsupported archive entry: '+rel);
  if (!rel || rel.includes('\\') || rel.split('/').some(part => !part || part === '.' || part === '..') || !/^(pages\/|assets\/|routes\.json$|preview\.css$)/.test(rel) || !/^[a-zA-Z0-9_./%()~' -]+$/.test(rel)) throw new Error('Unsafe archive entry: '+rel);
  if (offset+512+size > data.length || entries.has(rel)) throw new Error('Invalid archive entry: '+rel);
  entries.set(rel,data.subarray(offset+512,offset+512+size));
  offset += 512+Math.ceil(size/512)*512;
}
const manifest = JSON.parse(entries.get('routes.json')?.toString('utf8') || 'null');
if (!Array.isArray(manifest) || !manifest.some(r=>r.source === '/')) throw new Error('Missing reference route manifest');
for (const route of manifest) {
  if (!/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(route.source) || typeof route.destination !== 'string' || !route.destination.startsWith('/ppps-reference/pages/') || !entries.has(route.destination.slice('/ppps-reference/'.length))) throw new Error('Invalid reference route');
}
fs.rmSync(target,{recursive:true,force:true});
let iconCount=0;
for (const [rel,buffer] of entries) {
  const dest = path.join(target,rel);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  if(rel.startsWith('pages/') && rel.endsWith('.html')) {
    const local=buffer.toString('utf8').replace(/\b(href|src|action|poster)\s*=\s*(["'])(?:https?:)?\/\/(?:www\.)?pppsk\.org(?=\/|[?#]|["'])([^"']*)\2/gi,(_all,attr,quote,rest)=>{let url=rest||'/';if(url==='/.')url='/';if(url.startsWith('/.#'))url='/'+url.slice(2);if(url.startsWith('#')||url.startsWith('?'))url='/'+url;return attr+'='+quote+url+quote;});
    const result=replaceReferenceIcons(local);
    fs.writeFileSync(dest,result.html); iconCount+=result.count;
  } else fs.writeFileSync(dest,buffer);
}
const responsiveCss=fs.readFileSync(path.resolve('app/responsive.css'),'utf8');
fs.appendFileSync(path.join(target,'preview.css'),'\n'+responsiveCss);
console.log('Prepared '+manifest.length+' read-only reference routes and '+entries.size+' files; replaced '+iconCount+' matching SVG icons with CoreUI.');
