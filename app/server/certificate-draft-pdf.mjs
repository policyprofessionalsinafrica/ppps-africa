import PDFDocument from 'pdfkit';
export async function renderCertificateDraft(member){
 const doc=new PDFDocument({size:'A4',layout:'landscape',margin:48,info:{Title:'Certificate draft — not valid',Author:'PPPS Africa'}});
 const buffers=[];const result=new Promise((resolve,reject)=>{doc.on('data',x=>buffers.push(x));doc.on('end',()=>resolve(Buffer.concat(buffers)));doc.on('error',reject);});
 const w=doc.page.width,h=doc.page.height,center=(v,y,size,color='#173d2e',font='Helvetica')=>doc.font(font).fontSize(size).fillColor(color).text(String(v??'—'),58,y,{width:w-116,align:'center'});
 doc.rect(20,20,w-40,h-40).lineWidth(2).strokeColor('#ba9b52').stroke();
 center('PUBLIC POLICY PROFESSIONALS SOCIETY OF KENYA',80,16,'#173d2e','Helvetica-Bold');
 center('MEMBERSHIP CERTIFICATE — DRAFT',137,25,'#173d2e','Helvetica-Bold');
 center('Proposed recipient',205,15);
 center(member.full_name,244,26,'#173d2e','Helvetica-Bold');
 center(member.membership_tier,304,19);
 center('Membership number: '+member.membership_number,352,15);
 center('PREVIEW — NOT VALID FOR OFFICIAL USE',436,23,'#a52b2b','Helvetica-Bold');
 center('Approved artwork, official numbering and issuance authorization required.',480,11,'#535353');
 doc.end();return result;
}
