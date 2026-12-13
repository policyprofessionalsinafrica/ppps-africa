import SubmissionCall from '../submission-call';

export const dynamic='force-dynamic';
export const metadata={title:'Call for Innovations · ICPPI 2027 | PPPSK',description:'Submit a policy innovation for the International Conference on Public Policy & Innovation 2027.'};

export default function Page(){
 return <SubmissionCall kind="innovation"/>;
}
