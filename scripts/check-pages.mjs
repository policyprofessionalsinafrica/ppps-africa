import fs from 'node:fs';
import path from 'node:path';
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:3100';
const routes=JSON.parse(fs.readFileSync('public/ppps-reference/routes.json','utf8'));
let ready=false;
for(let i=0;i<40;i++){try{const r=await fetch(base+'/');if(r.ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,500))}
if(!ready)throw new Error('Server did not start');
const bad=[];
const forbidden=/Still\s+under\s*(?:<[^>]+>\s*)*construction|It remains pending migration\./i;
const shared=fs.readFileSync('public/ppps-reference/shared-header.html','utf8');
for(const {source} of [...routes,{source:'/credits'},{source:'/conference-register'},{source:'/conference/concept-note'}]){
 const response=await fetch(base+source);
 const html=await response.text();
 if(!['/login','/register','/privacy','/terms','/credits','/conference','/conference/2027/register','/conference-register','/conference/concept-note','/events'].includes(source)&&!html.includes('id="ppps-critical-header"'))bad.push(source+' missing critical header CSS');
 const header=html.match(/<header\b[^>]*data-ppps-header="v1"[^>]*>[\s\S]*?<\/header>/i)?.[0];
 if(header!==shared||!header?.includes('href="/register">Become a Member</a>'))bad.push(source+' shared header mismatch');
 if(!response.ok||forbidden.test(html)||!/<h1\b/i.test(html)&&!/<h2\b/i.test(html)&&source!=='/conference')bad.push(source+' status '+response.status+' or incomplete content');
 // The main requirement is that every public page is served locally, not redirected to the old website.
 if(new URL(response.url).origin!==new URL(base).origin)bad.push(source+' redirected externally');
}
const home=await (await fetch(base+'/')).text();
const urls=[...new Set([...home.matchAll(/\/ppps-reference\/optimized\/[a-f0-9]+\.webp/g)].map(m=>m[0]))];
if(!urls.length||!home.includes('rel="preload" as="image"'))bad.push('Homepage missing optimized image or hero preload');
for(const url of urls){const r=await fetch(base+url);if(!r.ok||!r.headers.get('content-type')?.includes('image/webp'))bad.push('Image '+url+' unavailable');await r.arrayBuffer()}
if(bad.length)throw new Error(bad.join('\n'));
console.log('Verified '+routes.length+' local public routes, no construction notices, '+urls.length+' homepage WebP assets and hero preload.');
