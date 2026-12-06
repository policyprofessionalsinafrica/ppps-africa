import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try {
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 await page.goto('http://127.0.0.1:3100/admin');
 await page.locator('[data-admin-portal="preview"]').waitFor();
 if(await page.locator('.ap-metric').count()!==4)throw Error('Missing dashboard cards');
 if(await page.locator('.ap-quick').count()!==8)throw Error('Missing quick links');
 if(await page.locator('.ppps-native-header').isVisible())throw Error('Public header visible in admin');
 const routes=await page.locator('.ap-sidebar .ap-nav-link').evaluateAll(els=>els.map(e=>e.getAttribute('href')));
 if(routes.length!==53||new Set(routes).size!==53)throw Error('Expected 53 distinct admin section routes');
 for(const route of routes){
  const r=await page.goto('http://127.0.0.1:3100'+route);
  if(!r?.ok())throw Error('Admin page failed '+route);
  await page.locator('[data-admin-portal="preview"]').waitFor();
  if(await page.locator('.ap-sidebar a[aria-current="page"]').getAttribute('href')!==route)throw Error('Active menu mismatch '+route);
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2))throw Error('Admin overflow '+route);
  for(const b of await page.locator('button.ap-primary').all())if(!await b.isDisabled())throw Error('Unsecured action '+route);
 }
 await page.goto('http://127.0.0.1:3100/admin');
 await page.locator('.ap-metric-amount .ap-metric-value').evaluate(el=>{el.textContent='312,000.00'});
 for(const width of [320,390,768,1024,1280,1440,1720,1920]){await page.setViewportSize({width,height:900});await page.evaluate(()=>document.fonts.ready);const overflow=await page.evaluate(()=>{const card=document.querySelector('.ap-metric-amount')?.closest('.ap-metric');const value=document.querySelector('.ap-metric-amount .ap-metric-value');if(!card||!value)return true;const c=card.getBoundingClientRect(),v=value.getBoundingClientRect();return document.documentElement.scrollWidth>innerWidth+2||v.right>c.right+1||value.scrollWidth>value.clientWidth+2;});if(overflow)throw Error('Revenue card overflow at '+width);}
 await page.locator('input[aria-label="Find admin pages"]').fill('All Members');await page.locator('.ap-search-results').getByRole('link',{name:/All Members/}).click();await page.getByRole('heading',{name:'All Members',level:1}).waitFor();
 await page.setViewportSize({width:390,height:844});for(const route of routes){await page.goto('http://127.0.0.1:3100'+route);await page.locator('[data-admin-portal="preview"]').waitFor();if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2))throw Error('Mobile admin overflow '+route);}
 await page.setViewportSize({width:1440,height:900});
 await page.goto('http://127.0.0.1:3100/admin/payments');
 await page.getByRole('button',{name:'Issued',exact:true}).click();
 if(await page.getByRole('button',{name:'Issued',exact:true}).getAttribute('aria-pressed')!=='true')throw Error('Filter not applied');
 await page.locator('#admin-search').fill('test');await page.getByRole('button',{name:'Clear',exact:true}).click();
 if(await page.locator('#admin-search').inputValue()!=='')throw Error('Search clear failed');
 await page.goto('http://127.0.0.1:3100/admin/certificates');
 await page.getByRole('button',{name:'Issued',exact:true}).click();
 await page.getByRole('heading',{name:'Issued',exact:true}).waitFor();
 await page.getByRole('button',{name:'Generate',exact:true}).click();await page.getByRole('heading',{name:'Generate',exact:true}).waitFor();
 await page.getByRole('button',{name:'Templates',exact:true}).click();await page.getByRole('button',{name:'Academy',exact:true}).click();
 if(await page.getByRole('button',{name:'Academy',exact:true}).getAttribute('aria-pressed')!=='true')throw Error('Template category filter failed');
 if(!await page.getByRole('button',{name:'New Template',exact:true}).isDisabled())throw Error('Unauthenticated template creation');
 await page.setViewportSize({width:390,height:844});await page.goto('http://127.0.0.1:3100/admin');
 await page.getByRole('button',{name:'Open admin navigation'}).click();await page.locator('.ap-sidebar-open').waitFor();
 await page.locator('.ap-sidebar').getByRole('link',{name:'All Members',exact:true}).click();
 await page.getByRole('heading',{name:'All Members',level:1}).waitFor();
 if(await page.locator('.ap-sidebar-open').count())throw Error('Mobile menu stayed open');
 await page.goto('http://127.0.0.1:3100/login');
 if(!await page.locator('.ppps-native-header').isVisible())throw Error('Public header hidden outside admin');
 console.log('Verified '+routes.length+' admin routes, dashboard, filters, mobile navigation and disabled actions.');
}finally{await browser.close()}
