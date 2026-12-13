import fs from 'node:fs';
import path from 'node:path';
import {nativeRoutes as native} from '../native-routes.mjs';
export function referenceFile(source:string):string|null{
 if(native.has(source)||!/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(source)||/^\/(?:admin|account|api|editorial)(?:\/|$)/.test(source))return null;
 try{const root=path.join(process.cwd(),'public','ppps-reference');const routes=JSON.parse(fs.readFileSync(path.join(root,'routes.json'),'utf8')) as {source:string;destination:string}[];const entry=routes.find(r=>r.source===source);if(!entry||!/^\/ppps-reference\/pages\/[a-zA-Z0-9_./-]+\.html$/.test(entry.destination))return null;const filename=path.resolve(process.cwd(),'public',entry.destination.slice(1));const allowed=path.join(root,'pages')+path.sep;if(!filename.startsWith(allowed))return null;if(source.startsWith('/academy/')&&/Request a Corporate Training Proposal/i.test(fs.readFileSync(filename,'utf8'))&&/<form\b/i.test(fs.readFileSync(filename,'utf8')))return null;return filename;}catch{return null;}
}
