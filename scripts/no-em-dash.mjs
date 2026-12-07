// Site-wide copy rule: no em dashes. Applied to captured pages at build time.
export function noEmDash(html){
 if(!html.includes('—'))return html;
 return html
  .replace(/(<title>[^<]*?)\s*—\s*/gi,'$1 - ')
  .replace(/((?:og|twitter):title"[^>]*content="[^"]*?)\s*—\s*/gi,'$1 - ')
  .replace(/>\s*—\s*</g,'>-<')
  .replace(/\s*—\s*/g,', ');
}
