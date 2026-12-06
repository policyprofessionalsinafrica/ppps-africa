import catalogue from '../../public-catalogue.json';
import {EnquiryForm} from '../enquiry-form';
import {AcademyCta} from '../academy-cta';
import '../academy-forms.css';
export const metadata={title:'Corporate & Institutional Training',description:'Customised capacity-building programmes for public and private sector organisations.'};
const who=['National Government Ministries','County Governments','State Corporations','Constitutional Commissions and Independent Offices','Parliament','Universities and Research Institutions','Development Partners','Civil Society Organizations','Private Sector Organizations'];
const delivery=['Residential Executive Programmes','Face-to-Face Classroom Learning','Live Virtual Training','Hybrid Learning','Customized In-House Training','Executive Retreats'];
export default function Page(){
 return <main className="flex-grow"><section className="ppps-complete-page"><div className="ppps-page-hero"><div><h1>Corporate &amp; Institutional Training</h1><p>PPPSK Academy partners with public and private sector organizations to design and deliver customized capacity-building programmes aligned with institutional priorities.</p></div></div>
  <div className="ppps-page-body"><div className="af-grid"><div><h2>Who We Work With</h2><ul>{who.map(w=><li key={w}>{w}</li>)}</ul></div><div><h2>Delivery Options</h2><ul>{delivery.map(w=><li key={w}>{w}</li>)}</ul></div></div>
  <h2 id="proposal" style={{marginTop:40}}>Request a Corporate Training Proposal</h2><p>Complete the form below and our team will be in touch to discuss a customized programme for your organization.</p>
  <EnquiryForm kind="corporate" programmes={catalogue.programmes.map(p=>p.title)}/></div></section><AcademyCta/></main>;
}
