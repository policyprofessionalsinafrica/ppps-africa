import {currentSession,getRestoredRows} from './session';
import type {HeaderAccount} from './account-header.mjs';
export async function headerAccount():Promise<HeaderAccount|null>{
 const session=await currentSession();
 if(!session)return null;
 if(session.admin)return {name:'Admin',admin:true};
 const rows=await getRestoredRows<{full_name:string}>(session,'ppps_members','select=full_name&owner_user_id=eq.'+encodeURIComponent(session.user.id)+'&archived_at=is.null&limit=2');
 return {name:rows?.length===1?rows[0].full_name:'My account',admin:false};
}
