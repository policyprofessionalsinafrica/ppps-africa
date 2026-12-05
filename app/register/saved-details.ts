import type {MemberProfile} from '../server/restored-types';
export type SavedDetails={firstName:string;lastName:string;profile:Omit<MemberProfile,'member_id'|'applied_on'|'active_from'|'expires_on'|'supporting_documents'>|null};
export function splitSavedName(value:string){const [firstName='',...rest]=value.trim().split(/\s+/);return {firstName,lastName:rest.join(' ')};}
export function withSavedOption(options:readonly string[],saved?:string|null):string[]{return saved&&!options.includes(saved)?[...options,saved]:[...options];}
export function withSavedExpertise(options:readonly string[],saved?:string[]|null):string[]{return [...new Set([...options,...(saved??[]).filter(v=>typeof v==='string'&&v.trim()&&v.length<=100)])];}
