import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:3100';
for(const route of ['/','/academy']){
 const r=await fetch(base+route,{headers:{cookie:'ppps_access=invalid-test-cookie'},redirect:'manual'});
 const html=await r.text();
 assert.equal(r.status,200,'Cookie-bearing public route failed: '+route+' '+html.slice(0,200));
 assert.match(r.headers.get('content-type')||'',/text\/html/);
 assert.match(r.headers.get('cache-control')||'',/no-store/);
 assert.match(html,/data-ppps-header="v1"/);
 assert.match(html,/class="ppps-shared-login"/);
 assert(!html.includes('ppps-account-signed"><details'),'Invalid cookie must not authenticate');
}
const browser=await chromium.launch({headless:true});
try{
 const context=await browser.newContext();
 await context.addCookies([{name:'ppps_access',value:'invalid-test-cookie',url:base}]);
 const page=await context.newPage();
 await page.goto(base+'/admin');
 const link=page.getByRole('link',{name:'Return to website'});
 await link.waitFor();
 await Promise.all([page.waitForURL(base+'/'),link.click()]);
 await page.locator('.ppps-shared-header').waitFor();
 assert.equal(await page.locator('.ppps-shared-login').count(),1);
 assert(!page.url().includes('/api/public-page'));
 await context.close();
}finally{await browser.close();}
console.log('Verified homepage and academy with a session cookie, private cache handling and full navigation from admin.');
