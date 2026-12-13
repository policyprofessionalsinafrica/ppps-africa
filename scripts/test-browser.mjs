import {chromium} from 'playwright';
export async function launchBrowser(options={headless:true}){
 const browser=await chromium.launch(options);
 return browser;
}
