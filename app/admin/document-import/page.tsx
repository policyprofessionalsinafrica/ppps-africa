import {currentSession} from '../../server/session';
import {notFound,redirect} from 'next/navigation';
import {ImportDocuments} from './import-documents';
export const dynamic='force-dynamic';
export const metadata={title:'Import member documents',robots:{index:false,follow:false}};
export default async function Page(){
 const session=await currentSession();if(!session)redirect('/login');if(!session.admin)notFound();
 return <main style={{maxWidth:960,margin:'50px auto',padding:24}}><h1>Import member documents</h1><p>Upload a prepared ZIP of member CVs and academic certificates. Each PDF is placed privately in the matching slot on the member’s profile (Admin → Members → member → Documents). Files go directly to private storage; existing documents are never replaced.</p><ImportDocuments/></main>;
}
