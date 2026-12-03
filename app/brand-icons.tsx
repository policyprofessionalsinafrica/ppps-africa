import {existsSync} from 'node:fs';
import path from 'node:path';
import {CoreIcon,type IconName} from './coreui-icon';

const socialNames={facebook:'Facebook.svg',instagram:'Instagram.svg',tiktok:'Tik Tok.svg',whatsapp:'WhatsApp.svg'} as const;
type SocialName=keyof typeof socialNames;
// Only use locally supplied, permission-cleared social artwork. No remote hotlinks.
export function SocialIcon({name,size=18}:{name:SocialName,size?:number}){
 const file=socialNames[name];
 if(existsSync(path.join(process.cwd(),'public','icons','social',file)))return <img className="brand-icon" src={'/icons/social/'+encodeURIComponent(file)} width={size} height={size} alt="" aria-hidden="true"/>;
 return <CoreIcon name={name as IconName} size={size}/>;
}
const flags={kenya:'Kenya',uganda:'Uganda',tanzania:'Tanzania',rwanda:'Rwanda','african-union':'African Union'} as const;
export function CountryFlag({country,size=24,decorative=false}:{country:keyof typeof flags,size?:number,decorative?:boolean}){
 return <img className="country-flag" src={'/icons/flags/'+country+'.svg'} width={size} height={Math.round(size*.75)} alt={decorative?'':flags[country]} aria-hidden={decorative||undefined}/>;
}
