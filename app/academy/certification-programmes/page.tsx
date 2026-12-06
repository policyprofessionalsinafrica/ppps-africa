import Link from 'next/link';
import {academyProgrammes} from '../../server/public-content';
import {ProgrammeGrid} from '../programme-grid';
export const metadata={title:'Certification Programmes',description:'Structured certificate programmes for public policy professionals at every career stage.'};
export const dynamic='force-dynamic';
const pathway=[['Early Career Professionals','Certificate in Public Policy Practice','5 Days'],['Technical & Professional Officers','Professional Certificate in Public Policy Analysis','2 Weeks'],['Supervisors & Middle Managers','Professional Certificate in Policy Management','3 Weeks'],['Senior Managers & Directors','Professional Certificate in Policy Leadership','3 Weeks'],['Executive Leaders','Executive Programme in Public Policy & Governance','5 Days']];
export default async function Page(){
 const all=await academyProgrammes();
 const rows=(all??[]).filter(p=>p.pillar==='Professional Certification Programmes'||p.pillar==='Executive Education Programmes');
 return <main className="flex-grow"><section className="ppps-complete-page"><div className="ppps-page-hero"><div><h1>Certification Programmes</h1><p>Structured certificate programmes that build technical, managerial, and leadership competencies for public policy professionals at every career stage.</p></div></div>
 <div className="ppps-page-body">
  <h2>Professional learning pathway</h2><p>Participants are encouraged, not required, to progress through this pathway. Enrolment in any programme is open regardless of prior completion.</p>
  <table className="pg-path"><thead><tr><th>Career stage</th><th>Programme</th><th>Duration</th></tr></thead><tbody>{pathway.map(r=><tr key={r[1]}><td>{r[0]}</td><td>{r[1]}</td><td>{r[2]}</td></tr>)}</tbody></table>
  <h2>All programmes</h2>
  {all===null?<p className="ppps-page-note" role="status">Programmes are unavailable right now. Please try again shortly.</p>:<ProgrammeGrid rows={rows}/>}
  <div className="pg-cta"><Link href="/academy/training-calendar">View training calendar</Link><Link className="alt" href="/academy/register">Apply now</Link></div>
  <p className="ppps-page-note">Applications are accepted throughout the year. Participants are encouraged to register early, as places are allocated on a first-come, first-served basis. Institutional bookings and customized programmes may be arranged on mutually agreed dates.</p>
 </div></section></main>;
}
