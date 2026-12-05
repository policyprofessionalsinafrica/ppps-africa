import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{
 for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
  const page=await browser.newPage({viewport});
  await page.goto('http://127.0.0.1:3100/plans/confirm?plan=graduate');
  const mpesa=page.getByRole('radio',{name:'M-Pesa Paybill',exact:true}),bank=page.getByRole('radio',{name:'Bank transfer',exact:true});
  assert.equal(await mpesa.isChecked(),true);
  await bank.check();
  assert.equal(await bank.isChecked(),true);assert.equal(await mpesa.isChecked(),false);
  await page.getByText('Bank transfer selected',{exact:true}).waitFor();
  await page.reload();
  await page.waitForFunction(()=>document.querySelector('input[value="bank"]')?.checked===true);
  await mpesa.check();await page.getByText('M-Pesa Paybill selected',{exact:true}).waitFor();
  assert.equal(await bank.isChecked(),false);
  await page.close();
 }
 console.log('Payment method radios, instructions and same-tab preference verified.');
}finally{await browser.close();}
