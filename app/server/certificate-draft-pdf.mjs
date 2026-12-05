import PDFDocument from 'pdfkit';
export async function renderCertificateDraft(member,graduateLayout){
 if(Array.isArray(graduateLayout))return renderGraduateDraft(member,graduateLayout);
 const doc=new PDFDocument({size:'A4',layout:'landscape',margin:48,info:{Title:'Certificate draft — not valid',Author:'PPPSK'}});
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

async function renderGraduateDraft(member,layout){
 const width=5796*72/600,height=8197*72/600;
 const doc=new PDFDocument({size:[width,height],margin:0,info:{Title:'Graduate certificate draft — not valid',Author:'PPPSK'}});
 const buffers=[];const result=new Promise((resolve,reject)=>{doc.on('data',v=>buffers.push(v));doc.on('end',()=>resolve(Buffer.concat(buffers)));doc.on('error',reject);});
 const w=doc.page.width,h=doc.page.height;
 const centered=(value,y,size,color='#193d2b',font='Helvetica-Bold')=>doc.font(font).fontSize(size).fillColor(color).text(value,30,y,{width:w-60,align:'center',lineBreak:false});
 doc.rect(16,16,w-32,h-32).lineWidth(1.2).strokeColor('#b59a5d').stroke();
 doc.rect(0,0,w,60).fill('#a52b2b');centered('DRAFT — NOT VALID',21,23,'#ffffff');
 centered('PPPSK · GRADUATE MEMBERSHIP',h*.14,20);
 centered('Certificate layout review',h*.25,28);
 centered('Unsigned draft for administrative review',h*.32,14,'#53615a','Helvetica');
 const values={recipient:String(member.full_name??'').slice(0,200),membership:'Membership: '+String(member.membership_number??'').slice(0,100),certificate:'Certificate number: NOT ISSUED',year:'Issue year: NOT ISSUED',issued:'Issue date: NOT ISSUED',expiry:'Expiry date: NOT ISSUED'};
 for(const f of layout){
  if(!f.enabled||!Object.hasOwn(values,f.id))continue;
  const value=values[f.id];let size=f.id==='recipient'?19:12;doc.font(f.id==='recipient'?'Times-Bold':'Helvetica-Bold').fontSize(size);
  const x=Math.max(48,Math.min(w-48,w*f.x/100)),y=Math.max(78,Math.min(h-28,h*f.y/100));
  const maxWidth=Math.min(w*.78,2*Math.min(x-20,w-x-20));
  while(size>7&&doc.widthOfString(value)>maxWidth){size-=.5;doc.fontSize(size);}
  const clipped=doc.widthOfString(value)>maxWidth?value.slice(0,Math.max(8,Math.floor(value.length*maxWidth/doc.widthOfString(value))-3))+'...':value;
  const textWidth=doc.widthOfString(clipped);
  doc.fillColor('#243b30').text(clipped,x-textWidth/2,y-size/2,{lineBreak:false});
 }
 // Deliberate unsigned and visibly invalid output. No original signature/seal artwork.
 doc.save();doc.rotate(-27,{origin:[w/2,h/2]});doc.opacity(.22);centered('PREVIEW — NOT VALID',h*.5,38,'#a52b2b');doc.restore();
 centered('DRAFT ONLY • NO SIGNATURE OR SEAL • NOT ISSUED',h*.91,12,'#a52b2b');
 doc.end();return result;
}
