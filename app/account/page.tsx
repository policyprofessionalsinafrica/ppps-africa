import Link from 'next/link';
import {redirect} from 'next/navigation';
import {currentSession,getInvoices} from '../server/session';
import {money} from '../server/invoice-types';
import {logoutAction} from '../login/actions';
export const dynamic='force-dynamic';
export const metadata={title:'My account',robots:{index:false,follow:false}};
export default async function Account(){const session=await currentSession();if(!session)redirect('/login');if(session.admin)redirect('/admin');const rows=await getInvoices(session);return <section className="conf-page"><div className="conf-width conf-note-wrap"><div className="conf-panel"><h1>My account</h1><p>{session.user.email}</p><h2>My invoices and receipts</h2>{rows===null?<p>Invoice service unavailable.</p>:!rows.length?<p>No invoices are linked to your account yet. Contact the Secretariat to verify your membership and historical records.</p>:<ul>{rows.map(row=><li key={row.invoice_number}>{row.invoice_number} — {money(row.amount_minor)} — {row.status}{row.receipt_number?' · '+row.receipt_number:''}</li>)}</ul>}<h2>My certificates</h2><p>Certificate downloads will be available once your original membership and certificate records are verified.</p><Link href="/contact">Contact support</Link><form action={logoutAction}><button className="conf-button" type="submit">Sign out</button></form></div></div></section>;}
