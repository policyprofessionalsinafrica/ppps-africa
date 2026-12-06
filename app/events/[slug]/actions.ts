'use server';
import {redirect} from 'next/navigation';
import {currentSession,registerForEvent} from '../../server/session';
const uuid=/^[0-9a-f-]{36}$/i;
export async function reserveSeat(form:FormData){
 const slug=String(form.get('slug')??''),event=String(form.get('event')??''),ticketRaw=String(form.get('ticket')??''),currency=form.get('currency')==='USD'?'USD':'KES',promo=String(form.get('promo')??'').trim().slice(0,40);
 if(!/^[a-z0-9-]{3,120}$/.test(slug)||!uuid.test(event))redirect('/events');
 const here='/events/'+slug;
 const session=await currentSession();if(!session||session.admin)redirect('/login?next='+encodeURIComponent(here));
 const r=await registerForEvent(session,event,uuid.test(ticketRaw)?ticketRaw:null,currency,promo);
 if(!r.ok)redirect(here+'?error='+encodeURIComponent(r.error??'unavailable')+'#reserve');
 redirect(here+'?reserved=1#reserve');
}
