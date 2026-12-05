// Preserve original footer layout and link the confirmed public email.
export function updateReferenceFooter(html,route){
 const email='info@pppsk.org';
 let out=html.replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi,footer=>{
   if(/mailto:info@pppsk\.org/i.test(footer))return footer;
   if(/>\s*info@pppsk\.org\s*</i.test(footer))return footer.replace(/>\s*info@pppsk\.org\s*</gi,'><a class="ppps-footer-email" href="mailto:'+email+'">'+email+'</a><');
   return footer.replace(/<\/footer>$/i,'<p class="ppps-footer-contact"><a class="ppps-footer-email" href="mailto:'+email+'">'+email+'</a></p></footer>');
 });
 out=out.replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi,footer=>{
  const link='<a class="ppps-newsletter-link" href="/newsletter">Subscribe to Newsletter</a>';
  let updated=footer.replace(/<button\b[^>]*>\s*(?:<[^>]+>\s*)*Subscribe\s+to\s+Newsletter\s*(?:<[^>]+>\s*)*<\/button>/gi,link);
  if(!updated.includes('href="/newsletter"'))updated=updated.replace(/<\/footer>$/i,'<div class="ppps-newsletter-footer">'+link+'</div></footer>');
  return updated;
 });
 if(route==='/terms')out=out.replace(/<\/main>/i,'<div class="ppps-site-credits-link"><a href="/credits">Website credits and licenses</a></div></main>');
 return out;
}
