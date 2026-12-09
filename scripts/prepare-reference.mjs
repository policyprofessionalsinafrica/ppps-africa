import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import {replaceReferenceIcons} from './reference-icons.mjs';
import {updateReferenceFooter} from './reference-footer.mjs';
import {completePage,completedPaths} from './complete-pages.mjs';
import {createImageOptimizer} from './optimize-images.mjs';
import {renderSharedHeader,replaceSharedHeader} from './shared-header.mjs';
import {addPublicCatalogue} from './public-catalogue.mjs';
import {preservePublicEmail} from './public-email.mjs';
import {removeMigrationNotice} from './remove-migration-notice.mjs';
import {liveAcademy} from './live-academy.mjs';
import {governancePhoto} from './governance-photo.mjs';
import {tablerEmoji} from './tabler-emoji.mjs';
import {noEmDash} from './no-em-dash.mjs';
import {swapPartner} from './swap-partner.mjs';
import {addSiteWidgets} from '../app/site-widgets-shared.mjs';

const archive = path.resolve('ppps-reference.tar.gz');
const target = path.resolve('public/ppps-reference');
if (!fs.existsSync(archive)) {
  const message='Reference archive missing: only preliminary Next.js page shells will be built, not the recovered website.';
  if(process.env.PPPS_REQUIRE_REFERENCE==='1')throw new Error(message);
  console.warn(message);
  if(process.env.GITHUB_ACTIONS)console.warn('::warning::'+message);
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
// Verify every captured page and referenced local asset before replacing any files.
const sources=new Set(manifest.map(r=>r.source));
if(sources.size!==manifest.length)throw new Error('Duplicate reference routes');
if(manifest.length!==51)throw new Error('Expected all 51 recovered page routes');
const originalCss='assets/_next/static/chunks/10-wad60o59vz.css';
if(!entries.has(originalCss)||!entries.has('preview.css'))throw new Error('Missing original stylesheet');
for(const route of manifest){
  const rel=route.destination.slice('/ppps-reference/'.length);
  const html=entries.get(rel).toString('utf8');
  if(/<script\b/i.test(html))throw new Error('Unexpected script in read-only reference page '+route.source);
  const localRefs=[...html.matchAll(/\b(?:href|src|poster|action)\s*=\s*(["'])(\/ppps-reference\/[^"']+)\1/gi),...html.matchAll(/url\(\s*(["']?)(\/ppps-reference\/[^"')]+)\1\s*\)/gi)];
  for(const [,quote,url] of localRefs){
    const local=decodeURIComponent(url.split(/[?#]/)[0].slice('/ppps-reference/'.length));
    if(!entries.has(local))throw new Error('Missing local asset '+local+' on '+route.source);
  }
}
fs.rmSync(target,{recursive:true,force:true});
let iconCount=0;
const optimizer=await createImageOptimizer(entries,target);
const headerCss=fs.readFileSync(path.resolve('app/shared-header.css'),'utf8');
const responsiveCss=fs.readFileSync(path.resolve('app/responsive.css'),'utf8');
const sharedHeader=await optimizer.transform(renderSharedHeader(),'/shared-header');
fs.writeFileSync(path.join(target,'shared-header.html'),sharedHeader);
const shellRoute=manifest.find(r=>r.source==='/conference/2027/register');
const shell=entries.get(shellRoute.destination.slice('/ppps-reference/'.length)).toString('utf8');
for (const [rel,buffer] of entries) {
  const dest = path.join(target,rel);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  if(rel.startsWith('pages/') && rel.endsWith('.html')) {
    const route=manifest.find(r=>r.destination==='/ppps-reference/'+rel)?.source;
    const local=completePage(buffer.toString('utf8'),route,shell).replace(/\b(href|src|action|poster)\s*=\s*(["'])(?:https?:)?\/\/(?:www\.)?pppsk\.org(?=\/|[?#]|["'])([^"']*)\2/gi,(_all,attr,quote,rest)=>{let url=rest||'/';if(url==='/.')url='/';if(url.startsWith('/.#'))url='/'+url.slice(2);if(url.startsWith('#')||url.startsWith('?'))url='/'+url;return attr+'='+quote+url+quote;});
    const withAccountLinks=replaceSharedHeader(local,sharedHeader);
    const result=replaceReferenceIcons(withAccountLinks);
    const finished=tablerEmoji(noEmDash(governancePhoto(swapPartner(liveAcademy(removeMigrationNotice(preservePublicEmail(addPublicCatalogue(updateReferenceFooter(result.html,route),route))),route)))));
    if(/Still\s+under\s*(?:<[^>]+>\s*)*construction|It remains pending migration\./i.test(finished))throw new Error('Construction notice remains at '+route);
    if(!/<\/head>/i.test(finished))throw new Error('Missing document head at '+route);
    const styled=finished.replace(/<\/head>/i,'<style id="ppps-critical-header">'+headerCss+'</style><style id="ppps-responsive-overrides">'+responsiveCss+'</style></head>');
    fs.writeFileSync(dest,addSiteWidgets(await optimizer.transform(styled,route))); iconCount+=result.count;
  } else fs.writeFileSync(dest,buffer);
}
fs.appendFileSync(path.join(target,'preview.css'),'\n'+responsiveCss+'\n'+fs.readFileSync(path.resolve('app/shared-header.css'),'utf8'));
const rebuilt=manifest.filter(r=>completedPaths.has(r.source)).length;
const summary='Prepared '+manifest.length+' local routes ('+rebuilt+' editorially completed or account entry pages), '+entries.size+' archive files, '+iconCount+' matching CoreUI icons. Original stylesheet preserved.';
console.log(summary);
const imageStats=optimizer.stats();
console.log('Image optimization: '+JSON.stringify(imageStats));
if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'\nImage optimization: '+JSON.stringify(imageStats)+'\n');
if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary+'\n');
