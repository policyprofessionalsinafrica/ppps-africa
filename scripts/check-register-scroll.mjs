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
  await pane.getByRole('heading',{name:'Personal Information',exact:true}).waitFor();
  if(!await pane.locator('.auth-selected-plan').isVisible())throw Error('Selected plan not visible above form');
  if(await pane.locator('.auth-selected-plan').getByRole('link',{name:'Change plan'}).getAttribute('href')!=='/plans')throw Error('Change plan link missing');
  const email=pane.getByLabel('Email address',{exact:true});
  if(!await email.isEditable())throw Error('Email is not editable');
  if(await pane.locator('input[name="password"]').getAttribute('minlength')!=='12')throw Error('Missing password requirement');
  await pane.getByRole('button',{name:'Continue to location'}).click();
  if(!await pane.getByRole('heading',{name:'Personal Information',exact:true}).isVisible())throw Error('Blank form advanced');
  await pane.locator('input[name="first_name"]').fill('Synthetic');
  await pane.locator('input[name="last_name"]').fill('Applicant');
  await email.fill('synthetic@example.invalid');
  await pane.locator('input[name="password"]').fill('synthetic-test-password');
  await pane.locator('input[name="confirm"]').fill('synthetic-test-password');
  await pane.locator('input[name="adult"]').check();
  await pane.locator('select[name="id_type"]').selectOption('National ID');
  await pane.locator('input[name="id_number"]').fill('00000000');
  if(await pane.locator('input[name="conference_reference"]').count())throw Error('Conference reference field should be removed');
  await pane.locator('select[name="gender"]').selectOption('Other / Prefer not to say');
  await pane.locator('input[name="date_of_birth"]').fill('1990-01-01');
  await pane.locator('input[name="phone"]').fill('0000000000');
  await pane.getByRole('button',{name:'Continue to location'}).click();
  await pane.locator('select[name="county_region"]').selectOption({index:1});
  await pane.locator('textarea[name="brief_profile"]').fill('Synthetic profile for testing.');
  await pane.getByRole('button',{name:'Continue to Professional'}).click();
  await pane.locator('.auth-selected-plan').getByText('Professional Member',{exact:true}).waitFor();
  await pane.locator('input[name="organisation"]').fill('Synthetic organisation');
  await pane.locator('input[name="position"]').fill('Synthetic analyst');
  await pane.locator('select[name="sector"]').selectOption('Public Sector');
  await pane.locator('select[name="years_experience"]').selectOption({index:1});
  await pane.locator('input[name="expertise"]').first().check();
  await pane.locator('textarea[name="motivation"]').fill('Synthetic test application.');
  await pane.getByRole('button',{name:'Declarations',exact:true}).click();
  await pane.locator('input[name="declare"]').check();
  let signupCalls=0;
  await page.route('**/api/auth/registration',async route=>{
   const body=route.request().postDataJSON();
   if(body.action!=='signup'||body.email!=='synthetic@example.invalid'||body.adult!=='yes'||body.plan!=='professional')throw Error('Incorrect signup request');
   if(body.first_name||body.phone||body.date_of_birth||body.id_number)throw Error('Profile information passed to signup');
   signupCalls++;
   await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:true,email:'synthetic@example.invalid',message:'Check your email for a confirmation link.'})});
  });
  await pane.getByRole('button',{name:'Create account & submit',exact:true}).click();
  await pane.getByRole('heading',{name:'Verify your email'}).waitFor();
  if(signupCalls!==1)throw Error('Expected one signup request');
  if(await pane.locator('input[name="first_name"]').inputValue()!=='Synthetic')throw Error('Application lost during verification');
  await page.unrouteAll({behavior:'wait'});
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
