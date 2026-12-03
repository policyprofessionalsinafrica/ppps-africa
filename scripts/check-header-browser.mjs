import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{
for(const width of [320,390,768,1024,1280,1440,1782]){
 const page=await browser.newPage({viewport:{width,height:900}});
 for(const route of ['/','/academy','/conference/2027','/conference','/conference-register','/events','/login','/register','/terms','/privacy']){
  await page.goto('http://127.0.0.1:3100'+route,{waitUntil:'load'});
  const result=await page.evaluate(()=>{
   const h=document.querySelector('.ppps-shared-header'),bar=h.querySelector('.ppps-shared-bar'),nav=h.querySelector('.ppps-shared-desktop'),mobile=h.querySelector('.ppps-shared-mobile'),sub=h.querySelector('.ppps-shared-submenu'),ticker=h.querySelector('.ppps-shared-ticker');
   return {height:h.getBoundingClientRect().height,bar:getComputedStyle(bar).display,nav:getComputedStyle(nav).display,mobile:getComputedStyle(mobile).display,sub:getComputedStyle(sub).visibility,ticker:getComputedStyle(ticker).backgroundColor,overflow:bar.scrollWidth>bar.clientWidth+2};
  });
  if(result.height>120||result.height<100||result.bar!=='flex'||result.sub!=='hidden'||result.ticker!=='rgb(35, 104, 64)'||result.overflow|| (width>=1280?result.nav!=='flex'||result.mobile!=='none':result.nav!=='none'||result.mobile!=='block'))throw Error(route+' '+width+' '+JSON.stringify(result));
  if(width>=1280){await page.locator('.ppps-shared-dropdown').first().hover();if(await page.locator('.ppps-shared-submenu').first().evaluate(e=>getComputedStyle(e).visibility)!=='visible')throw Error('Hover failed '+route);}
  else{await page.locator('.ppps-shared-mobile>summary').click();if(!await page.locator('.ppps-shared-mobile-panel').isVisible())throw Error('Mobile menu failed '+route);}
 }
 await page.close();
}
console.log('Browser header tests passed at 7 widths across 7 representative routes.');
}finally{await browser.close()}
