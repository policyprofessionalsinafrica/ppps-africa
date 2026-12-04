import '../../admin/admin-tailwind.css';
import {notFound} from 'next/navigation';
import {AdminPortal} from '../../admin/admin-portal';
import {adminPages} from '../../admin/admin-data';
type Props={params:Promise<{section:string[]}>};
export const dynamicParams=false;
export function generateStaticParams(){return adminPages.filter(p=>p.path.startsWith('/editorial/')).map(p=>({section:p.path.slice('/editorial/'.length).split('/')}))}
export async function generateMetadata({params}:Props){const {section}=await params;const path='/editorial/'+section.join('/');return {title:(adminPages.find(p=>p.path===path)?.title??'Editorial')+' · Admin Portal',robots:{index:false,follow:false}}}
export default async function EditorialSection({params}:Props){const {section}=await params;const path='/editorial/'+section.join('/');if(!adminPages.some(p=>p.path===path))notFound();return <AdminPortal path={path}/>}
