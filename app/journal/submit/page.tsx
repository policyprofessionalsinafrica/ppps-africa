import {currentSession} from '../../server/session'
import {settings} from '../data'
import {Login,Action,Field,FileBox,Check,Hero} from '../ui'
export const metadata={title:'Submit Your Research'}
export default async function Submit(){
 const s=await currentSession()
 if(!s)return <Login path="submit"/>
 const c=await settings()
 return <main><Hero tag="Author portal  /  New manuscript" title="Submit your research"><p>Use a separate title page to keep your manuscript anonymous. Read the <a href="/journal/ethical-guidelines">ethical guidelines</a> before submitting.</p></Hero>
 <article><small>Publication charges</small><h3>{c.data.fee?'KES '+c.data.fee.toLocaleString()+' after acceptance only':'No publication fee'}</h3>Submission and peer review are free. Payment has no bearing on editorial decisions.</article>
 <Action row={{id:'new',revision:0}} op="submit" label="Submit manuscript">
 <input type="hidden" name="config" value={c.revision}/>
 <article><small>01 / Research</small><h2>Manuscript details</h2><Field n="title" l="Research title"/><Field n="abstract" l="Abstract" t="area"/><div className="jgrid"><Field n="category" l="Research discipline"/><Field n="keywords" l="Keywords, separated by commas"/></div></article>
 <article><small>02 / Contributors</small><h2>Authorship</h2><p>Corresponding author · {s.user.email}</p><Field n="phone" l="Telephone with country code" t="tel"/><Field n="authors" l="All authors, corresponding author first. One per line, using Name | Affiliation. This byline will be public if published. Omit private contacts." t="area"/>
 <p>Enter “None” or “Not applicable” where appropriate.</p><Field n="conflict" l="Conflicts of interest"/><Field n="funding" l="Funding and acknowledgements"/><Field n="ethics" l="Ethical approval and reference"/></article>
 <article><small>03 / Files</small><h2>Research documents</h2><p>Up to 10 MB per file and 23 MB total. Combine figures and tables into one supplement.</p><div className="jgrid"><FileBox n="Manuscript" l="Anonymous manuscript" word/><FileBox n="Title" l="Title page with author details" word/><FileBox n="Supplement" l="Supplementary materials" opt word/><FileBox n="Ethics" l="Ethical approval" opt/></div></article>
 <article><small>04 / Author declarations</small><Check n="original" l="The research is original and all authors approve this submission."/><Check n="exclusive" l="This manuscript is not under consideration elsewhere."/><Check n="anonymous" l="I removed names, identifying details and author metadata from the review manuscript."/></article>
 </Action></main>
}
