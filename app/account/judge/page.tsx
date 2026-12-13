import {redirect} from 'next/navigation';
import {currentSession,getRestoredRows} from '../../server/session';
import type {CohortRow,InnovationAssignment,InnovationEvaluation,SubmissionRecord} from '../../server/restored-types';
import {JudgeAssignments} from './scorecard';

export const dynamic='force-dynamic';
export const metadata={title:'Innovation Judge Portal · PPPSK',robots:{index:false,follow:false}};
export default async function JudgePortal(){
 const session=await currentSession();if(!session)redirect('/login?next=%2Faccount%2Fjudge');if(session.admin)redirect('/admin/innovation');
 const assignments=await getRestoredRows<InnovationAssignment>(session,'ppps_innovation_assignments','select=id,submission_id,reviewer_id,stage_name,created_at&order=created_at.desc&limit=100');
 if(!assignments)return <section className="ppsk-page"><h1>Judge Portal</h1><p role="alert">Your assignments could not be loaded. Confirm that your account is linked to an approved PPPSK judge profile.</p></section>;
 const subIds=[...new Set(assignments.map(x=>x.submission_id))],assignmentIds=assignments.map(x=>x.id);
 if(!subIds.length)return <JudgeAssignments assignments={[]} submissions={[]} cohorts={[]} evaluations={[]}/>;
 const [submissions,evaluations]=await Promise.all([
  getRestoredRows<SubmissionRecord>(session,'ppps_conference_submissions','select=*&kind=eq.innovation&id=in.('+subIds.join(',')+')&limit=100'),
  assignmentIds.length?getRestoredRows<InnovationEvaluation>(session,'ppps_innovation_evaluations','select=id,assignment_id,conflict_declared,conflict_note,scores,total_score,comments,recommendation,completed_at&assignment_id=in.('+assignmentIds.join(',')+')&limit=100'):Promise.resolve([])
 ]);
 const challengeIds=[...new Set((submissions??[]).map(x=>x.cohort_id).filter((x):x is string=>Boolean(x)))];
 const cohorts=challengeIds.length?await getRestoredRows<CohortRow>(session,'ppps_cohorts','select=id,name,evaluation_criteria,theme&id=in.('+challengeIds.join(',')+')&limit=100'):[];
 return <JudgeAssignments assignments={assignments} submissions={submissions??[]} cohorts={cohorts??[]} evaluations={evaluations??[]}/>;
}
