// Replace the placeholder avatar above "Hon. Geoffrey Ruku CBS" on captured pages with his photo.
const placeholder=/<div class="w-36 h-36 rounded-full bg-gray-100[^"]*"><svg[^>]*>.*?<\/svg><\/div>(?=<div class="text-center md:text-left">(?:(?!<\/div><\/div>).)*?Hon\. Geoffrey Ruku CBS)/s;
export function governancePhoto(html){
 if(!html.includes('Hon. Geoffrey Ruku CBS'))return html;
 return html.replace(placeholder,'<div class="w-36 h-36 rounded-full border-2 border-gray-200 overflow-hidden flex-shrink-0 bg-gray-100"><img src="/assets/people/geoffrey-ruku.webp" alt="Hon. Geoffrey Ruku CBS" width="144" height="144" style="width:100%;height:100%;object-fit:cover" loading="lazy"></div>');
}
