import {allowedSiteOrigin} from './site-origin.mjs';
// Use explicit public site origins, not a proxy's rewritten internal request URL.
export function allowedTransferOrigin(origin,requestUrl){
 if(allowedSiteOrigin(origin))return true;
 if(process.env.NODE_ENV!=='production'&&process.env.CI==='true'&&typeof origin==='string'){
  try{const u=new URL(origin);return ['127.0.0.1','localhost'].includes(u.hostname)&&u.origin===new URL(requestUrl).origin&&origin===u.origin;}catch{return false;}
 }
 return false;
}
