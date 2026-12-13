import {redirect} from 'next/navigation';
import {currentSession,getRestoredRows} from '../../server/session';
import type {CohortRow,InnovationAssignment,InnovationEvaluation,SubmissionRecord} from '../../server/restored-types';
import {JudgeAssignments} from './scorecard';

export const dynamic='force-dynamic';
export const metadata={title:'Innovation Judge Portal · PPPSK',robots:{index:false,follow:false}};
function JudgePortalIssue(){return <main className="ppsk-page il-judge-page"><header className="il-judge-hero"><div><p className="il-judge-eyebrow">PPPSK INNOVATION LAB <span>·</span> JUDGE PORTAL</p><h1>Your review desk</h1><p>A secure workspace for your assigned innovation challenge applications.</p></div><div className="il-judge-hero-stamp" aria-hidden="true"><span>PPPSK</span><b>✳</b><small>PUBLIC POLICY<br/>INNOVATION</small></div></header><section className="il-judge-issue-card" role="alert"><span className="il-judge-issue-icon" aria-hidden="true">↻</span><div><p className="il-judge-eyebrow">WE COULDN’T LOAD YOUR REVIEWS</p><h2>Your judge workspace is temporarily unavailable</h2><p>If your judge profile was recently approved or linked, sign out and back in before retrying. If the problem continues, contact PPPSK support and ask them to confirm your judge account is linked.</p><div className="il-judge-issue-actions"><a className="il-judge-retry" href="/account/judge">Reload my workspace <span aria-hidden="true">→</span></a><a className="il-judge-help" href="/contact">Contact PPPSK</a></div></div></section><p className="il-judge-privacy">Your assigned applications and evaluation responses are visible only to authorised reviewers and Innovation Lab staff.</p></main>}
export default async function JudgePortal(){
 const session=await currentSession();if(!session)redirect('/login?next=%2Faccount%2Fjudge');if(session.admin)redirect('/admin/innovation');
 const assignments=await getRestoredRows<InnovationAssignment>(session,'ppps_innovation_assignments','select=id,submission_id,reviewer_id,stage_name,created_at&order=created_at.desc&limit=100');
 if(!assignments)return <JudgePortalIssue/>;
 const subIds=[...new Set(assignments.map(x=>x.submission_id))],assignmentIds=assignments.map(x=>x.id);
 if(!subIds.length)return <JudgeAssignments assignments={[]} submissions={[]} cohorts={[]} evaluations={[]}/>;
 const [submissions,evaluations]=await Promise.all([
  getRestoredRows<SubmissionRecord>(session,'ppps_conference_submissions','select=*&kind=eq.innovation&id=in.('+subIds.join(',')+')&limit=100'),
  assignmentIds.length?getRestoredRows<InnovationEvaluation>(session,'ppps_innovation_evaluations','select=id,assignment_id,conflict_declared,conflict_note,scores,total_score,comments,recommendation,completed_at&assignment_id=in.('+assignmentIds.join(',')+')&limit=100'):Promise.resolve([])
 ]);
 if(!submissions||!evaluations)return <JudgePortalIssue/>;
 const challengeIds=[...new Set((submissions??[]).map(x=>x.cohort_id).filter((x):x is string=>Boolean(x)))];
 const cohorts=challengeIds.length?await getRestoredRows<CohortRow>(session,'ppps_cohorts','select=id,name,evaluation_criteria,theme&id=in.('+challengeIds.join(',')+')&limit=100'):[];
 if(challengeIds.length&&!cohorts)return <JudgePortalIssue/>;
 return <JudgeAssignments assignments={assignments} submissions={submissions??[]} cohorts={cohorts??[]} evaluations={evaluations??[]}/>;
}
