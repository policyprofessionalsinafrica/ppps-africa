export const plans=[
 {id:'student',tier:'Student Member',title:'Student Member',designation:'SPPSK',fee:250000,description:'For students building foundations for a career in public policy.'},
 {id:'graduate',tier:'Graduate Member',title:'Graduate Member',designation:'GRAD.PPSK',fee:350000,description:'For recent graduates in policy and governance fields.'},
 {id:'associate',tier:'Associate Member',title:'Associate Member',designation:'APPSK',fee:450000,description:'For early-career policy professionals seeking mentorship and connections.'},
 {id:'professional',tier:'Professional Member',title:'Professional Member',designation:'MPPSK',fee:750000,description:'For practitioners, consultants, researchers and lecturers.'},
 {id:'fellow',tier:'Fellow',title:'Fellow Member',designation:'FPPSK',fee:2500000,description:'For distinguished professionals with exceptional leadership and contribution to policy.'}
] as const;
export function planById(id:string){return plans.find(p=>p.id===id);}
export type CheckoutOrder={reference:string;member_id:string;owner_user_id:string;tier:string;amount_minor:number;currency:'KES';mode:'test'|'live';cycle_key:string;invoice_number:string|null;status:'pending'|'verified'|'review_required';created_at:string;verified_at:string|null};
export const orderFields='reference,member_id,owner_user_id,tier,amount_minor,currency,mode,cycle_key,invoice_number,status,created_at,verified_at';
