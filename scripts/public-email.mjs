// Keep the public Secretariat address readable without Cloudflare's decode script.
const email='info@pppsk.org';
const wrap=html=>'<!--email_off-->'+html+'<!--/email_off-->';
export function preservePublicEmail(html){
 // Protect complete mailto anchors, preserving their classes, wording and styling.
 const anchors=[];
 let out=html.replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi,anchor=>{
   if(!/info@pppsk\.org/i.test(anchor))return anchor;
   const i=anchors.push(wrap(anchor))-1;return '\u0001PPPS_EMAIL_'+i+'\u0002';
 });
 // Only replace visible text, never HTML attributes or scripts.
 out=out.split(/(<[^>]+>)/g).map((part,i)=>i%2?part:part.replace(/info@pppsk\.org/gi,()=>wrap('<a href="mailto:'+email+'">'+email+'</a>'))).join('');
 return out.replace(/\u0001PPPS_EMAIL_(\d+)\u0002/g,(_,i)=>anchors[Number(i)]);
}
