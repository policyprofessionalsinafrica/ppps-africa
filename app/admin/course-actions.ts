'use server';
import {currentSession,adminWrite,adminRead} from '../server/session';
import {revalidatePath} from 'next/cache';
export type CourseResult={ok:boolean;message:string};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const text=(f:FormData,k:string,max=500)=>String(f.get(k)??'').trim().slice(0,max);
async function guard(){const s=await currentSession();return s?.admin?s:null;}
const done=(r:{ok:boolean;error?:string},m:string):CourseResult=>{if(r.ok){revalidatePath('/admin','layout');return {ok:true,message:m};}return {ok:false,message:r.error??'Not saved.'};};
const rows=async<T,>(s:NonNullable<Awaited<ReturnType<typeof guard>>>,t:string,q:string)=>(await adminRead(s,t,q)) as unknown as T[]|null;
export async function courseAction(_s:CourseResult|null,f:FormData):Promise<CourseResult>{
 const s=await guard();if(!s)return {ok:false,message:'You are not authorized.'};
 const op=text(f,'op',20),slug=text(f,'slug',200);if(!/^[a-z0-9-]+$/.test(slug))return {ok:false,message:'Invalid programme.'};
 const id=text(f,'id',40),mpos=Number(text(f,'mpos',4)),title=text(f,'title',250);
 const needId=()=>uuid.test(id);
 switch(op){
  case 'addmodule':{if(!title)return {ok:false,message:'Enter a module name.'};const r=await rows<{position:number}>(s,'ppps_course_modules','select=position&programme_slug=eq.'+slug+'&order=position.desc&limit=1');return done(await adminWrite(s,'ppps_course_modules','POST','',{programme_slug:slug,position:(r?.[0]?.position??0)+1,title}),'Module added.');}
  case 'renamemodule':{if(!title||!Number.isInteger(mpos))return {ok:false,message:'Enter a module name.'};return done(await adminWrite(s,'ppps_course_modules','PATCH','programme_slug=eq.'+slug+'&position=eq.'+mpos,{title}),'Module renamed.');}
  case 'delmodule':{if(!Number.isInteger(mpos))return {ok:false,message:'Invalid module.'};
   await adminWrite(s,'ppps_course_quizzes','DELETE','programme_slug=eq.'+slug+'&module_position=eq.'+mpos);await adminWrite(s,'ppps_course_sections','DELETE','programme_slug=eq.'+slug+'&module_position=eq.'+mpos);
   return done(await adminWrite(s,'ppps_course_modules','DELETE','programme_slug=eq.'+slug+'&position=eq.'+mpos),'Module deleted.');}
  case 'addsection':{if(!title||!Number.isInteger(mpos))return {ok:false,message:'Enter a section title.'};const r=await rows<{position:number}>(s,'ppps_course_sections','select=position&programme_slug=eq.'+slug+'&module_position=eq.'+mpos+'&order=position.desc&limit=1');return done(await adminWrite(s,'ppps_course_sections','POST','',{programme_slug:slug,module_position:mpos,position:(r?.[0]?.position??0)+1,title}),'Section added.');}
  case 'renamesection':{if(!needId()||!title)return {ok:false,message:'Enter a section title.'};return done(await adminWrite(s,'ppps_course_sections','PATCH','id=eq.'+id,{title}),'Section renamed.');}
  case 'delsection':{if(!needId())return {ok:false,message:'Invalid section.'};return done(await adminWrite(s,'ppps_course_sections','DELETE','id=eq.'+id),'Section deleted.');}
  case 'addblock':{const sec=text(f,'section',40);if(!uuid.test(sec))return {ok:false,message:'Invalid section.'};const content=String(f.get('content')??'').slice(0,200000);if(!content.trim())return {ok:false,message:'Enter some content.'};const r=await rows<{position:number}>(s,'ppps_course_blocks','select=position&section_id=eq.'+sec+'&order=position.desc&limit=1');return done(await adminWrite(s,'ppps_course_blocks','POST','',{section_id:sec,position:(r?.[0]?.position??0)+1,block_type:'reading',content}),'Content block added.');}
  case 'editblock':{if(!needId())return {ok:false,message:'Invalid block.'};const content=String(f.get('content')??'').slice(0,200000);return done(await adminWrite(s,'ppps_course_blocks','PATCH','id=eq.'+id,{content}),'Content saved.');}
  case 'delblock':{if(!needId())return {ok:false,message:'Invalid block.'};return done(await adminWrite(s,'ppps_course_blocks','DELETE','id=eq.'+id),'Content block deleted.');}
  case 'savequiz':{const scope=text(f,'scope',8),sec=text(f,'section',40);if(!['section','module'].includes(scope)||!Number.isInteger(mpos))return {ok:false,message:'Invalid quiz.'};
   const pass=Number(text(f,'pass',6)||70),per=text(f,'per',4);if(!(pass>=0&&pass<=100)||(per&&!/^\d{1,3}$/.test(per)))return {ok:false,message:'Check the pass mark and questions per attempt.'};
   const row={title:title||null,pass_mark:pass,questions_per_attempt:per?Number(per):null,self_check:f.get('self')==='on'};
   if(needId())return done(await adminWrite(s,'ppps_course_quizzes','PATCH','id=eq.'+id,row),'Quiz settings updated.');
   if(scope==='section'&&!uuid.test(sec))return {ok:false,message:'Invalid section.'};
   return done(await adminWrite(s,'ppps_course_quizzes','POST','',{programme_slug:slug,module_position:mpos,section_id:scope==='section'?sec:null,scope,question_count:0,...row}),'Quiz created.');}
  case 'delquiz':{if(!needId())return {ok:false,message:'Invalid quiz.'};return done(await adminWrite(s,'ppps_course_quizzes','DELETE','id=eq.'+id),'Quiz deleted.');}
  case 'addquestion':{const quiz=text(f,'quiz',40);if(!uuid.test(quiz))return {ok:false,message:'Invalid quiz.'};const prompt=text(f,'prompt',2000);const opts=[1,2,3,4].map(i=>text(f,'opt'+i,500)).filter(Boolean);const ci=Number(text(f,'correct',2))-1;
   if(!prompt||opts.length<2)return {ok:false,message:'Enter the question and at least two options.'};if(!Number.isInteger(ci)||ci<0||ci>=opts.length)return {ok:false,message:'Choose the correct option.'};
   const r=await rows<{position:number}>(s,'ppps_course_questions','select=position&quiz_id=eq.'+quiz+'&order=position.desc&limit=1');const q=await rows<{question_count:number}>(s,'ppps_course_quizzes','select=question_count&id=eq.'+quiz);
   const w=await adminWrite(s,'ppps_course_questions','POST','',{quiz_id:quiz,position:(r?.[0]?.position??0)+1,prompt,options:opts,correct_index:ci,explanation:text(f,'explanation',2000)||null});if(!w.ok)return done(w,'');
   await adminWrite(s,'ppps_course_quizzes','PATCH','id=eq.'+quiz,{question_count:(q?.[0]?.question_count??0)+1});return done(w,'Question added.');}
  case 'delquestion':{if(!needId())return {ok:false,message:'Invalid question.'};const quiz=text(f,'quiz',40);const w=await adminWrite(s,'ppps_course_questions','DELETE','id=eq.'+id);if(w.ok&&uuid.test(quiz)){const q=await rows<{question_count:number}>(s,'ppps_course_quizzes','select=question_count&id=eq.'+quiz);await adminWrite(s,'ppps_course_quizzes','PATCH','id=eq.'+quiz,{question_count:Math.max(0,(q?.[0]?.question_count??1)-1)});}return done(w,'Question deleted.');}
 }
 return {ok:false,message:'Invalid request.'};
}

