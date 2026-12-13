import type {Doc} from './data'
export function Hero({tag,title,children}:{tag:string,title:string,children?:React.ReactNode}){
 return <header className="jhero"><small>{tag}</small><h1>{title}</h1>{children}</header>
}
export function Action({row,op,label,children}:{row:{id:string,revision:number},op:string,label:string,children?:React.ReactNode}){
 return <form action="/journal/save" method="post" encType="multipart/form-data"><input type="hidden" name="id" value={row.id}/><input type="hidden" name="revision" value={row.revision}/><input type="hidden" name="op" value={op}/>{children}<button>{label} →</button></form>
}
export function Field({n,l,t='text',opt=false,v}:{n:string,l:string,t?:string,opt?:boolean,v?:string}){
 const props={name:n,required:!opt,defaultValue:v,maxLength:30000}
 return <label>{l}{opt?' (optional)':''}{t==='area'?<textarea {...props} rows={4}/>:<input type={t} {...props}/>}</label>
}
export function Check({n,l}:{n:string,l:string}){return <label className="tick"><input required type="checkbox" name={n}/>{l}</label>}
export function FileBox({n,l,opt=false,word=false}:{n:string,l:string,opt?:boolean,word?:boolean}){
 return <label className="upload">{l} · PDF{word?' or DOCX':''}{opt?' (optional)':''}<input type="file" name={n} required={!opt} accept={word?'.pdf,.docx':'.pdf'}/></label>
}
export function Pick({n,l,items}:{n:string,l:string,items:string[]}){return <label>{l}<select name={n} required defaultValue=""><option value="">Choose…</option>{items.map(x=><option key={x}>{x}</option>)}</select></label>}
export function Downloads({id,files}:{id:string,files:Doc[]}){return <div className="jline">{files.map((x,i)=><a className="token" key={x.id} href={'/journal/document/'+x.id+'?paper='+id}>↓ {x.kind} v{x.version} · {x.ext} #{i+1}</a>)}</div>}
export function Login({path}:{path:string}){return <main><Hero tag="PPPSK account" title="Welcome to the journal"><p>Sign in with your existing account to open this workspace.</p><a className="cta" href={'/login?next=/journal/'+path}>Sign in →</a> <a href="/register">Register</a> · <a href="/login/recover">Recover password</a></Hero></main>}
