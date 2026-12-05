const DEFAULT_URL='https://tenvmxndkloegzqqtyzo.supabase.co';
const DEFAULT_KEY="sb_publishable_tRxPYqKxtSZBnXaQJSbDvw_2Ns8nru3";
export function authConfig(){const url=process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL||DEFAULT_URL;const key=process.env.SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||DEFAULT_KEY;return {url:new URL(url).origin,key};}
export const ACCESS_COOKIE='ppps_access';
export const REFRESH_COOKIE='ppps_remember';
export const REMEMBER_SECONDS=30*24*60*60;
export const sessionCookie={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict' as const,path:'/'};
