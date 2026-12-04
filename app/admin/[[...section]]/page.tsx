import '../admin-tailwind.css';
import {notFound} from 'next/navigation';
import {AdminPortal} from '../admin-portal';
import {adminPages} from '../admin-data';
type Props={params:Promise<{section?:string[]}>};
export const dynamicParams=false;
export function generateStaticParams(){return adminPages.filter(p=>p.path.startsWith('/admin')).map(p=>({section:p.path==='/admin'?[]:p.path.slice('/admin/'.length).split('/')}))}
export async function generateMetadata({params}:Props){const {section}=await params;const path='/admin'+(section?.length?'/'+section.join('/'):'');return {title:(adminPages.find(p=>p.path===path)?.title??'Admin')+' · Admin Portal',robots:{index:false,follow:false}};}
export default async function AdminPage({params}:Props){const {section}=await params;const path='/admin'+(section?.length?'/'+section.join('/'):'');if(!adminPages.some(p=>p.path===path))notFound();return <AdminPortal path={path}/>}
