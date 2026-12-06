import '../../admin/admin-tailwind.css';
import {notFound} from 'next/navigation';
import {AdminPortal} from '../../admin/admin-portal';
import {adminPages} from '../../admin/admin-data';
import {requireAdmin,getRestoredRows} from '../../server/session';
import type {RestoredData,ContentRow,GalleryRow,TeamRow} from '../../server/restored-types';
type Props={params:Promise<{section:string[]}>};
export const dynamic='force-dynamic';
export async function generateMetadata({params}:Props){const {section}=await params;const path='/editorial/'+section.join('/');return {title:(adminPages.find(p=>p.path===path)?.title??'Editorial')+' · Admin Portal',robots:{index:false,follow:false}}}
export default async function EditorialSection({params}:Props){const {section}=await params;const path='/editorial/'+section.join('/');if(!adminPages.some(p=>p.path===path))notFound();const session=await requireAdmin();const restored:RestoredData={};if(session){const t={'/editorial/news':'ppps_news','/editorial/journal':'ppps_journal_issues','/editorial/campaigns':'ppps_campaigns'} as const;const table=t[path as keyof typeof t];if(table)restored.content=await getRestoredRows<ContentRow>(session,table,'select=*&order=created_at.desc');if(path==='/editorial/team')restored.team=await getRestoredRows<TeamRow>(session,'ppps_editorial_team','select=*&order=created_at');if(path==='/editorial/gallery')restored.gallery=await getRestoredRows<GalleryRow>(session,'ppps_gallery','select=*&order=created_at.desc');}return <AdminPortal path={path} authenticated={Boolean(session)} restored={restored}/>}
