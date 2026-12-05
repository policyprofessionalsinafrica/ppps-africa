'use client';
import Link from 'next/link';
import {useEffect,useState,type ReactNode,type FormEvent} from 'react';
import {DocumentsPanel} from './documents-panel';
import {MemberDocuments} from '../account/member-documents';
import {MemberProfileEditor} from './member-profile-editor';
import {MemberLinkForm} from './member-link-form';
import {InvoiceDraftForm} from './invoice-draft-form';
import {IssueInvoiceForm} from './issue-invoice-form';
import {InvoiceWorkspace} from './invoice-workspace';
import {OnlineMembershipPayments} from './online-membership-payments';
import {ApplicationReviewForm} from './application-review-form';
import {money,type InvoiceRecord} from '../server/invoice-types';
import type {MemberRecord,MemberProfile} from '../server/restored-types';
const date=(value:string|null|undefined)=>{if(!value)return 'Not recorded';const d=new Date(value+'T12:00:00Z');return Number.isNaN(d.getTime())?'Not recorded':new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(d);};
function Field({label,value,wide=false}:{label:string;value:ReactNode;wide?:boolean}){return <div className={'ap-profile-field'+(wide?' ap-profile-wide':'')}><dt>{label}</dt><dd>{value??'Not recorded'}</dd></div>}
function Card({title,children}:{title:string;children:ReactNode}){return <section className="ap-profile-card"><h3>{title}</h3>{children}</section>}
function SupportingFile({memberId,slot,label,filename}:{memberId:string;slot:string;label:string;filename:string}){const prefix='supporting/'+memberId+'/'+slot;const [files,setFiles]=useState<string[]|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function load(){try{const r=await fetch('/api/admin/documents?prefix='+encodeURIComponent(prefix),{cache:'no-store'});if(!r.ok)throw Error();const d=await r.json();if(!Array.isArray(d.rows))throw Error();setFiles(d.rows.map((x:{name:string})=>x.name));setError('');}catch{setFiles(null);setError('Document service unavailable.');}}
 useEffect(()=>{setFiles(null);setError('');void load();},[prefix]);
 async function upload(e:FormEvent<HTMLFormElement>){e.preventDefault();const form=e.currentTarget;const body=new FormData(form);body.set('prefix',prefix);setBusy(true);setError('');try{const r=await fetch('/api/admin/documents',{method:'POST',body});if(!r.ok)throw Error();form.reset();await load();}catch{setError('Upload failed. Select the original PDF, up to 20 MB.');}finally{setBusy(false);}}
 return <div className="ap-profile-document"><div><strong>{label}</strong><small>{filename}</small>{error&&<small role="alert">{error}</small>}{files===null&&!error&&<small>Checking private storage…</small>}{files?.length===0&&<small>Original file not uploaded</small>}{files&&files.length>1&&<small>Multiple versions; review before use.</small>}</div><div className="ap-profile-doc-actions">{files?.map((file,i)=>{const url='/api/admin/documents?key='+encodeURIComponent(prefix+'/'+file);const suffix=files.length>1?' '+(i+1):'';return <div key={file} className="ap-doc-buttons"><a className="ap-secondary" target="_blank" rel="noopener noreferrer" href={url}>View{suffix}</a><a className="ap-secondary" href={url+'&download=1'}>Download{suffix}</a></div>;})}{files?.length===0&&<details><summary>Upload missing original PDF</summary><form onSubmit={upload}><input name="file" aria-label={label+' PDF'} type="file" accept="application/pdf,.pdf" required disabled={busy}/><button className="ap-secondary" disabled={busy}>{busy?'Uploading…':'Upload'}</button></form></details>}</div></div>;
}
export function MemberProfileDetail({member,profile,profileUnavailable,invoices}:{member:MemberRecord;profile:MemberProfile|null;profileUnavailable?:boolean;invoices:InvoiceRecord[]|null}){
const [certificateBusy,setCertificateBusy]=useState(false),[certificateMessage,setCertificateMessage]=useState(''),[certificateRefresh,setCertificateRefresh]=useState(0);
const canGenerate=!member.archived_at&&member.legacy_status==='active'&&Boolean(member.membership_number&&member.membership_tier);
async function generateCertificate(){
 if(!canGenerate||certificateBusy)return;
 setCertificateBusy(true);setCertificateMessage('');
 try{const r=await fetch('/api/admin/certificates/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({member:member.source_record_id})});const data=await r.json();if(!r.ok||!data.ok)throw Error(data.error||'Certificate generation failed');setCertificateRefresh(n=>n+1);setCertificateMessage('Certificate draft generated. View or download it in Membership Certificates.');}
 catch(e){setCertificateMessage(e instanceof Error?e.message:'Certificate generation failed');}
 finally{setCertificateBusy(false);}
}
const status=member.legacy_status.replaceAll('_',' ').toUpperCase();const candidates=invoices?.filter(x=>x.billed_to_email.toLowerCase()===member.email.toLowerCase()&&(!x.owner_user_id||x.owner_user_id===member.owner_user_id));
return <div className="ap-member-profile"><header className="ap-profile-heading"><Link href="/admin/members">← Back to all members</Link><h2>{member.full_name}</h2><p>{member.email}</p></header>{profileUnavailable?<p role="alert">Profile details service unavailable.</p>:!profile?<p className="ap-profile-missing">Only the original directory details have been restored for this member. Additional profile information and supporting documents have not yet been imported.</p>:null}
<div className="ap-profile-layout"><div className="ap-profile-main">
{!profileUnavailable&&<MemberProfileEditor key={member.source_record_id} member={member} profile={profile}/>}
<Card title="Personal Information"><dl className="ap-profile-fields"><Field label="Gender" value={profile?.gender}/><Field label="Date of Birth" value={date(profile?.date_of_birth)}/><Field label="Phone" value={profile?.phone}/><Field label="ID Type" value={profile?.id_type}/></dl></Card>
<Card title="Location & Background"><dl className="ap-profile-fields"><Field label="Country" value={profile?.country}/><Field label="County / Region" value={profile?.county_region}/><Field wide label="Brief Profile" value={profile?.brief_profile}/></dl></Card>
<Card title="Professional Details"><dl className="ap-profile-fields"><Field label="Organisation" value={profile?.organisation}/><Field label="Position" value={profile?.position}/><Field label="Sector" value={profile?.sector}/><Field label="Years of Experience" value={profile?.years_experience}/><Field wide label="Areas of Expertise" value={profile?.expertise.length?<div className="ap-profile-tags">{profile.expertise.map(x=><span key={x}>{x}</span>)}</div>:'Not recorded'}/><Field wide label="Motivation for Joining" value={profile?.motivation}/></dl></Card>
<Card title="Documents">{profile?.supporting_documents.length?profile.supporting_documents.map(d=><SupportingFile key={d.slot} memberId={member.source_record_id} {...d}/>):<p className="ap-muted">{profile?'No supporting documents recorded for this member.':'No supporting document records have been imported.'}</p>}</Card>
{!member.archived_at&&<MemberDocuments memberId={member.source_record_id}/>}
<OnlineMembershipPayments memberId={member.source_record_id}/>
<Card title="Invoices & Receipts">{candidates===undefined?<p>Invoice service unavailable.</p>:<InvoiceWorkspace records={candidates} title="Member invoices & receipts" member={member}/>}</Card>
<Card title="Membership Certificates"><DocumentsPanel prefix={'certificates/'+member.source_record_id} title="Original issued certificate PDFs"/><div id="certificate-drafts"><DocumentsPanel key={member.source_record_id+':'+certificateRefresh} prefix={'certificate-drafts/'+member.source_record_id} title="Generated certificate drafts"/></div></Card>
</div><aside className="ap-profile-sidebar"><Card title="Actions"><span className={'ap-status '+(member.legacy_status==='active'?'ap-status-paid':'ap-status-issued')}>{status}</span>{member.legacy_status==='active'&&<><button type="button" className="ap-primary ap-profile-regenerate" disabled={!canGenerate||certificateBusy} onClick={()=>void generateCertificate()}>{certificateBusy?'Generating…':'Generate Certificate'}</button>{!canGenerate&&<p className="ap-muted">{member.archived_at?'Restore this profile before generating a certificate.':'Assign a membership tier and number before generating a certificate.'}</p>}<p className="ap-muted">Generates a draft PDF. Official issuance requires approved artwork and numbering.</p>{certificateMessage&&<p role="status">{certificateMessage}</p>}{certificateRefresh>0&&<a className="ap-secondary" href="#certificate-drafts">View generated certificate drafts</a>}</>}{member.owner_user_id?<p>Login account assigned.</p>:member.archived_at?<p>Restore this profile before assigning an account.</p>:<MemberLinkForm memberId={member.source_record_id} email={member.email}/>}</Card>
<Card title="Membership"><dl className="ap-profile-summary"><Field label="Tier" value={member.membership_tier}/><Field label="Annual Fee" value={member.annual_fee_minor===null?null:money(member.annual_fee_minor)}/><Field label="Status" value={status}/><Field label="Applied" value={date(profile?.applied_on)}/><Field label="Member No." value={member.membership_number}/><Field label="Active From" value={date(profile?.active_from)}/><Field label="Expires" value={date(profile?.expires_on)}/></dl></Card>
{!member.archived_at&&member.legacy_status==='pending_review'&&<ApplicationReviewForm memberId={member.source_record_id} tier={member.membership_tier} fee={member.annual_fee_minor}/>} {!member.archived_at&&member.legacy_status==='pending_payment'&&<IssueInvoiceForm member={member.source_record_id}/>} {!member.archived_at&&<InvoiceDraftForm member={member.source_record_id}/>}</aside></div></div>;
}
