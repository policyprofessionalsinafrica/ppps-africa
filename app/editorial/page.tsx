import '../admin/admin-tailwind.css';
import {AdminPortal} from '../admin/admin-portal';
export const metadata={title:'Editorial · Admin Portal',robots:{index:false,follow:false}};
export default function Editorial(){return <AdminPortal path="/editorial"/>}
