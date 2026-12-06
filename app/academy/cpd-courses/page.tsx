import Link from 'next/link';
import {academyProgrammes} from '../../server/public-content';
import {ProgrammeGrid} from '../programme-grid';
export const metadata={title:'CPD Courses',description:'Every PPPSK Academy programme contributes to Continuing Professional Development.'};
export const dynamic='force-dynamic';
export default async function Page(){
 const rows=await academyProgrammes();
 return <main className="flex-grow"><section className="ppps-complete-page"><div className="ppps-page-hero"><div><h1>CPD Courses</h1><p>Participation in PPPSK Academy programmes contributes to Continuing Professional Development (CPD), supporting lifelong learning and the continuous enhancement of professional competence.</p></div></div>
 <div className="ppps-page-body">
  <p>Every programme offered by PPPSK Academy qualifies as Continuing Professional Development. Whether you are completing a certificate programme, attending a short course, or participating in an expert masterclass, your learning contributes to your professional growth and CPD record.</p>
  {rows===null?<p className="ppps-page-note" role="status">Programmes are unavailable right now. Please try again shortly.</p>:<ProgrammeGrid rows={rows} group/>}
  <div className="pg-cta"><Link href="/academy/training-calendar">View training calendar</Link><Link className="alt" href="/academy/register">Apply now</Link></div>
 </div></section></main>;
}
