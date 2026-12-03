import { existsSync } from 'node:fs';
import path from 'node:path';

const names=['pppsklogo','heroimage','building','books','compass','servicesbg','greenbg','Obreal'] as const;
export function asset(name:typeof names[number]):string {
  for (const directory of ['assets/images','ppps-reference/assets/home']) {
    const file=directory+'/'+name+'.webp';
    if(existsSync(path.join(process.cwd(),'public',file)))return '/'+file;
  }
  return '/assets/preview-image.svg';
}
