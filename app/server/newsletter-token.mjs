import {createHash,createCipheriv,createDecipheriv,randomBytes,createHmac} from 'node:crypto';
export function normalizedEmail(v){if(typeof v!=='string')return null;const e=v.trim().toLowerCase();return e.length<=254&&/^[a-z0-9.!#$%&'*+/=?^_\x60{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/i.test(e)?e:null;}
export function issueToken(email,secret,now=Date.now()){
 const key=createHash('sha256').update('pppsk-newsletter-token:'+secret).digest(),iv=randomBytes(12);
 const cipher=createCipheriv('aes-256-gcm',key,iv);
 const data=Buffer.concat([cipher.update(JSON.stringify({email,exp:now+86400000}),'utf8'),cipher.final()]);
 return Buffer.concat([iv,cipher.getAuthTag(),data]).toString('base64url');
}
export function readToken(token,secret,now=Date.now()){
 if(typeof token!=='string'||token.length>1500||!/^[A-Za-z0-9_-]+$/.test(token))return null;
 try{const bytes=Buffer.from(token,'base64url'),key=createHash('sha256').update('pppsk-newsletter-token:'+secret).digest();
 const decipher=createDecipheriv('aes-256-gcm',key,bytes.subarray(0,12));decipher.setAuthTag(bytes.subarray(12,28));
 const d=JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)),decipher.final()]).toString('utf8'));
 return Number.isSafeInteger(d.exp)&&d.exp>=now&&d.exp<=now+86400000?normalizedEmail(d.email):null;}catch{return null;}
}
export function emailDigest(email,secret){return createHmac('sha256',secret).update('newsletter:'+email).digest('hex');}
