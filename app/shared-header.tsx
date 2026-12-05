import fs from 'node:fs';
import path from 'node:path';
import {renderSharedHeader} from '../scripts/shared-header.mjs';
import {asset} from './home-assets';
import {headerAccount} from './server/header-account';
import {withAccountHeader} from './server/account-header.mjs';
export async function SharedHeader(){
 const file=path.join(process.cwd(),'public','ppps-reference','shared-header.html');
 const html=fs.existsSync(file)?fs.readFileSync(file,'utf8'):renderSharedHeader(asset('pppsklogo'));
 const account=await headerAccount();
 return <div className="ppps-native-header" dangerouslySetInnerHTML={{__html:withAccountHeader(html,account)}}/>;
}
