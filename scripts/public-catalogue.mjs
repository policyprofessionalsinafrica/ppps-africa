import fs from 'node:fs';
const catalogue=JSON.parse(fs.readFileSync(new URL('../app/public-catalogue.json',import.meta.url),'utf8'));
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const programmePages=new Set(['/academy','/academy/training-calendar','/academy/certification-programmes','/academy/cpd-courses','/academy/short-courses','/academy/executive-programmes']);
const css='<style>.restored-catalogue{max-width:1200px;margin:40px auto;padding:24px;box-sizing:border-box;color:#1a3d28}.restored-catalogue h2{font-size:clamp(25px,3vw,38px);margin:0 0 16px}.restored-catalogue-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:16px}.restored-catalogue-card{border:1px solid #dce5d9;background:#fff;padding:20px;display:flex;flex-direction:column;gap:10px;min-width:0}.restored-catalogue-card h3{font-size:19px;line-height:1.35;margin:0;overflow-wrap:anywhere}.restored-catalogue-card p{font-size:13px;margin:0}.restored-catalogue-card a{margin-top:auto;text-decoration:underline;font-weight:600;min-height:40px;display:inline-flex;align-items:center}</style>';
export function addPublicCatalogue(html,route){
 if(!programmePages.has(route)&&route!=='/academy/e-learning')return html;
 const rows=route==='/academy/e-learning'?[{...catalogue.course,category:'Self-paced online course',path:'/academy/e-learning/'+catalogue.course.slug}]:catalogue.programmes.filter(p=>route==='/academy/short-courses'?['Professional Workshops','Masterclass Series','Policy Simulation Laboratory','Executive Seminars'].includes(p.category):route==='/academy/executive-programmes'?p.category.startsWith('Executive'):true).map(p=>({...p,path:'/academy/programmes/'+p.slug}));
 const section=css+'<section class="restored-catalogue" aria-label="Programme catalogue"><h2>'+(route==='/academy/e-learning'?'Available online course':'Explore Academy programmes')+'</h2><div class="restored-catalogue-grid">'+rows.map(p=>'<article class="restored-catalogue-card"><p>'+esc(p.category)+'</p><h3>'+esc(p.title)+'</h3><a href="'+esc(p.path)+'">View programme →</a></article>').join('')+'</div></section>';
 if(!/<\/main>/i.test(html))throw Error('Missing academy main element '+route);
 return html.replace(/<\/main>/i,section+'</main>');
}
