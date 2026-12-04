import '../admin/admin-tailwind.css';
import {AdminPortal} from '../admin/admin-portal';
import {requireAdmin} from '../server/session';
export const dynamic='force-dynamic';
export const metadata={title:'Editorial · Admin Portal',robots:{index:false,follow:false}};
export default async function Editorial(){const session=await requireAdmin();return <AdminPortal path="/editorial" authenticated={Boolean(session)}/>;}
