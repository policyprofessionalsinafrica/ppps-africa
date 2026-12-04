import {currentSession} from '../../server/session';
import {notFound,redirect} from 'next/navigation';
import {TransferOnce} from './transfer-once';
export const dynamic='force-dynamic';
export const metadata={title:'One-time original document transfer',robots:{index:false,follow:false}};
export default async function Page(){const session=await currentSession();if(!session)redirect('/login');if(!session.admin)notFound();return <main style={{maxWidth:800,margin:'50px auto',padding:24}}><h1>One-time original document transfer</h1><p>This protected page is not part of the normal dashboard. Select the original PDFs extracted from your existing archives. You do not need to download a new archive or rename the files. Original file checksums are verified before and after storage. Matching invoices and certificates are attached to their records. Unmatched originals remain private for administrative review. No originals are changed or regenerated.</p><TransferOnce/></main>}
