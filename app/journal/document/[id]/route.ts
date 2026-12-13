import {currentSession} from '../../../server/session'
import {row,configId,readable,db,access,settings} from '../../data'
export async function GET(req:Request,{params}:{params:Promise<{id:string}>}){
 const paper=new URL(req.url).searchParams.get('paper')||'', {id}=await params
 const p=paper!==configId?(await row(paper))?.data:null
 const f=p?.files.find(x=>x.id===id),s=await currentSession()
 if(!p||!f||!readable(p,f,s?access(s,(await settings()).data,p):undefined))return new Response(null,{status:404})
 const [doc]=await db<{content:string}[]>('ppps_journal_documents?id=eq.'+f.id+'&paper=eq.'+paper)
 return new Response(new Uint8Array(Buffer.from(doc.content,'base64')),{headers:{'Content-Type':'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store','Content-Disposition':'attachment; filename="'+p.ref+'-'+f.kind+'-v'+f.version+'.'+f.ext+'"'}})
}
