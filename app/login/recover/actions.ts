'use server';
import {requestPasswordRecovery,completePasswordRecovery} from '../../server/session';
export type RecoveryState={ok:boolean;message:string};
const validEmail=(s:string)=>s.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
export async function startRecovery(_state:RecoveryState,form:FormData):Promise<RecoveryState>{
 if(process.env.PPPS_RECOVERY_ENABLED!=='1')return {ok:false,message:'Email recovery is not configured yet. Contact the Secretariat.'};
 const email=String(form.get('email')??'').trim();if(!validEmail(email))return {ok:false,message:'Enter a valid email address.'};
 await requestPasswordRecovery(email);return {ok:true,message:'If an eligible account exists and email service is available, a recovery code will arrive. Check your inbox or contact the Secretariat.'};
}
export async function finishRecovery(_state:RecoveryState,form:FormData):Promise<RecoveryState>{
 if(process.env.PPPS_RECOVERY_ENABLED!=='1'&&form.get('mode')!=='invite')return {ok:false,message:'Email recovery is not configured yet.'};
 const email=String(form.get('email')??'').trim(),token=String(form.get('code')??'').trim(),password=String(form.get('password')??''),confirm=String(form.get('confirm')??'');
 if(!validEmail(email)||!/^\d{6,10}$/.test(token)||password.length<12||password.length>128||password!==confirm)return {ok:false,message:'Enter the recovery code and matching passwords of 12–128 characters.'};
 const mode=form.get('mode')==='invite'?'invite':'recovery';const ok=await completePasswordRecovery(email,token,password,mode);return {ok,message:ok?'Password changed. Sign in using your new password.':'Recovery failed. Request a fresh code or contact the Secretariat.'};
}
