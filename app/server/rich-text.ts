// Allow-list sanitizer for event descriptions (HTML produced by the admin rich-text editor).
const allowed=new Set(['p','h2','h3','h4','strong','em','ul','ol','li','br','a']);
const alias:Record<string,string>={b:'strong',i:'em',div:'p'};
const esc=(s:string)=>s.replace(/</g,'&lt;');
export function sanitizeRich(input:string):string{
 const out:string[]=[];let last=0;const re=/<(\/?)([a-zA-Z0-9]+)([^<>]*)>/g;let m:RegExpExecArray|null;
 while((m=re.exec(input))){out.push(esc(input.slice(last,m.index)));last=re.lastIndex;
  const closing=m[1]==='/';let tag=m[2].toLowerCase();tag=alias[tag]??tag;if(!allowed.has(tag))continue;
  if(closing){if(tag!=='br')out.push('</'+tag+'>');continue;}
  if(tag==='a'){const h=/href\s*=\s*"([^"]*)"|href\s*=\s*'([^']*)'/i.exec(m[3]);const href=(h?.[1]??h?.[2]??'').trim();out.push(/^(https?:\/\/|mailto:)/i.test(href)?'<a href="'+href.replace(/"/g,'&quot;')+'" target="_blank" rel="noopener noreferrer">':'<a>');continue;}
  out.push('<'+tag+'>');}
 out.push(esc(input.slice(last)));
 return out.join('').replace(/<p>(\s|<br>)*<\/p>/g,'').trim();
}
export const looksLikeHtml=(s:string)=>/^\s*<(p|h[2-4]|ul|ol|div)\b/i.test(s);
export function plainToHtml(s:string):string{
 return s.split(/\r?\n\s*\r?\n/).map(x=>x.trim()).filter(Boolean).map(x=>'<p>'+x.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\r?\n/g,'<br>')+'</p>').join('');
}
