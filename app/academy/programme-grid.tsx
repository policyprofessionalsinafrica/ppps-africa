import Link from 'next/link';
import {dateRange} from './training-calendar/calendar-format';
import type {AcademyProgramme} from '../server/public-content';
import './programme-grid.css';
/** Programme cards read from the backend; grouped by pillar when `group` is set. */
export function ProgrammeGrid({rows,group}:{rows:AcademyProgramme[];group?:boolean}){
 const sections=group?[...new Set(rows.map(r=>r.pillar))].map(p=>({title:p,rows:rows.filter(r=>r.pillar===p)})):[{title:'',rows}];
 return <>{sections.map(s=><section key={s.title||'all'} className="pg-section">{s.title&&<h2>{s.title}</h2>}<div className="pg-grid">{s.rows.map(r=><article key={r.slug} className="pg-card"><p className="pg-pillar">{r.pillar}</p><h3>{r.title}</h3>{r.mode&&<p className="pg-meta">{r.mode}</p>}<p className="pg-next">{r.next?<>Next session: <strong>{dateRange(r.next.starts_on,r.next.ends_on)}</strong> · {r.next.venue}</>:'Dates to be announced'}</p><Link href={'/academy/programmes/'+r.slug}>View programme →</Link></article>)}</div></section>)}</>;
}
