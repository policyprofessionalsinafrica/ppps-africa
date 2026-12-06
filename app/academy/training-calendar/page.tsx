import {AcademyCta} from '../academy-cta';
import {trainingCalendar} from '../../server/public-content';
import {CalendarView} from './calendar-view';
import './training-calendar.css';
export const metadata={title:'Training Calendar',description:'Upcoming PPPSK Academy programmes, dates, venues and fees.'};
export const dynamic='force-dynamic';
export default async function TrainingCalendarPage(){
 const rows=await trainingCalendar();
 return <main className="flex-grow"><section className="ppps-complete-page"><div className="ppps-page-hero"><div><h1>Training Calendar</h1><p>PPPSK Academy offers a year-round calendar of professional development programmes delivered across Kenya and the region.</p></div></div>
 <div className="ppps-page-body">
  {rows===null?<p className="ppps-page-note" role="status">The training calendar is unavailable right now. Please try again shortly.</p>
   :rows.length?<CalendarView rows={rows}/>:<p className="ppps-page-note" role="status">No upcoming sessions are published yet. Please check back soon.</p>}
  <p className="ppps-page-note">Applications are accepted throughout the year. Participants are encouraged to register early, as places are allocated on a first-come, first-served basis.</p>
 </div></section><AcademyCta/></main>;
}
