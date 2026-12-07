'use server';
import {redirect} from 'next/navigation';
import {after} from 'next/server';
import {emailEnrolment} from '../../server/enrolment-email';
import {currentSession,enrolInOffering} from '../../server/session';
const uuid=/^[0-9a-f-]{36}$/i;
export async function confirmEnrolment(form:FormData){
 const offering=String(form.get('offering')??''),currency=form.get('currency')==='USD'?'USD':'KES';
 if(!uuid.test(offering))redirect('/academy/training-calendar');
 const here='/academy/enrol?offering='+offering+'&currency='+currency;
 const session=await currentSession();if(!session||session.admin)redirect('/login?next='+encodeURIComponent(here));
 const r=await enrolInOffering(session,offering,currency);
 if(!r.ok)redirect(here+'&error='+encodeURIComponent(r.error??'unavailable'));
 after(()=>{void emailEnrolment(session,r,offering,currency);});
 redirect(here+'&step=2');
}
