import {notFound} from 'next/navigation'
import {cache} from 'react'
import {row} from '../../data'
import {siteOrigin} from '../../../server/site-origin.mjs'
import {Downloads,Hero} from '../../ui'
type Props={params:Promise<{id:string}>}
const article=cache(async(id:string)=>{
 const p=(await row(id))?.data
 if(p?.stage!=='Published')notFound()
 return p
})
export async function generateMetadata({params}:Props){
 const {id}=await params,p=await article(id)
 return {title:p.title,description:p.abstract,keywords:p.keywords,other:{citation_title:p.title,citation_journal_title:'Public Policy Professionals Journal',citation_author:p.authors.split('\n').map(x=>x.split('|')[0].trim()),citation_publication_date:p.published!.slice(0,10),citation_volume:p.volume!,citation_issue:p.issue!,citation_pdf_url:siteOrigin()+'/journal/document/'+p.files.find(f=>f.kind==='Article')!.id+'?paper='+id,...(p.doi?{citation_doi:p.doi}:{})}}
}
export default async function Article({params}:Props){
 const {id}=await params,p=await article(id)
 return <main><Hero tag={p.year+' · Volume '+p.volume+' / Issue '+p.issue} title={p.title}><p>{p.authors}</p></Hero><article><small>{p.category}</small><h2>Abstract</h2><p>{p.abstract}</p><p><b>Keywords</b> · {p.keywords}</p>{p.doi&&<p>DOI · {p.registration==='Registered'?<a href={'https://doi.org/'+p.doi}>{p.doi}</a>:p.doi+' (pending)'}</p>}<Downloads id={id} files={p.files.filter(x=>['Article','Appendix'].includes(x.kind))}/><h2>References</h2><p>{p.references}</p></article></main>
}
