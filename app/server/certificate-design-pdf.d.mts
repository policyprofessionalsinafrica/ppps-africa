import type {CertificateDesign} from './certificate-design.mjs';
export function renderDesignCertificate(artwork:Uint8Array|ArrayBuffer,design:CertificateDesign,values:{recipient:string;membership:string;certificate:string},options?:{preview?:boolean;title?:string;tier?:string}):Promise<{pdf:Buffer;warnings:string[]}>;
export function artworkBackgroundJpeg(artwork:Uint8Array|ArrayBuffer):Promise<Buffer|null>;
