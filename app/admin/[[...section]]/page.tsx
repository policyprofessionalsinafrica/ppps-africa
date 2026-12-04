import '../admin-tailwind.css';
import {notFound} from 'next/navigation';
import {AdminPortal} from '../admin-portal';
import {adminPages} from '../admin-data';
import {requireAdmin,getInvoices} from '../../server/session';
import {invoiceScopes} from '../../server/invoice-types';
type Props={params:Promise<{section?:string[]}>};
export const dynamic='force-dynamic';
export async function generateMetadata({params}:Props){const {section}=await params;const path='/admin'+(section?.length?'/'+section.join('/'):'');return {title:(adminPages.find(p=>p.path===path)?.title??'Admin')+' · Admin Portal',robots:{index:false,follow:false}};}
export default async function AdminPage({params}:Props){const {section}=await params;const path='/admin'+(section?.length?'/'+section.join('/'):'');if(!adminPages.some(p=>p.path===path))notFound();const session=await requireAdmin();const records=session&&(path==='/admin'||Object.prototype.hasOwnProperty.call(invoiceScopes,path))?await getInvoices(session):null;return <AdminPortal path={path} authenticated={Boolean(session)} records={records}/>;}
