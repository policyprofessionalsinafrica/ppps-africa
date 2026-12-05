import fs from 'node:fs/promises';
import {referenceFile} from '../../../server/reference-routes';
import {headerAccount} from '../../../server/header-account';
import {withAccountHeader} from '../../../server/account-header.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store, no-transform','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'"};
export async function GET(_req:Request,{params}:{params:Promise<{segments:string[]}>}){
 const {segments}=await params;
 if(segments[0]!=='site')return new Response('Not found',{status:404,headers});
 const source='/'+segments.slice(1).join('/');
 const filename=referenceFile(source);
 if(!filename)return new Response('Not found',{status:404,headers});
 try{const html=await fs.readFile(filename,'utf8');return new Response(withAccountHeader(html,await headerAccount()),{headers});}catch{return new Response('Page unavailable',{status:503,headers});}
}
