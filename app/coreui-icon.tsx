import {cilMenu,cilChevronBottom,cilArrowRight,cilCheck,cilEducation,cilChart,cilPeople,cilBullhorn,cilPhone,cilEnvelopeClosed,cilStar,cilUser,cibFacebookF,cibInstagram,cibTiktok,cibWhatsapp} from '@coreui/icons';

const icons={menu:cilMenu,chevron:cilChevronBottom,arrow:cilArrowRight,check:cilCheck,education:cilEducation,research:cilChart,people:cilPeople,advocacy:cilBullhorn,phone:cilPhone,mail:cilEnvelopeClosed,star:cilStar,user:cilUser,facebook:cibFacebookF,instagram:cibInstagram,tiktok:cibTiktok,whatsapp:cibWhatsapp};
export type IconName=keyof typeof icons;
/** Trusted SVG definitions from CoreUI Icons Free v3.1.0 (CC BY 4.0; brand icons CC0). */
export function CoreIcon({name,size=18,className=''}:{name:IconName,size?:number,className?:string}){
  const [dimensions,markup]=icons[name];
  return <svg className={'coreui-icon '+className} viewBox={'0 0 '+dimensions} width={size} height={size} fill="currentColor" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{__html:markup}}/>;
}
