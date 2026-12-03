import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{
 const desktop=await browser.newPage({viewport:{width:1440,height:850}});
 await desktop.goto('http://127.0.0.1:3100/register',{waitUntil:'load'});
 const pane=desktop.locator('.auth-register-scroll');
 const before=await desktop.locator('.auth-intro').boundingBox();
 const result=await pane.evaluate(el=>({scrollHeight:el.scrollHeight,clientHeight:el.clientHeight,overflow:getComputedStyle(el).overflowY}));
 if(result.overflow!=='auto'||result.scrollHeight<=result.clientHeight)throw Error('Desktop registration pane does not scroll: '+JSON.stringify(result));
 await pane.evaluate(el=>{el.scrollTop=el.scrollHeight});
 if(await pane.evaluate(el=>el.scrollTop)<=0)throw Error('Desktop pane did not scroll');
 const after=await desktop.locator('.auth-intro').boundingBox();
 if(Math.abs(before.y-after.y)>2)throw Error('Sidebar moved while form scrolled');
 await desktop.getByRole('button',{name:'Continue to location'}).click();
 await desktop.getByRole('heading',{name:'Location & profile'}).waitFor();
 if(await pane.evaluate(el=>el.scrollTop)>2)throw Error('New step did not reset scroll');
 await desktop.close();
 const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await mobile.goto('http://127.0.0.1:3100/register',{waitUntil:'load'});
 const normal=await mobile.locator('.auth-register-scroll').evaluate(el=>({overflow:getComputedStyle(el).overflowY,height:el.clientHeight,scrollHeight:el.scrollHeight}));
 if(normal.overflow!=='visible'||normal.scrollHeight>normal.height+2)throw Error('Mobile form should use natural page scrolling');
 await mobile.getByRole('button',{name:'Continue to location'}).scrollIntoViewIfNeeded();
 if(!await mobile.getByRole('button',{name:'Continue to location'}).isVisible())throw Error('Mobile continue button is inaccessible');
 await mobile.close();
 console.log('Registration scrolling verified on desktop and mobile.');
}finally{await browser.close()}
