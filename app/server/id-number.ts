import {createHmac} from 'node:crypto';
// Identity numbers are never stored. The server keeps only a keyed HMAC-SHA256
// (for matching/duplicate checks) and the last 3 characters (for display).
// A plain hash is not enough: Kenyan ID numbers have few digits and could be
// brute-forced, so the secret PPPS_ID_HASH_KEY must stay out of the database.
export const idTypes=['National ID','Passport','Other'] as const;
export type IdType=typeof idTypes[number];
const formats:Record<IdType,RegExp>={'National ID':/^[0-9]{6,10}$/,'Passport':/^[A-Z0-9]{6,12}$/,'Other':/^[A-Z0-9]{4,20}$/};
export function normalizeIdNumber(value:string){return value.toUpperCase().replace(/[\s\-/.]/g,'');}
export function validIdNumber(type:string,value:string):type is IdType{return (idTypes as readonly string[]).includes(type)&&formats[type as IdType].test(normalizeIdNumber(value));}
export function idHashKey(env:Record<string,string|undefined>=process.env){
 const key=env.PPPS_ID_HASH_KEY?.trim();if(key&&key.length>=32)return key;
 // Fallback so applications keep working when PPPS_ID_HASH_KEY is not configured: a stable key derived from the server-only service key.
 // Set PPPS_ID_HASH_KEY explicitly (32+ random characters) and never change it afterwards.
 const service=env.SUPABASE_SERVICE_ROLE_KEY?.trim();
 return service&&service.length>=32?createHmac('sha256',service).update('ppps-id-hash-key-v1').digest('hex'):null;
}
export function protectIdNumber(type:IdType,value:string,key:string){
 const normalized=normalizeIdNumber(value);
 return {id_number_hmac:createHmac('sha256',key).update('ppps-id-v1|'+type+'|'+normalized).digest('hex'),id_number_hint:normalized.slice(-3)};
}
