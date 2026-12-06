import {sameSiteRequest} from '../../../../server/site-origin.mjs';
import {NextResponse} from 'next/server';
import {currentSession,getRestoredRows,adminStorage,certificateAdminRequest} from '../../../../server/session';
import {validateLayout,type PreviewField} from '../../../../server/certificate-preview-layout';
import {cleanCertificateText} from '../../../../server/certificate-issue';
import type {MemberRecord} from '../../../../server/restored-types';
import {stampCertificate} from '../../../../server/certificate-issue-pdf.mjs';
import {validateDesign,isDesign} from '../../../../server/certificate-design.mjs';
import {validateFieldLayout,fieldsFor,dateValues} from '../../../../server/certificate-fields.mjs';
import {renderDesignCertificate} from '../../../../server/certificate-design-pdf.mjs';
import {validateLayoutV3,isLayoutV3,tierWording,defaultLayout} from '../../../../server/certificate-layout.mjs';
import QRCode from 'qrcode';
import {renderLayoutCertificate} from '../../../../server/certificate-layout-pdf.mjs';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const artworkKey=/^certificate-templates\/[0-9a-f-]{36}\.pdf$/;
type Template={id:string;title:string;assignment:string;artwork_key:string;preview_layout:unknown};
type AdminSession=NonNullable<Awaited<ReturnType<typeof currentSession>>>;
async function loadTemplate(session:AdminSession,filter:string):Promise<Template|string>{
 const r=await certificateAdminRequest(session,'/ppps_certificate_templates?select=id,title,assignment,artwork_key,preview_layout&category=eq.membership&'+filter+'&limit=2');
 if(!r.ok)return 'Certificate template service unavailable';
 const rows=await r.json();
 if(!Array.isArray(rows)||rows.length===0)return 'No active certificate template for this membership tier. Upload blank artwork and activate it under Templates.';
 if(rows.length>1)return 'More than one template matches. Keep only one active template per tier.';
 return artworkKey.test(rows[0].artwork_key)?rows[0]:'Template artwork is invalid';
}
async function artwork(session:AdminSession,key:string){const r=await adminStorage(session,'object/authenticated/ppps-private-documents/'+key);return r.ok?new Uint8Array(await r.arrayBuffer()):null;}
function pdfResponse(pdf:Buffer,warnings:string[]){return new Response(new Uint8Array(pdf),{headers:{...headers,'Content-Type':'application/pdf','Content-Disposition':'inline; filename="certificate-preview.pdf"','X-Certificate-Warnings':warnings.join(',')}});}

