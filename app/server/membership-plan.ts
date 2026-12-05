export type PlanMembership={membership_tier:string|null;legacy_status:string;membership_number:string|null;archived_at?:string|null};
// Only unassigned new memberships need to choose a plan. Preserve legacy established memberships.
export function needsPlanSelection(member:PlanMembership|null):boolean{
 if(!member)return true;
 if(member.archived_at||member.membership_tier?.trim()||member.membership_number?.trim()||['active','expired'].includes(member.legacy_status))return false;
 return true;
}
