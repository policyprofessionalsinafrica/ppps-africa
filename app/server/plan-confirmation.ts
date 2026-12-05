export const individualPlanIds=['student','graduate','associate','professional','fellow'] as const;
export function planConfirmationPath(id:string){return individualPlanIds.some(x=>x===id)?'/plans/confirm?plan='+id:'/plans';}
export function loginDestination(next:unknown){
 if(next==='plans')return '/plans';
 if(typeof next==='string'&&next.startsWith('plan:'))return planConfirmationPath(next.slice(5));
 return '/account';
}
