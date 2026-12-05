// Domain cutover is deliberate; never build authentication links from request headers.
const legacy=['https://www.pppsafrica.org','https://pppsafrica.org'];
const preferred=['https://pppsk.org','https://www.pppsk.org'];
export function siteOrigin(){
 const configured=(process.env.PPPS_SITE_ORIGIN??'').trim().replace(/\/$/,'');
 if(!configured)return legacy[0];
 if(![...legacy,...preferred].includes(configured))throw Error('Invalid PPPS_SITE_ORIGIN');
 return configured;
}
export function allowedSiteOrigin(origin){
 return (preferred.includes(siteOrigin())?preferred:legacy).includes(origin);
}
export function validSiteSender(from){
 return typeof from==='string'&&(preferred.includes(siteOrigin())?/@pppsk[.]org>?$/i:/@pppsafrica[.]org>?$/i).test(from);
}
// A browser request from this site. Behind a proxy or CDN, request.url can carry an internal host,
// so also accept the configured public site origins.
export function sameSiteRequest(req){
 const origin=req.headers.get('origin');
 if(!origin)return false;
 try{if(origin===new URL(req.url).origin)return true;}catch{}
 // Any of the society's own domains (old and new) during the domain cutover.
 return [...legacy,...preferred].includes(origin);
}
