import {authConfig} from './auth-config';

export type ConferenceSubmissionWindow={accept:boolean;opens_at:string;deadline:string;fee_kes:string;fee_usd:string};

/** Read only the public-facing conference submission settings; the service key stays server-side. */
export async function conferenceSubmissionWindow():Promise<ConferenceSubmissionWindow|null>{
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
 if(!key)return null;
 try{
  const {url}=authConfig();
  // Supabase sb_secret keys authenticate through `apikey`; they are not JWTs and
  // must not be sent as an Authorization bearer token.
  const response=await fetch(url+'/rest/v1/ppps_conference_config?select=data&id=eq.1&limit=1',{headers:{apikey:key,...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{})},cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(!response.ok)return null;
  const rows=await response.json() as {data?:Record<string,unknown>}[];
  const data=rows[0]?.data;
  if(!data||typeof data!=='object')return null;
  return {accept:data.accept===true||data.accept==='true',opens_at:typeof data.opens_at==='string'?data.opens_at:'',deadline:typeof data.deadline==='string'?data.deadline:'',fee_kes:typeof data.fee_kes==='string'||typeof data.fee_kes==='number'?String(data.fee_kes):'0',fee_usd:typeof data.fee_usd==='string'||typeof data.fee_usd==='number'?String(data.fee_usd):'0'};
 }catch{return null;}
}

function parseEastAfricaTime(value:string):number|null{
 if(!value)return null;
 const zoned=/Z$|[+-]\d{2}:?\d{2}$/i.test(value);
 const normalized=zoned?value:value.length===10?value+'T00:00:00+03:00':value+'+03:00';
 const timestamp=Date.parse(normalized);
 return Number.isFinite(timestamp)?timestamp:null;
}

export function conferenceSubmissionsOpen(config:ConferenceSubmissionWindow|null,now=Date.now()):boolean{
 if(!config?.accept)return false;
 const opens=parseEastAfricaTime(config.opens_at),deadline=parseEastAfricaTime(config.deadline);
 if(config.opens_at&&!opens||config.deadline&&!deadline)return false;
 return (opens===null||now>=opens)&&(deadline===null||now<=deadline);
}

export function conferenceDateLabel(value:string):string{
 const timestamp=parseEastAfricaTime(value);
 if(timestamp===null)return 'TBA';
 return new Intl.DateTimeFormat('en-KE',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',timeZone:'Africa/Nairobi'}).format(timestamp)+' EAT';
}