export async function assignmentAction(_s:CourseResult|null,f:FormData):Promise<CourseResult>{
 const s=await guard();if(!s)return {ok:false,message:'You are not authorized.'};
 const slug=text(f,'slug',200);if(!/^[a-z0-9-]+$/.test(slug))return {ok:false,message:'Invalid programme.'};
 const task=String(f.get('task')??'').trim().slice(0,20000),instructions=String(f.get('instructions')??'').trim().slice(0,50000);
 if(!task)return {ok:false,message:'Describe the task.'};
 const wl=text(f,'word_limit',6);if(wl&&!/^\d{1,5}$/.test(wl))return {ok:false,message:'Word limit must be a number.'};
 const descs=f.getAll('rdesc').map(x=>String(x).trim().slice(0,1000)),marks=f.getAll('rmarks').map(x=>Number(x));
 if(marks.some(m=>!Number.isFinite(m)||m<0||m>1000))return {ok:false,message:'Marks must be between 0 and 1000.'};
 const rubric=descs.map((d,i)=>({description:d,marks:marks[i]??0}));
 const r=await adminWrite(s,'ppps_course_assignments','POST','on_conflict=programme_slug',{programme_slug:slug,task,instructions,word_limit:wl?Number(wl):null,rubric,updated_at:new Date().toISOString()},'resolution=merge-duplicates');
 return done(r,'Final assignment saved.');}
