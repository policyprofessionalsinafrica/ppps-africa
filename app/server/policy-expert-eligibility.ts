import type {MemberProfile,MemberRecord} from './restored-types';
const eligibleTiers=new Set(['professional member','senior professional','senior professional member','fellow','fellow member','honorary member']);
export function isPolicyExpertEligible(member:MemberRecord|null,profile:MemberProfile|null,today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Nairobi'})){
 if(!member||member.archived_at||member.legacy_status!=='active'||!eligibleTiers.has((member.membership_tier??'').trim().toLowerCase()))return false;
 if(profile?.active_from&&profile.active_from>today)return false;
 return !profile?.expires_on||profile.expires_on>=today;
}
