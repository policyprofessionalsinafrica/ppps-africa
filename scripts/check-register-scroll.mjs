import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{
 for(const viewport of [{width:1440,height:850},{width:390,height:844}]){
  const desktop=viewport.width>1000;
  const page=await browser.newPage({viewport,isMobile:!desktop,hasTouch:!desktop});
  await page.goto('http://127.0.0.1:3100/register',{waitUntil:'load'});
  const pane=page.locator('.auth-register-scroll');
  const before=await page.locator('.auth-intro').boundingBox();
  const result=await pane.evaluate(el=>({scrollHeight:el.scrollHeight,clientHeight:el.clientHeight,overflow:getComputedStyle(el).overflowY}));
  if(desktop&&result.overflow!=='auto')throw Error('Desktop pane must support scrolling');
  if(desktop&&result.scrollHeight>result.clientHeight+2){
   await pane.evaluate(el=>{el.scrollTop=el.scrollHeight});
   if(await pane.evaluate(el=>el.scrollTop)<=0)throw Error('Desktop pane did not scroll');
   const after=await page.locator('.auth-intro').boundingBox();
   if(Math.abs(before.y-after.y)>2)throw Error('Sidebar moved while form scrolled');
  }
  if(!desktop&&(result.overflow!=='visible'||result.scrollHeight>result.clientHeight+2))throw Error('Mobile form should use natural page scrolling');
  const submit=page.getByRole('button',{name:'Create account',exact:true});
  await submit.scrollIntoViewIfNeeded();if(!await submit.isEnabled())throw Error('Registration is disabled');
  const email=page.getByLabel('Email address',{exact:true});
  if(!await email.isEditable())throw Error('Email is not editable');
  if(await page.locator('input[name="password"]').getAttribute('minlength')!=='12')throw Error('Missing password requirement');
  await submit.click();
  if(await email.evaluate(el=>el.validity.valid))throw Error('Empty signup should not validate');
  await page.getByRole('button',{name:'Already have a verification code?'}).click();
  await page.getByRole('heading',{name:'Verify your email'}).waitFor();
  if(!await page.getByLabel('Email verification code').isEditable())throw Error('Code field disabled');
  await page.getByRole('button',{name:'Verify and continue'}).scrollIntoViewIfNeeded();
  if(!await page.getByRole('button',{name:'Resend verification code'}).isEnabled())throw Error('Resend unavailable');
  await page.close();
 }
 console.log('Registration controls, required fields, code entry and responsive layout verified without creating accounts or sending email.');
}finally{await browser.close()}
