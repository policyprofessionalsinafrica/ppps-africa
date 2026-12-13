import 'server-only';
import {authConfig} from './auth-config';
import type {CohortRow} from './restored-types';

// Public clients lack table grants. Keep privileged reads limited to published fields and rows.
async function publishedRows<T>(path:string):Promise<T[]> {
 const {url}=authConfig();
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
 if(!key)throw new Error('Innovation settings unavailable');
 const headers:Record<string,string>={apikey:key};
 if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
 const response=await fetch(url+'/rest/v1/'+path,{headers,cache:'no-store',signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw new Error('Unable to load published innovation data');
 return response.json();
}

export function publicInnovationChallenges(){
 return publishedRows<CohortRow>('ppps_cohorts?select=id,name,theme,objectives,eligibility_criteria,application_guidelines,opens_at,closes_at,application_fee_minor,fee_timing,awards,supporting_requirements,evaluation_criteria,status,published_at&status=eq.active&published_at=not.is.null&archived_at=is.null&order=opens_at.desc.nullslast&limit=100');
}

export async function publicInnovationCategories(challenge:string){
 const rows=await publishedRows<{name:string}>('ppps_cohort_categories?select=name,ppps_cohorts!inner(id)&ppps_cohorts.status=eq.active&ppps_cohorts.published_at=not.is.null&ppps_cohorts.archived_at=is.null&cohort_id=eq.'+encodeURIComponent(challenge)+'&order=position&limit=100');
 return rows.map(row=>row.name).filter(Boolean);
}
