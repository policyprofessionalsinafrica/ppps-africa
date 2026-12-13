import {authConfig} from './auth-config';
import type {CohortRow} from './restored-types';

export async function publicInnovationChallenges():Promise<CohortRow[]>{
 try{const {url,key}=authConfig();const r=await fetch(url+'/rest/v1/ppps_cohorts?select=id,name,theme,objectives,eligibility_criteria,application_guidelines,opens_at,closes_at,application_fee_minor,fee_timing,awards,supporting_requirements,evaluation_criteria,status,published_at&status=eq.active&published_at=not.is.null&archived_at=is.null&order=opens_at.desc.nullslast&limit=100',{headers:{apikey:key},cache:'no-store',signal:AbortSignal.timeout(10000)});if(!r.ok)return [];const rows=await r.json();return Array.isArray(rows)?rows as CohortRow[]:[];}catch{return [];}
}
export async function publicInnovationCategories(challenge:string):Promise<string[]>{
 try{const {url,key}=authConfig();const r=await fetch(url+'/rest/v1/ppps_cohort_categories?select=name&cohort_id=eq.'+encodeURIComponent(challenge)+'&order=position&limit=100',{headers:{apikey:key},cache:'no-store',signal:AbortSignal.timeout(8000)});if(!r.ok)return [];const rows=await r.json();return Array.isArray(rows)?rows.map((x:{name?:unknown})=>String(x.name??'')).filter(Boolean):[];}catch{return [];}
}
