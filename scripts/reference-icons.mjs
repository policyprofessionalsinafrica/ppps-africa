import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {cilChevronBottom,cilChevronRight,cilCheckCircle,cilUser,cilArrowLeft,cilCalendar,cilClock,cilLocationPin,cilEnvelopeClosed,cilStar,cibInstagram,cibFacebookF,cibWhatsapp}=require('@coreui/icons');

// Match the original mirror's known SVG path signatures only. Preserve unknown
// artwork, semantic classes, width/height, accessible labels and surrounding links.
const rules=[
 ['M19 9l-7 7-7-7',cilChevronBottom],
 ['M9.00005 6C9.00005 6 15 10.4189 15 12',cilChevronRight],
 ['M2.5 12C2.5 7.52166 2.5 5.28249',cibInstagram],
 ['M6.18182 10.3333C5.20406 10.3333',cibFacebookF],
 ['M17.472 14.382c-.297-.149',cibWhatsapp],
 ['M22 12C22 6.47715 17.5228 2 12 2',cilCheckCircle],
 ['M12 11.5a4 4 0 1 0 0-8',cilUser],
 ['M10 19l-7-7m0 0l7-7m-7 7h18',cilArrowLeft],
 ['M16 2V6M8 2V6',cilCalendar],
 ['M12 8V12L14 14',cilClock],
 ['M13.6177 21.367C13.1841',cilLocationPin],
 ['M2 6L8.91302 9.91697',cilEnvelopeClosed],
 ['M13.7276 3.44418L15.4874',cilStar],
];
for(const [signature,definition] of rules){if(!Array.isArray(definition)||definition.length<2)throw new Error('Missing CoreUI icon for '+signature)}
export function replaceReferenceIcons(html){
 let count=0;
 const updated=html.replace(/<svg\b([^>]*)>([\s\S]*?)<\/svg>/gi,(whole,attrs,body)=>{
   const firstPath=body.match(/<path\b[^>]*\bd=(["'])(.*?)\1/i)?.[2];
   const rule=firstPath&&rules.find(([prefix])=>firstPath.startsWith(prefix));
   if(!rule)return whole;
   const [dimensions,markup]=rule[1];
   const clean=attrs.replace(/\s+(?:viewbox|fill|stroke|stroke-width)\s*=\s*(?:"[^"]*"|'[^']*')/gi,'');
   count++;
   return '<svg'+clean+' viewBox="0 0 '+dimensions+'" fill="currentColor">'+markup+'</svg>';
 });
 const credit='<div style="padding:6px 12px;text-align:center;font-size:12px;color:inherit">Icons: <a href="https://coreui.io/icons/license/">CoreUI Icons Free</a> (CC BY 4.0; brand icons CC0).</div>';
 return {html:count?updated.replace(/<\/body>/i,credit+'</body>'):updated,count};
}
