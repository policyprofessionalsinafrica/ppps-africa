import type {IconName} from '../coreui-icon';
type AdminIconName=IconName|'dashboard'|'wallet'|'invoice'|'search'|'shield'|'globe'|'calendar'|'gear'|'image'|'journal'|'certificate'|'refund'|'book'|'personCheck'|'list'|'x';
const icons:Record<AdminIconName,string>={menu:'list',chevron:'chevron-down',arrow:'arrow-right',check:'check2-circle',education:'mortarboard',research:'bar-chart-line',people:'people',advocacy:'megaphone',phone:'telephone',mail:'envelope',star:'star',user:'person',facebook:'facebook',instagram:'instagram',tiktok:'tiktok',whatsapp:'whatsapp',dashboard:'grid-1x2',wallet:'wallet2',invoice:'receipt',search:'search',shield:'shield-check',globe:'globe2',calendar:'calendar-event',gear:'gear',image:'images',journal:'journal-text',certificate:'award',refund:'arrow-counterclockwise',book:'book',personCheck:'person-check',list:'list',x:'x-lg'};
export function AdminIcon({name,size=20,className=''}:{name:AdminIconName;size?:number;className?:string}){return <i className={'ap-icon bi bi-'+icons[name]+' '+className} style={{fontSize:size}} aria-hidden="true"/>;}
export function sectionIcon(path:string,fallback:IconName):AdminIconName{
 if(path==='/admin')return 'dashboard';
 if(path.includes('invoice')||path.endsWith('/payments'))return 'invoice';
 if(path.includes('refund'))return 'refund';
 if(path.includes('certificates'))return 'certificate';
 if(path.includes('pending')||path.includes('reviewers'))return 'personCheck';
 if(path.includes('config'))return 'gear';
 if(path.includes('gallery'))return 'image';
 if(path.includes('journal')||path.includes('news'))return 'journal';
 if(path.includes('events'))return 'calendar';
 if(path.includes('e-learning'))return 'book';
 return fallback;
}
