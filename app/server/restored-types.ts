export type MemberRecord={source_record_id:string;full_name:string;email:string;membership_tier:string|null;annual_fee_minor:number|null;legacy_status:string;membership_number:string|null;joined_on:string};
export type ProgrammeRecord={slug:string;title:string;pillar:string;eligibility:string;mode:'physical_hybrid'|'e_learning'};
export type CourseModule={programme_slug:string;position:number;title:string};
export type EventRecord={source_id:string;title:string;paid:boolean;status:string;starts_on:string;venue:string};
export type RestoredData={members?:MemberRecord[]|null;programmes?:ProgrammeRecord[]|null;events?:EventRecord[]|null;courseModules?:CourseModule[]|null;detail?:string};
export const memberPaths=['/admin/members','/admin/members/pending','/admin/member-support','/admin/member-invoicing'];
export const programmePaths=['/admin/academy/programmes','/admin/academy/e-learning/programmes'];
export function label(v:string){return v.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());}
