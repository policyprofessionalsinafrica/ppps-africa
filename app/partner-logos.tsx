import {existsSync} from 'node:fs';
import path from 'node:path';
import Link from 'next/link';
const partners=[
 {name:'Obreal',role:'International Partner',file:'obreal.webp',href:'https://obreal.org/'},
 {name:'Secure Chain Systems',role:'Official Technical Partner',file:'secure-chain-systems.webp',href:'/appcc/partners'},
] as const;
export function PartnerLogos(){
 return <div className="partner-logo-grid">{partners.map(p=>{
   const archived='ppps-reference/assets/partners/'+p.file;
   const local=existsSync(path.join(process.cwd(),'public',archived))?archived:'assets/partners/'+p.file;
   const ready=existsSync(path.join(process.cwd(),'public',local));
   return <Link className="partner-logo-card" href={p.href} key={p.name}>
    {ready&&<img src={'/'+local} alt={p.name} width={200} height={112} loading="lazy"/>}
    <strong>{p.name}</strong><span>{p.role}</span>
   </Link>;
 })}</div>;
}
