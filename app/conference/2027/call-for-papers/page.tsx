import SubmissionCall from '../submission-call';

export const dynamic='force-dynamic';
export const metadata={title:'Call for Papers · ICPPI 2027 | PPPSK',description:'Submit original policy research, policy briefs, and case studies for ICPPI 2027.'};

export default function Page(){
 return <SubmissionCall kind="paper"/>;
}
