const uuid=/^[0-9a-f-]{36}$/i;
/** Remember which session a new visitor wanted, then send them to create an account (membership plan first). */
export function GET(request:Request){
 const offering=new URL(request.url).searchParams.get('offering')??'';
 const ok=uuid.test(offering);
 const headers=new Headers({Location:ok?'/plans':'/register','Cache-Control':'no-store'});
 if(ok)headers.append('Set-Cookie','ppps_enrol_return='+offering+'; Path=/; Max-Age=7200; HttpOnly; Secure; SameSite=Lax');
 return new Response(null,{status:303,headers});
}
