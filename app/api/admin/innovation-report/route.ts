import {NextResponse} from 'next/server';
import {PDFDocument,StandardFonts,rgb} from 'pdf-lib';
import {Buffer} from 'node:buffer';
import {strToU8,zipSync} from 'fflate';
import {currentSession,callInnovationRpc,getRestoredRows,getInvoices} from '../../../server/session';
import type {CohortRow,InnovationRanking,SubmissionRecord} from '../../../server/restored-types';
export const dynamic='force-dynamic';export const runtime='nodejs';
const xml=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));
export async function GET(req:Request){
 const session=await currentSession();if(!session||!session.admin&&!session.innovationRoles.some(x=>x.role==='innovation_admin'||x.role==='challenge_coordinator'))return NextResponse.json({error:'Unauthorized'},{status:401});
 const format=new URL(req.url).searchParams.get('format');if(!['xlsx','pdf'].includes(format||''))return NextResponse.json({error:'Choose xlsx or pdf'},{status:400});
 const [rankRaw,submissions,cohorts,invoices,updates,assignments]=await Promise.all([
  callInnovationRpc(session,'ppps_admin_innovation_rankings',{}),
  getRestoredRows<SubmissionRecord>(session,'ppps_conference_submissions','select=id,title,reference,author_name,author_email,category,status,fee_status,cohort_id,invoice_number,award_details,created_at&kind=eq.innovation&order=created_at.desc&limit=2000'),
  getRestoredRows<CohortRow>(session,'ppps_cohorts','select=id,name&limit=1000'),getInvoices(session),
  getRestoredRows<{submission_id:string;progress_percent:number|null;title:string}>(session,'ppps_innovation_monitoring_updates','select=submission_id,progress_percent,title&order=created_at.desc'),
  getRestoredRows<{submission_id:string}>(session,'ppps_innovation_assignments','select=submission_id')
 ]);
 if(!updates||!assignments||!Array.isArray(submissions)||!Array.isArray(cohorts)||!Array.isArray(invoices))return NextResponse.json({error:'The innovation report is temporarily unavailable'},{status:502});
 const rankings=Array.isArray(rankRaw)?rankRaw as InnovationRanking[]:[];const rankMap=new Map(rankings.map(r=>[r.submission_id,r]));const cohortMap=new Map(cohorts.map(c=>[c.id,c.name]));
 const rows=submissions.map(s=>({rank:rankMap.get(s.id)?.rank??'',assigned:assignments.filter(a=>a.submission_id===s.id).length,decision:String(s.award_details?.decision??''),progress:updates.find(u=>u.submission_id===s.id&&u.progress_percent!=null)?.progress_percent??'',latest:updates.find(u=>u.submission_id===s.id)?.title??'',invoice:s.invoice_number??'',title:s.title,reference:s.reference||'',applicant:s.author_name||'',email:s.author_email||'',challenge:cohortMap.get(s.cohort_id||'')||'',category:s.category,status:s.status,payment:s.fee_status,judges:rankMap.get(s.id)?.completed_judges??0,score:rankMap.get(s.id)?.mean_score??''}));
 const paid=invoices.filter(i=>i.subject==='innovation_submission'&&i.status==='paid'&&!submissions.some(s=>s.invoice_number===i.invoice_number&&s.fee_status==='refunded'));const collected=paid.reduce((n,i)=>n+i.amount_minor,0);
 const headers=['Rank','Innovation','Reference','Applicant','Email','Challenge','Category','Status','Payment','Completed judges','Mean score','Assigned judges','Invoice','Decision','Progress (%)','Latest update'];
 if(format==='xlsx'){
  const all=[["PPPSK Innovation Lab Report"],['Applications',rows.length,'Paid invoices',paid.length,'Collections (KES)',collected/100],headers,...rows.map(r=>[r.rank,r.title,r.reference,r.applicant,r.email,r.challenge,r.category,r.status,r.payment,r.judges,r.score,r.assigned,r.invoice,r.decision,r.progress,r.latest])];
  const letters=(n:number)=>{let x='';for(n++;n;n=Math.floor((n-1)/26))x=String.fromCharCode(65+(n-1)%26)+x;return x;};
  const sheet='<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+all.map((row,ri)=>'<row r="'+(ri+1)+'">'+row.map((cell,ci)=>{const ref=letters(ci)+(ri+1);return typeof cell==='number'&&Number.isFinite(cell)?'<c r="'+ref+'"><v>'+cell+'</v></c>':'<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+xml(cell)+'</t></is></c>';}).join('')+'</row>').join('')+'</sheetData></worksheet>';
  const files={'[Content_Types].xml':strToU8('<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'),'_rels/.rels':strToU8('<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'),'xl/workbook.xml':strToU8('<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Innovation Report" sheetId="1" r:id="rId1"/></sheets></workbook>'),'xl/_rels/workbook.xml.rels':strToU8('<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'),'xl/worksheets/sheet1.xml':strToU8(sheet)};
  const bytes=Buffer.from(zipSync(files));return new NextResponse(bytes,{headers:{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':'attachment; filename="pppsk-innovation-report.xlsx"','Cache-Control':'private, no-store'}});
 }
 const pdf=await PDFDocument.create();const font=await pdf.embedFont(StandardFonts.Helvetica);const bold=await pdf.embedFont(StandardFonts.HelveticaBold);let page=pdf.addPage([842,595]);let y=555;
 const write=(t:string,size=9,strong=false,color=rgb(.12,.18,.15))=>{
  const face=strong?bold:font;
  const chars=new Set(face.getCharacterSet());
  let line='';
  function emit(){if(y<46){page=pdf.addPage([842,595]);y=555;}page.drawText(line,{x:36,y,size,font:face,color});y-=size+7;line='';}
  let width=0;
  for(const c of t.replace(/\s+/g,' ')){
   const glyph=chars.has(c.codePointAt(0)!)?c:'?';
   const w=face.widthOfTextAtSize(glyph,size);
   if(width+w>765){emit();width=0;}
   line+=glyph;width+=w;
  }
  emit();
 };
 write('PPPSK Innovation Lab — Challenge Report',20,true,rgb(.08,.34,.24));write('Applications '+rows.length+'   ·   Paid invoices '+paid.length+'   ·   Collections KES '+(collected/100).toLocaleString('en-KE'),10,true);y-=10;
 write('RANK  INNOVATION / REFERENCE  CHALLENGE  STATUS  PAYMENT  JUDGES  SCORE',9,true,rgb(.08,.34,.24));
 for(const r of rows){const line=[r.rank||'—',r.title+(r.reference?' / '+r.reference:''),r.challenge||'—',r.status,r.payment,String(r.judges),r.score===''?'—':String(r.score)].join('  ·  ');write(line,8,false);write([r.category,r.invoice,r.decision,'Assigned '+r.assigned,r.progress!==''?r.progress+'%':'',r.latest].filter(Boolean).join(' / '),8,false);}
 const bytes=Buffer.from(await pdf.save());return new NextResponse(bytes,{headers:{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="pppsk-innovation-report.pdf"','Cache-Control':'private, no-store'}});
}
