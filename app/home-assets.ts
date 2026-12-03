import { existsSync } from 'node:fs';
import path from 'node:path';

const originals = {pppsklogo:'pppsklogo.png',heroimage:'heroimage.png',building:'building.png',books:'books.png',compass:'compass.png',servicesbg:'servicesbg.png',greenbg:'greenbg.png',Obreal:'Obreal.jpeg'} as const;
export function asset(name:keyof typeof originals):string {
  const file = name+'.webp';
  return existsSync(path.join(process.cwd(),'public','assets','images',file)) ? '/assets/images/'+file : 'https://pppsk.org/assets/images/'+originals[name];
}
