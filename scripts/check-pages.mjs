import fs from 'node:fs';
import path from 'node:path';
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:3100';
const routes=JSON.parse(fs.readFileSync('public/ppps-reference/routes.json','utf8'));
let ready=false;
for(let i=0;i<40;i++){try{const r=await fetch(base+'/');if(r.ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,500))}
if(!ready)throw new Error('Server did not start');
const bad=[];
const emailPlaceholder=/cdn-cgi\/l\/email-protection|__cf_email__|data-cfemail|\[email(?:\s|&nbsp;)+protected\]/i;
const forbidden=/Still\s+under\s*(?:<[^>]+>\s*)*construction|It remains pending migration\./i;
const shared=fs.readFileSync('public/ppps-reference/shared-header.html','utf8');
for(const {source} of [...routes,{source:'/credits'},{source:'/conference-register'},{source:'/conference/concept-note'}]){
 const response=await fetch(base+source);
 const html=await response.text();
 if(emailPlaceholder.test(html))bad.push(source+' contains obfuscated email');
 if(/Migration\s+preview\s*(?:·|&middot;|&#183;)\s*Transactions\s+disabled/i.test(html.replace(/<[^>]*>/g,' ')))bad.push(source+' contains obsolete floating migration notice');
 if(!html.includes('mailto:info@pppsk.org'))bad.push(source+' missing real contact email');
 if(!['/academy/corporate-booking','/academy/enrol','/academy/register','/academy/corporate-training','/login','/register','/plans','/privacy','/terms','/credits','/conference','/conference/2027/register','/conference-register','/conference/concept-note','/events','/news','/gallery','/academy/training-resources','/contact','/academy/training-calendar','/academy/certification-programmes','/academy/cpd-courses','/academy/e-learning','/journal/issues','/get-involved','/get-involved/opportunities','/get-involved/donate','/get-involved/donate/invoice','/academy/corporate-training-proposal'].includes(source)&&!html.includes('id="ppps-critical-header"'))bad.push(source+' missing critical header CSS');
 const header=html.match(/<header\b[^>]*data-ppps-header="v1"[^>]*>[\s\S]*?<\/header>/i)?.[0];
 if(header!==shared||!header?.includes('href="/plans">Become a Member</a>'))bad.push(source+' shared header mismatch');
 if(!response.ok||forbidden.test(html)||!/<h1\b/i.test(html)&&!/<h2\b/i.test(html)&&source!=='/conference')bad.push(source+' status '+response.status+' or incomplete content');
 // The main requirement is that every public page is served locally, not redirected to the old website.
 if(new URL(response.url).origin!==new URL(base).origin)bad.push(source+' redirected externally');
}
const catalogue=JSON.parse(fs.readFileSync('app/public-catalogue.json','utf8'));
const detailRoutes=[...catalogue.events.map(x=>['/events/'+x.slug,x.title]),...catalogue.programmes.map(x=>['/academy/programmes/'+x.slug,x.title]),['/academy/e-learning/'+catalogue.course.slug,catalogue.course.title]];
for(const [route,title] of detailRoutes){const response=await fetch(base+route);const html=await response.text();if(!response.ok||!html.includes('<h1')||forbidden.test(html)||new URL(response.url).origin!==new URL(base).origin)bad.push('Public detail route unavailable '+route);}
for(const [listing,items] of [['/events',catalogue.events.filter(e=>e.period==='upcoming').map(e=>'/events/'+e.slug)],['/events?when=past',catalogue.events.filter(e=>e.period==='past').map(e=>'/events/'+e.slug)],['/academy/certification-programmes',catalogue.programmes.map(p=>'/academy/programmes/'+p.slug)],['/academy/e-learning',['/academy/e-learning/'+catalogue.course.slug]]]){const html=await(await fetch(base+listing)).text();for(const url of items)if(!html.includes('href="'+url+'"'))bad.push('Missing listing link '+url+' at '+listing);}
console.log('Verified '+detailRoutes.length+' additional public catalogue detail routes and listing links.');
const homeResponse=await fetch(base+'/');
const home=await homeResponse.text();
if(!home.includes('<!--email_off-->')||!home.includes('mailto:info@pppsk.org'))bad.push('Homepage contact email missing Cloudflare opt-out');
const urls=[...new Set([...home.matchAll(/\/ppps-reference\/optimized\/[a-f0-9]+\.webp/g)].map(m=>m[0]))];
if(!urls.length||!home.includes('rel="preload" as="image"'))bad.push('Homepage missing optimized image or hero preload');
for(const url of urls){const r=await fetch(base+url);if(!r.ok||!r.headers.get('content-type')?.includes('image/webp'))bad.push('Image '+url+' unavailable');await r.arrayBuffer()}
if(bad.length)throw new Error(bad.join('\n'));
console.log('Verified '+routes.length+' local public routes, no construction notices, '+urls.length+' homepage WebP assets and hero preload.');
