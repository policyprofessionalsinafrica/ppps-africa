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
