import {BookingForm} from './booking-form';
import './corporate-booking.css';
export const dynamic='force-dynamic';
export const metadata={title:'Register your organisation'};
type Props={searchParams:Promise<Record<string,string|string[]|undefined>>};
const one=(v:string|string[]|undefined)=>(Array.isArray(v)?v[0]:v)??'';
export default async function Page({searchParams}:Props){const q=await searchParams;
 return <main className="flex-grow cb-wrap"><BookingForm programme={one(q.programme)} seats={one(q.seats)} currency={one(q.currency)} promo={one(q.promo)}/></main>;}
