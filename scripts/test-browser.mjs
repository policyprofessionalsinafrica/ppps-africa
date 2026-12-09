import {chromium} from 'playwright';
// Browser checks test the site itself: third-party chat widgets (the JotForm agent opens a panel
// over the page on load) are blocked so they cannot intercept clicks or make results flaky.
const thirdParty=/^https:\/\/([a-z0-9-]+\.)*(jotfor\.ms|jotform\.com|jotform\.io)\//i;
const block=async target=>{await target.route(thirdParty,r=>r.abort());return target;};
export async function launchBrowser(options={headless:true}){
 const browser=await chromium.launch(options);
 const newPage=browser.newPage.bind(browser),newContext=browser.newContext.bind(browser);
 browser.newPage=async o=>block(await newPage(o));
 browser.newContext=async o=>block(await newContext(o));
 return browser;
}
