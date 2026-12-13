export const individualPlanIds=['student','graduate','associate','professional','fellow'] as const;
export function planConfirmationPath(id:string){return individualPlanIds.some(x=>x===id)?'/plans/confirm?plan='+id:'/plans';}
export function loginDestination(next:unknown){
 if(next==='plans')return '/plans';
 if(next==='corporate-training')return '/academy/corporate-training-proposal';
 if(typeof next==='string'&&next.startsWith('plan:'))return planConfirmationPath(next.slice(5));
 if(typeof next==='string'&&returnPaths.test(next))return next;
 return '/account';
}
// Pages a visitor may be sent back to after signing in. Strict allow-list: no other path or host is ever accepted.
const returnPaths=/^\/(?:journal\/(?:submit|desk|manage)|account\/request\?type=(?:account_access|membership_interest|conference_interest)|conference-register\?role=(?:delegate|author|innovator|reviewer|judge)|innovation-challenges\/[0-9a-f-]{36}|plans|events|events\/[a-z0-9-]{3,120}(?:\?ticket=[0-9a-f-]{36}&currency=(?:KES|USD)(?:&promo=[a-z0-9_-]{1,40})?)?|newsletter|academy\/enrol\?offering=[0-9a-f-]{36}(?:&currency=(?:KES|USD))?)$/i;
export function signInHref(path:string){return returnPaths.test(path)?'/login?next='+encodeURIComponent(path):'/login';}

export function validPlanId(value:unknown):value is typeof individualPlanIds[number]{return typeof value==='string'&&individualPlanIds.some(x=>x===value);}
export function registrationPath(value:unknown){return validPlanId(value)?'/register?plan='+value:'/register';}
export function safeRegistrationNext(value:unknown):value is string{
 return value==='/account?welcome=1'||(typeof value==='string'&&individualPlanIds.some(id=>value===registrationPath(id)));
}
