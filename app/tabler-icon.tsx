import {tablerIcons,tablerSvg} from './tabler-icon-data.mjs';
export type TablerName=keyof typeof tablerIcons;
/** Tabler Icons (MIT) outline icon, inline SVG, inherits text colour. */
export function TablerIcon({name,size=18,className}:{name:TablerName;size?:number;className?:string}){
 return <span aria-hidden="true" style={{display:'inline-flex',lineHeight:0}} dangerouslySetInnerHTML={{__html:tablerSvg(name,size,className)}}/>;
}
