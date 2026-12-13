import {PDFDocument,StandardFonts,rgb} from 'pdf-lib';
import {currentSession,getRestoredRows} from '../../../../server/session';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
type AwardCertificate={id:string;certificate_number:string;recipient_name:string;innovation_title:string;award_title:string;issued_at:string;revoked_at:string|null};
export async function GET(req:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;if(!/^[0-9a-f-]{36}$/i.test(id))return new Response('Not found',{status:404,headers});
 const session=await currentSession();if(!session)return new Response('Sign in required',{status:401,headers});
 const rows=await getRestoredRows<AwardCertificate>(session,'ppps_innovation_certificates','select=id,certificate_number,recipient_name,innovation_title,award_title,issued_at,revoked_at&id=eq.'+id+'&limit=1');
 const c=rows?.find(x=>x.id===id&&!x.revoked_at);if(!c)return new Response('Not found',{status:404,headers});
 try{
  const pdf=await PDFDocument.create(),page=pdf.addPage([842,595]),{width,height}=page.getSize();
  const regular=await pdf.embedFont(StandardFonts.TimesRoman),bold=await pdf.embedFont(StandardFonts.TimesRomanBold),italic=await pdf.embedFont(StandardFonts.TimesRomanItalic);
  const green=rgb(.04,.27,.20),gold=rgb(.72,.55,.23),ink=rgb(.12,.16,.14),muted=rgb(.36,.4,.37);
  page.drawRectangle({x:22,y:22,width:width-44,height:height-44,borderColor:green,borderWidth:2});
  page.drawRectangle({x:31,y:31,width:width-62,height:height-62,borderColor:gold,borderWidth:.8});
  const center=(text:string,size:number,font=regular,color=ink,y=0)=>page.drawText(text,{x:(width-font.widthOfTextAtSize(text,size))/2,y,size,font,color});
  center('PUBLIC POLICY PROFESSIONALS SOCIETY OF KENYA',13,bold,green,height-98);
  center('CERTIFICATE OF RECOGNITION',17,bold,gold,height-150);
  center('This certificate is proudly presented to',15,italic,muted,height-195);
  center(c.recipient_name,32,bold,green,height-251);
  page.drawLine({start:{x:150,y:height-266},end:{x:width-150,y:height-266},thickness:1,color:gold});
  center('in recognition of the innovation',14,regular,muted,height-304);
  center(c.innovation_title,21,bold,ink,height-337);
  center(c.award_title,18,bold,green,height-372);
  center('PPPSK Innovation Lab · '+new Date(c.issued_at).toLocaleDateString('en-KE',{day:'numeric',month:'long',year:'numeric',timeZone:'Africa/Nairobi'}),12,regular,muted,height-421);
  page.drawLine({start:{x:275,y:111},end:{x:445,y:111},thickness:.8,color:ink});
  const signature='PPPSK Secretariat';page.drawText(signature,{x:360-regular.widthOfTextAtSize(signature,11)/2,y:94,size:11,font:regular,color:ink});
  page.drawText('Certificate No. '+c.certificate_number,{x:52,y:51,size:9,font:regular,color:muted});
  page.drawText('Verified PPPSK Innovation Lab award',{x:width-240,y:51,size:9,font:regular,color:muted});
  const bytes=await pdf.save();const disposition=new URL(req.url).searchParams.get('download')==='1'?'attachment':'inline';
  return new Response(Buffer.from(bytes),{headers:{...headers,'Content-Type':'application/pdf','Content-Disposition':disposition+'; filename="'+c.certificate_number+'.pdf"'}});
 }catch{return new Response('Certificate unavailable',{status:500,headers});}
}
