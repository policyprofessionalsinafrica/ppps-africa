import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{
 for(const viewport of [{width:1440,height:850},{width:390,height:844}]){
  const desktop=viewport.width>1000;
  const page=await browser.newPage({viewport,isMobile:!desktop,hasTouch:!desktop});
  await page.goto('http://127.0.0.1:3100/register?plan=professional',{waitUntil:'load'});
  await page.locator('.auth-selected-plan').getByText('Professional Member',{exact:true}).waitFor();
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
  const email=pane.getByLabel('Email address',{exact:true});
  if(!await email.isEditable())throw Error('Email is not editable');
  if(await page.locator('input[name="password"]').getAttribute('minlength')!=='12')throw Error('Missing password requirement');
  await submit.click();
  if(await email.evaluate(el=>el.validity.valid))throw Error('Empty signup should not validate');
  // Verify actual client submission, pending UI and error/success states, without real account creation.
  const signupUrl='**/api/auth/registration';
  let signupCalls=0;let releaseSignup;const signupHold=new Promise(resolve=>{releaseSignup=resolve;});
  await page.route(signupUrl,async route=>{
   const request=route.request();const body=request.postDataJSON();
   if(request.method()!=='POST'||body.action!=='signup'||body.email!=='synthetic@example.invalid'||body.adult!=='yes'||body.plan!=='professional')throw Error('Incorrect signup request');
   signupCalls++;
   if(signupCalls===1){await signupHold;await route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({ok:false,message:'Registration service unavailable.'})});}
   else await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:true,email:'synthetic@example.invalid',message:'Check your email for a confirmation link.'})});
  });
  await email.fill('synthetic@example.invalid');
  await pane.locator('input[name="password"]').fill('synthetic-test-password');
  await pane.locator('input[name="confirm"]').fill('synthetic-test-password');
  await pane.locator('input[name="adult"]').check();
  try{
   await submit.click({noWaitAfter:true});
   await pane.getByRole('button',{name:'Creating account…',exact:true}).waitFor();
   if(!await pane.getByRole('button',{name:'Creating account…',exact:true}).isDisabled())throw Error('Signup not disabled during request');
  }finally{releaseSignup();}
  await pane.locator('.auth-notice').filter({hasText:'Registration service unavailable.'}).waitFor();
  if(await email.inputValue()!=='synthetic@example.invalid')throw Error('Email lost after failed signup');
  await submit.click();
  await pane.getByRole('heading',{name:'Verify your email'}).waitFor();
  if(signupCalls!==2)throw Error('Signup did not send two expected test requests');
  await page.unrouteAll({behavior:'wait'});
  await page.getByRole('heading',{name:'Verify your email'}).waitFor();
  await page.getByRole('button',{name:'Use an older verification code instead'}).click();
  if(!await page.getByLabel('Email verification code').isEditable())throw Error('Code field disabled');
  await page.getByRole('button',{name:'Verify and continue'}).scrollIntoViewIfNeeded();
  if(!await page.getByRole('button',{name:'Resend confirmation link'}).isEnabled())throw Error('Resend unavailable');
  await page.goto('http://127.0.0.1:3100/register/confirm#signup='+'a'.repeat(56),{waitUntil:'load'});
  const confirm=page.getByRole('button',{name:'Confirm my email',exact:true});
  await confirm.waitFor();
  if(new URL(page.url()).hash)throw Error('Signup token remained in address bar');
  let confirmCalls=0;
  await page.route('**/api/auth/registration',async route=>{
   const body=route.request().postDataJSON();
   if(body.action!=='confirm_link'||body.token_hash!=='a'.repeat(56))throw Error('Incorrect confirmation request');
   confirmCalls++;
   await route.fulfill({status:400,contentType:'application/json',body:JSON.stringify({ok:false,message:'Test expired confirmation link'})});
  });
  if(confirmCalls!==0)throw Error('Confirmation should require explicit user action');
  await confirm.click();
  await page.getByRole('alert').filter({hasText:'Test expired confirmation link'}).waitFor();
  if(confirmCalls!==1)throw Error('Expected one confirmation request');
  await page.unrouteAll({behavior:'wait'});
  await page.goto('http://127.0.0.1:3100/login',{waitUntil:'load'});
  const login=page.locator('.auth-card');
  if(await login.getByText('Existing member account recovery',{exact:true}).count())throw Error('Legacy recovery link still visible');
  await login.getByRole('button',{name:'Show password',exact:true}).click();
  if(await login.locator('input[name="password"]').getAttribute('type')!=='text')throw Error('Password toggle failed');
  if(!await login.getByRole('checkbox',{name:'Remember me',exact:true}).isEnabled())throw Error('Remember me missing');
  await login.locator('input[name="email"]').fill('test@example.invalid');
  await login.locator('input[name="password"]').fill('synthetic-test-password');
  let releaseRequest;const hold=new Promise(resolve=>{releaseRequest=resolve;});
  await page.route('**/login',async route=>{if(route.request().method()!=='POST')return route.continue();await hold;await route.abort();});
  try{await login.getByRole('button',{name:'Sign in',exact:true}).click({noWaitAfter:true});const loading=login.getByRole('button',{name:'Signing in…',exact:true});await loading.waitFor();if(!await loading.isDisabled()||await loading.getAttribute('aria-busy')!=='true')throw Error('Pending sign-in feedback missing');}
  finally{releaseRequest();await page.unrouteAll({behavior:'wait'});}
  await page.goto('http://127.0.0.1:3100/login',{waitUntil:'load'});
  await page.locator('.auth-card').getByRole('link',{name:'Forgot password?'}).click();
  await page.getByRole('button',{name:'Send password reset link'}).waitFor();
  await page.goto('http://127.0.0.1:3100/login/recover#recovery='+'a'.repeat(56),{waitUntil:'load'});
  await page.getByRole('button',{name:'Generate strong password'}).click();
  const first=await page.locator('input[name="password"]').inputValue(),second=await page.locator('input[name="confirm"]').inputValue();
  if(first.length<12||first!==second)throw Error('Generated password did not populate both fields');
  if(new URL(page.url()).hash)throw Error('Recovery fragment was not removed');
  if(!await page.getByRole('button',{name:'Save password and sign in'}).isEnabled())throw Error('Reset submit disabled');
  await page.close();
 }
 console.log('Registration controls, required fields, code entry and responsive layout verified without creating accounts or sending email.');
}finally{await browser.close()}
