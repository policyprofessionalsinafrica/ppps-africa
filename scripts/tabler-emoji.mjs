import {tablerSvg} from '../app/tabler-icon-data.mjs';
// Replace emoji and symbol glyphs on captured pages with Tabler Icons.
const big=name=>'<span class="block mb-4 text-pppsk-green" style="line-height:0">'+tablerSvg(name,40)+'</span>';
export function tablerEmoji(html){
 return html
  .replace(/<span class="text-4xl mb-4 block">\u{1F3DB}\uFE0F?<\/span>/gu,big('building-bank'))
  .replace(/<span class="text-4xl mb-4 block">\u{1F30D}<\/span>/gu,big('world'))
  .replace(/<span class="text-4xl mb-4 block">\u{1F393}<\/span>/gu,big('school'))
  .replace(/<span class="text-4xl mb-4 block">\u{1F465}<\/span>/gu,big('users'))
  .replace(/<span class="text-4xl mb-4 block">\u{1F3E2}<\/span>/gu,big('building'))
  .replace(/(<span class="[^"]*">)\u2713(<\/span>)/g,(m,a,b)=>a+tablerSvg('check',14)+b);
}
