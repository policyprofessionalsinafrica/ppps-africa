'use server';
import {currentSession,submitIntake} from '../../server/session';
export async function requestTraining(_state:{ok:boolean;message:string},form:FormData){
 const session=await currentSession();if(!session||session.admin||!session.user.email)return {ok:false,message:'Sign in with a verified account.'};
 const read=(k:string)=>String(form.get(k)??'').trim();const org=read('organisation'),training=read('training'),contact=read('contact'),phone=read('phone'),seats=read('seats'),notes=read('notes');
 if(!org||org.length>120||!training||training.length>120||!contact||contact.length>120||phone.length>40||!(/^\d{1,4}$/.test(seats)||!seats)||notes.length>1000||form.get('consent')!=='yes')return {ok:false,message:'Complete the required fields and consent.'};
 const message=['Organization: '+org,'Training: '+training,'Contact: '+contact,'Verified email: '+session.user.email,phone?'Office phone: '+phone:'',seats?'Expected participants: '+seats:'',notes].filter(Boolean).join('\n');
 const ok=await submitIntake(session,{p_type:'corporate_training',p_topic:org,p_message:message,p_acknowledged:true});return {ok,message:ok?'Your request has been received. The Academy team will review it.':'Request not saved. Please try again later.'};
}
