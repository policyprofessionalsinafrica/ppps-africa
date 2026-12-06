import fs from 'node:fs';
import path from 'node:path';
import './home-membership.css';
// Membership-first homepage. The markup is a static, trusted fragment kept in home-membership.html
// (header and footer come from the site layout).
const html=fs.readFileSync(path.join(process.cwd(),'app','home-membership.html'),'utf8');
export default function Home(){
 return <><link rel="preload" as="image" href="/home/hero-boardroom.webp" fetchPriority="high"/><div className="pe-home" dangerouslySetInnerHTML={{__html:html}}/></>;
}
