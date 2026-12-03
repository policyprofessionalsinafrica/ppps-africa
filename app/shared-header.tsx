import fs from 'node:fs';
import path from 'node:path';
import {renderSharedHeader} from '../scripts/shared-header.mjs';
import {asset} from './home-assets';
export function SharedHeader(){
 const file=path.join(process.cwd(),'public','ppps-reference','shared-header.html');
 const html=fs.existsSync(file)?fs.readFileSync(file,'utf8'):renderSharedHeader(asset('pppsklogo'));
 return <div className="ppps-native-header" dangerouslySetInnerHTML={{__html:html}}/>;
}
