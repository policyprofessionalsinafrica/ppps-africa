'use server';
import {revalidatePath} from 'next/cache';
import {currentSession,callInnovationRpc} from '../../server/session';

export type JudgeResult={ok:boolean;message:string};
export async function submitJudgeScorecard(_prev:JudgeResult|null,form:FormData):Promise<JudgeResult>{
 const session=await currentSession();if(!session||session.admin)return {ok:false,message:'Sign in using your approved judge account.'};
 const assignment=String(form.get('assignment')??''),conflict=form.get('conflict')==='yes',conflictNote=String(form.get('conflict_note')??'').trim().slice(0,2000),recommendation=String(form.get('recommendation')??'advance'),comments=String(form.get('comments')??'').trim().slice(0,6000);
 if(!/^[0-9a-f-]{36}$/i.test(assignment))return {ok:false,message:'This evaluation assignment is invalid.'};
 let scores:Record<string,number>={};try{scores=JSON.parse(String(form.get('scores')??'{}'));}catch{return {ok:false,message:'The scorecard is incomplete.'};}
 if(conflict&&conflictNote.length<8)return {ok:false,message:'Briefly explain the conflict of interest before submitting your declaration.'};
 if(!conflict&&form.get('no_conflict')!=='yes')return {ok:false,message:'Confirm that you have no conflict of interest before evaluating this application.'};
 if(!conflict&&(!['advance','revise','reject','finalist'].includes(recommendation)||comments.length<10||Object.values(scores).some(x=>!Number.isFinite(x)||x<0||x>100)))return {ok:false,message:'Score every criterion from 0 to 100 and add a recommendation and comments.'};
 const result=await callInnovationRpc(session,'ppps_innovation_submit_evaluation',{p_assignment:assignment,p_conflict:conflict,p_conflict_note:conflictNote,p_scores:scores,p_total:0,p_comments:comments,p_recommendation:recommendation});
 if(result!==true)return {ok:false,message:'Your response was not saved. Check that you are assigned to this application and complete all scorecard fields.'};
 revalidatePath('/account/judge');return {ok:true,message:conflict?'Conflict declared. This application is hidden from your evaluation list.':'Evaluation scorecard submitted.'};
}
