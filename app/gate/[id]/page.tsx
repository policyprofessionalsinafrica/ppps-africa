import Link from 'next/link';
import {notFound} from 'next/navigation';
import {requireAdmin,getRestoredRows} from '../../server/session';
import type {EventRecord,EventRegistration} from '../../server/restored-types';
import {GateScanner} from '../../admin/manage-forms';
export const dynamic='force-dynamic';
export const metadata={title:'Gate Scanner',robots:{index:false,follow:false}};
export default async function GatePage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;if(!/^[0-9a-f-]{36}$/i.test(id))notFound();
 const session=await requireAdmin();if(!session)notFound();
 const ev=(await getRestoredRows<EventRecord>(session,'ppps_events','select=*&source_id=eq.'+id))?.[0];if(!ev)notFound();
 const regs=(await getRestoredRows<EventRegistration>(session,'ppps_event_registration_snapshot','select=source_row,event_title,status&limit=1000'))??[];
 const scans=(await getRestoredRows<{id:string}>(session,'ppps_gate_scans','select=id&event_id=eq.'+id))??[];
 const d=new Date(ev.starts_on+'T00:00:00Z');const when=d.getUTCDate()+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sept','Oct','Nov','Dec'][d.getUTCMonth()]+' '+d.getUTCFullYear();
 return <main className="ppsk-page" style={{padding:16}}><Link className="ppsk-back" href={'/admin/events/'+id}>← Admin</Link><h1>{ev.title}</h1><p className="ap-muted">{when} · {ev.venue}</p><GateScanner eventId={id} issued={regs.filter(r=>r.event_title===ev.title&&r.status==='confirmed').length} scanned={scans.length}/></main>;
}
