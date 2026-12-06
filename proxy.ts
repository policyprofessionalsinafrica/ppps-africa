import {NextResponse,type NextRequest} from 'next/server';
import {referenceFile} from './app/server/reference-routes';
import {authConfig,ACCESS_COOKIE,REFRESH_COOKIE,REMEMBER_SECONDS,sessionCookie,ADMIN_REFRESH_COOKIE,ADMIN_SINCE_COOKIE,ADMIN_IDLE_SECONDS,ADMIN_MAX_SECONDS} from './app/server/auth-config';
export async function proxy(req:NextRequest){
 const refresh=req.cookies.get(REFRESH_COOKIE)?.value;
 const access=req.cookies.get(ACCESS_COOKIE)?.value;
 const isCaptured=(req.method==='GET'||req.method==='HEAD')&&(access||refresh)&&referenceFile(req.nextUrl.pathname);
 function next(headers?:Headers){if(isCaptured){const url=req.nextUrl.clone();url.pathname='/api/public-page/site'+(req.nextUrl.pathname==='/'?'':req.nextUrl.pathname);const res=NextResponse.rewrite(url,headers?{request:{headers}}:undefined);res.headers.set('Cache-Control','private, no-store, no-transform');return res;}const response=NextResponse.next(headers?{request:{headers}}:undefined);if(access||refresh)response.headers.set('Cache-Control','private, no-store, no-transform');return response;}
 const adminRt=req.cookies.get(ADMIN_REFRESH_COOKIE)?.value;
 if(!access&&adminRt&&adminRt.length<=2048&&!req.headers.has('next-router-prefetch')&&req.headers.get('purpose')!=='prefetch'&&!req.headers.get('sec-purpose')?.includes('prefetch')){
  const since=Number(req.cookies.get(ADMIN_SINCE_COOKIE)?.value);const age=Math.floor(Date.now()/1000)-since;
  const endAdmin=()=>{const response=next();response.cookies.delete(ADMIN_REFRESH_COOKIE);response.cookies.delete(ADMIN_SINCE_COOKIE);return response;};
  if(!Number.isFinite(since)||age<0||age>=ADMIN_MAX_SECONDS)return endAdmin();
  const {url,key}=authConfig();
  try{
   const r=await fetch(url+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:adminRt}),cache:'no-store',signal:AbortSignal.timeout(8000)});
   if(!r.ok){if(r.status===400||r.status===401)return endAdmin();return next();}
   const d=await r.json();
   if(typeof d.access_token!=='string'||typeof d.refresh_token!=='string')return next();
   const u=d.user;
   if(!u?.id||!u.email_confirmed_at||u.is_anonymous||u.app_metadata?.ppps_role!=='super_admin')return endAdmin();
   const seconds=Math.min(900,Number(d.expires_in)||900);if(seconds<=0)return next();
   const remaining=Math.max(1,Math.min(ADMIN_IDLE_SECONDS,ADMIN_MAX_SECONDS-age));
   req.cookies.set(ACCESS_COOKIE,d.access_token);req.cookies.set(ADMIN_REFRESH_COOKIE,d.refresh_token);
   const response=next(new Headers(req.headers));
   response.cookies.set(ACCESS_COOKIE,d.access_token,{...sessionCookie,maxAge:Math.min(seconds,remaining)});
   response.cookies.set(ADMIN_REFRESH_COOKIE,d.refresh_token,{...sessionCookie,maxAge:remaining});
   response.headers.set('Cache-Control','private, no-store');
   return response;
  }catch{return next();}
 }
 if(access||!refresh||refresh.length>2048)return next();
 // Speculative requests must not rotate a member's refresh token. Actual navigation refreshes it.
 if(req.headers.has('next-router-prefetch')||req.headers.get('purpose')==='prefetch'||req.headers.get('sec-purpose')?.includes('prefetch'))return next();
 const {url,key}=authConfig();
 try{
  const r=await fetch(url+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:refresh}),cache:'no-store',signal:AbortSignal.timeout(8000)});
  if(!r.ok){const response=next();if(r.status===400||r.status===401){response.cookies.delete(REFRESH_COOKIE);response.cookies.delete(ACCESS_COOKIE);}return response;}
  const d=await r.json();
  if(typeof d.access_token!=='string'||typeof d.refresh_token!=='string')return next();
  let user=d.user;
  if(!user?.id||!user.email_confirmed_at){const verified=await fetch(url+'/auth/v1/user',{headers:{apikey:key,Authorization:'Bearer '+d.access_token},cache:'no-store',signal:AbortSignal.timeout(8000)});if(!verified.ok)return next();user=await verified.json();}
  if(!user.id||!user.email_confirmed_at||user.is_anonymous||user.app_metadata?.ppps_role==='super_admin'){const response=next();response.cookies.delete(REFRESH_COOKIE);return response;}
  const seconds=Math.min(900,Number(d.expires_in)||900);if(seconds<=0)return next();
  req.cookies.set(ACCESS_COOKIE,d.access_token);req.cookies.set(REFRESH_COOKIE,d.refresh_token);
  const response=next(new Headers(req.headers));
  response.cookies.set(ACCESS_COOKIE,d.access_token,{...sessionCookie,maxAge:seconds});
  response.cookies.set(REFRESH_COOKIE,d.refresh_token,{...sessionCookie,maxAge:REMEMBER_SECONDS});
  response.headers.set('Cache-Control','private, no-store');
  return response;
 }catch{return next();}
}
export const config={matcher:['/((?!api/|_next/|ppps-reference/|icons/|.*\\.[^/]+$).*)','/api/account/:path*','/api/invoices/:path*']};
