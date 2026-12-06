export const individualPlanIds=['student','graduate','associate','professional','fellow'] as const;
export function planConfirmationPath(id:string){return individualPlanIds.some(x=>x===id)?'/plans/confirm?plan='+id:'/plans';}
export function loginDestination(next:unknown){
 if(next==='plans')return '/plans';
 if(next==='corporate-training')return '/academy/corporate-training-proposal';
 if(typeof next==='string'&&next.startsWith('plan:'))return planConfirmationPath(next.slice(5));
 return '/account';
}

export function validPlanId(value:unknown):value is typeof individualPlanIds[number]{return typeof value==='string'&&individualPlanIds.some(x=>x===value);}
export function registrationPath(value:unknown){return validPlanId(value)?'/register?plan='+value:'/register';}
export function safeRegistrationNext(value:unknown):value is string{
 return value==='/account?welcome=1'||(typeof value==='string'&&individualPlanIds.some(id=>value===registrationPath(id)));
}
