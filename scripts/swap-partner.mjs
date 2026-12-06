// Replace the Secure Chain Systems partner card/logo on captured pages with the Ministry of Public Service.
const NAME='Ministry of Public Service';
const ROLE='Government Partner';
const LOGO='/assets/partners/mps.webp';
export function swapPartner(html){
 if(!html.includes('Secure Chain'))return html;
 let out=html.replace(/<img\b[^>]*alt="Secure Chain Systems"[^>]*>/gi,tag=>tag
  .replace('alt="Secure Chain Systems"','alt="'+NAME+'"')
  .replace(/\s(?:src|srcset)="[^"]*"/gi,'')
  .replace('<img','<img src="'+LOGO+'"'));
 out=out.replace(/Secure Chain Systems is the official technology partner of PPPSK and APPCC[^<]*/g,'The Ministry of Public Service, Performance and Delivery Management is a government partner of PPPSK and APPCC, supporting excellence in public service and policy delivery in Kenya.');
 return out.replace(/Secure Chain Systems/g,NAME).replace(/Official Technical Partner/g,ROLE).replace(/>Technical Partners</g,'>Government Partners<');
}