// POST {mode:'preview'|'issue', member, recipient, membership, certificate}  → stamp the member's active tier template
// POST {mode:'preview', template, layout, recipient, membership, certificate} → layout-editor preview of any template
export async function POST(req:Request){
 const session=await currentSession();if(!session?.admin)return reply({error:'Unauthorized'},403);
 if(!sameSiteRequest(req))return reply({error:'Invalid origin'},403);
 try{
  const raw=await req.text();if(!raw||raw.length>32768)return reply({error:'Invalid request size'},413);
  const b=JSON.parse(raw);const mode=b.mode;
  if(mode!=='preview'&&mode!=='issue')return reply({error:'Invalid mode'},400);
  const text=cleanCertificateText(b);if(typeof text==='string')return reply({error:text},400);
  // Optional issue date (YYYY-MM-DD) fills the issue year / issue date / expiry fields when a template enables them.
  const issuedOn=b.issued===undefined||b.issued===''?new Date().toISOString().slice(0,10):b.issued;
  const dates=dateValues(issuedOn);if(!dates)return reply({error:'Enter a valid issue date.'},400);
  const values={recipient:text.recipient,membership:text.membership,certificate:text.certificate,...dates};

  if(typeof b.template==='string'){
   if(mode!=='preview'||!uuid.test(b.template))return reply({error:'Invalid template'},400);
   if(validateLayoutV3(b.layout)){
    const t3=await loadTemplate(session,'id=eq.'+encodeURIComponent(b.template));if(typeof t3==='string')return reply({error:t3},409);
    const art3=b.layout.background==='template'?await artwork(session,t3.artwork_key):null;
    if(b.layout.background==='template'&&!art3)return reply({error:'Artwork unavailable'},404);
    const out=await renderLayoutCertificate(art3,b.layout,{...values,tier:tierWording(t3.assignment)},{preview:true,title:t3.title});
    return pdfResponse(out.pdf,out.warnings);
   }
   const design=b.design!==undefined;
   const fields=validateFieldLayout(b.layout)?b.layout.fields:null;
   if(design?!validateDesign(b.design):!fields&&!validateLayout(b.layout))return reply({error:design?'Invalid certificate wording':'Invalid field layout'},400);
   const t=await loadTemplate(session,'id=eq.'+encodeURIComponent(b.template));if(typeof t==='string')return reply({error:t},409);
   const art=await artwork(session,t.artwork_key);if(!art)return reply({error:'Artwork unavailable'},404);
   const {pdf,warnings}=design?await renderDesignCertificate(art,b.design,values,{preview:true,title:t.title,tier:t.assignment}):await stampCertificate(art,fields??b.layout as PreviewField[],values,{preview:true,title:t.title});
   return pdfResponse(pdf,warnings);
  }

  if(typeof b.member!=='string'||!uuid.test(b.member))return reply({error:'Select a member'},400);
  const rows=await getRestoredRows<MemberRecord>(session,'ppps_members','select=source_record_id,full_name,membership_tier,membership_number,legacy_status,archived_at&source_record_id=eq.'+encodeURIComponent(b.member)+'&limit=1');
  const m=rows?.[0];
  if(!m||m.archived_at||m.legacy_status!=='active'||!m.membership_tier||!m.membership_number)return reply({error:'Only active members with an assigned tier and membership number can receive a certificate.'},409);
  // With no active template for the tier, the approved built-in PPPSK certificate design is used, so issuing always works.
  const found=await loadTemplate(session,'active=eq.true&assignment=eq.'+encodeURIComponent(m.membership_tier));
  if(typeof found==='string'&&!found.startsWith('No active certificate template'))return reply({error:found},409);
  const t=typeof found==='string'?null:found;
  const v3=t?(isLayoutV3(t.preview_layout)?t.preview_layout:null):defaultLayout();
  const art=v3&&v3.background==='builtin'?null:await artwork(session,t!.artwork_key);if(!art&&!(v3&&v3.background==='builtin'))return reply({error:'Artwork unavailable'},404);
  const title='Membership certificate — '+text.certificate;
  // Verification QR for members on the official register (serial + unguessable code → public /verify page).
  let qr:{png:Buffer;serial:string}|null=null;
  const reg=await getRestoredRows<{verify_code:string;certificate_serial:string}>(session,'ppps_membership_register','select=verify_code,certificate_serial&member_id=eq.'+encodeURIComponent(m.source_record_id)+'&limit=1');
  if(reg?.[0]){const origin=(process.env.NEXT_PUBLIC_SITE_URL?.trim()||'https://www.pppsafrica.org').replace(/\/$/,'');qr={png:await QRCode.toBuffer(origin+'/verify/'+reg[0].verify_code,{margin:1,width:240,errorCorrectionLevel:'M'}),serial:reg[0].certificate_serial};}
  // Templates saved in the click-to-edit design draw all wording; older templates stamp fields onto printed artwork.
  const {pdf,warnings}=v3?await renderLayoutCertificate(art,v3,{...values,tier:tierWording(m.membership_tier)},{preview:mode==='preview',title,qr:qr as never}):isDesign(t!.preview_layout)
   ?await renderDesignCertificate(art!,t!.preview_layout,values,{preview:mode==='preview',title,tier:t!.assignment})
   :await stampCertificate(art!,fieldsFor(t!.preview_layout,t!.assignment),values,{preview:mode==='preview',title});
  if(mode==='preview')return pdfResponse(pdf,warnings);
  // Same private path the existing release workflow accepts; nothing is visible to the member until released.
  const key='certificates/'+m.source_record_id+'/'+crypto.randomUUID()+'.pdf';
  const stored=await adminStorage(session,'object/ppps-private-documents/'+key,{method:'POST',headers:{'Content-Type':'application/pdf','x-upsert':'false'},body:new Uint8Array(pdf)});
  return stored.ok?reply({ok:true,key,warnings},201):reply({error:'Certificate generated but could not be stored. Try again.'},502);
 }catch{return reply({error:'Certificate generation failed'},502);}
}
