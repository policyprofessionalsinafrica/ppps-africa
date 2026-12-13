import type {CohortRow} from '../server/restored-types';

export type ChallengeWindowState='open'|'upcoming'|'closed';

export function challengeWindowState(challenge:Pick<CohortRow,'status'|'published_at'|'archived_at'|'opens_at'|'closes_at'>,now=Date.now()):ChallengeWindowState{
 if(challenge.status!=='active'||!challenge.published_at||challenge.archived_at)return 'closed';
 const opens=challenge.opens_at?Date.parse(challenge.opens_at):null;
 const closes=challenge.closes_at?Date.parse(challenge.closes_at):null;
 if(challenge.opens_at&&(!Number.isFinite(opens)))return 'closed';
 if(challenge.closes_at&&(!Number.isFinite(closes)))return 'closed';
 if(opens!==null&&opens>now)return 'upcoming';
 if(closes!==null&&closes<now)return 'closed';
 return 'open';
}

export function dateLabel(v?:string|null){return v?new Intl.DateTimeFormat('en-KE',{dateStyle:'medium',timeZone:'Africa/Nairobi'}).format(new Date(v)):'';}
