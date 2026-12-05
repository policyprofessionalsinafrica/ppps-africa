// Validation for the editable certificate fields (name, membership ID, certificate number).
export type CertificateText={recipient:string;membership:string;certificate:string};
const controlChars=/[\u0000-\u001f\u007f]/;
export function cleanCertificateText(input:unknown):CertificateText|string{
 if(!input||typeof input!=='object')return 'Enter the certificate details.';
 const v=input as Record<string,unknown>;
 const read=(k:string)=>typeof v[k]==='string'?(v[k] as string).replace(/\s+/g,' ').trim():'';
 const recipient=read('recipient'),membership=read('membership'),certificate=read('certificate');
 if(!recipient||recipient.length>120||controlChars.test(recipient))return 'Enter the member name as it should appear (up to 120 characters).';
 if(!/^[A-Za-z0-9][A-Za-z0-9 ./-]{0,59}$/.test(membership))return 'Membership ID may use letters, digits, spaces, "-", "/" and "." (up to 60 characters).';
 if(!/^[A-Za-z0-9][A-Za-z0-9 ./-]{0,59}$/.test(certificate))return 'Certificate number may use letters, digits, spaces, "-", "/" and "." (up to 60 characters).';
 return {recipient,membership,certificate};
}
