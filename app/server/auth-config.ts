const DEFAULT_URL='https://tenvmxndkloegzqqtyzo.supabase.co';
const DEFAULT_KEY="sb_publishable_tRxPYqKxtSZBnXaQJSbDvw_2Ns8nru3";
// This deployment is dedicated to the PPPSK project. Never forward credentials to another host.
function clean(value:string|undefined){return (value??'').trim().replace(/^(['"])(.*)\1$/,'$2').trim();}
export function authConfig(){
 const configuredUrl=clean(process.env.SUPABASE_URL)||clean(process.env.NEXT_PUBLIC_SUPABASE_URL);
 let projectMatches=true;
 if(configuredUrl){try{const candidate=new URL(configuredUrl);projectMatches=candidate.origin===DEFAULT_URL&&!candidate.username&&!candidate.password;}catch{projectMatches=false;}}
 const configuredKey=clean(process.env.SUPABASE_PUBLISHABLE_KEY)||clean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)||clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
 // A verified checked-in publishable key is intentionally non-secret and only grants RLS-restricted access.
 // Use a runtime override only when it is a valid publishable key for the intended configured origin.
 const modern=/^sb_publishable_[A-Za-z0-9_-]+$/.test(configuredKey);
 let legacy=false;
 if(!modern&&/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(configuredKey)){try{const claims=JSON.parse(Buffer.from(configuredKey.split('.')[1],'base64url').toString('utf8'));legacy=claims.role==='anon'&&claims.ref==='tenvmxndkloegzqqtyzo';}catch{}}
 return {url:DEFAULT_URL,key:projectMatches&&(modern||legacy)?configuredKey:DEFAULT_KEY};
}
export function authConnectionCategory(error:unknown):'timeout'|'dns'|'tls'|'network'|'other'{
 const e=error as {name?:string;code?:string;cause?:{code?:string}}|null;
 const code=e?.cause?.code??e?.code??'';
 if(e?.name==='TimeoutError'||['UND_ERR_CONNECT_TIMEOUT','UND_ERR_HEADERS_TIMEOUT','UND_ERR_BODY_TIMEOUT','ETIMEDOUT'].includes(code))return 'timeout';
 if(['ENOTFOUND','EAI_AGAIN','ENODATA'].includes(code))return 'dns';
 if(/^(ERR_TLS_|CERT_|UNABLE_TO_|SELF_SIGNED_)/.test(code)||code==='DEPTH_ZERO_SELF_SIGNED_CERT')return 'tls';
 if(['ECONNREFUSED','ECONNRESET','ENETUNREACH','EHOSTUNREACH','UND_ERR_SOCKET'].includes(code))return 'network';
 return 'other';
}
export const ACCESS_COOKIE='ppps_access';
export const REFRESH_COOKIE='ppps_remember';
export const REMEMBER_SECONDS=30*24*60*60;
// Admins renew while active: refresh cookie lives 30 min between renewals, and the whole session ends 12 h after sign-in.
export const ADMIN_REFRESH_COOKIE='ppps_admin_rt';
export const ADMIN_SINCE_COOKIE='ppps_admin_since';
export const ADMIN_IDLE_SECONDS=30*60;
export const ADMIN_MAX_SECONDS=12*60*60;
export const sessionCookie={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict' as const,path:'/'};
