import {NextResponse,type NextRequest} from 'next/server';
import {authConfig,ACCESS_COOKIE,REFRESH_COOKIE,REMEMBER_SECONDS,sessionCookie} from './app/server/auth-config';
export async function proxy(req:NextRequest){
 const refresh=req.cookies.get(REFRESH_COOKIE)?.value;
 if(req.cookies.has(ACCESS_COOKIE)||!refresh||refresh.length>2048)return NextResponse.next();
 const {url,key}=authConfig();
 try{
  const r=await fetch(url+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:refresh}),cache:'no-store',signal:AbortSignal.timeout(8000)});
  if(!r.ok){const next=NextResponse.next();if(r.status===400||r.status===401){next.cookies.delete(REFRESH_COOKIE);next.cookies.delete(ACCESS_COOKIE);}return next;}
  const d=await r.json();
  if(typeof d.access_token!=='string'||typeof d.refresh_token!=='string')return NextResponse.next();
  const verified=await fetch(url+'/auth/v1/user',{headers:{apikey:key,Authorization:'Bearer '+d.access_token},cache:'no-store',signal:AbortSignal.timeout(8000)});
  if(!verified.ok)return NextResponse.next();
  const user=await verified.json();
  if(!user.id||!user.email_confirmed_at||user.is_anonymous||user.app_metadata?.ppps_role==='super_admin'){const next=NextResponse.next();next.cookies.delete(REFRESH_COOKIE);return next;}
  const seconds=Math.min(900,Number(d.expires_in)||900);if(seconds<=0)return NextResponse.next();
  req.cookies.set(ACCESS_COOKIE,d.access_token);req.cookies.set(REFRESH_COOKIE,d.refresh_token);
  const response=NextResponse.next({request:{headers:new Headers(req.headers)}});
  response.cookies.set(ACCESS_COOKIE,d.access_token,{...sessionCookie,maxAge:seconds});
  response.cookies.set(REFRESH_COOKIE,d.refresh_token,{...sessionCookie,maxAge:REMEMBER_SECONDS});
  response.headers.set('Cache-Control','private, no-store');
  return response;
 }catch{return NextResponse.next();}
}
export const config={matcher:['/account/:path*','/register','/login','/api/account/:path*','/api/invoices/:path*']};
