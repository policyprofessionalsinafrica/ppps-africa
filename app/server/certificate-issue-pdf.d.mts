import type {PreviewField} from './certificate-preview-layout';
import type {Field} from './certificate-fields.mjs';
export function fitToFont(value:string,hasGlyph:(codePoint:number)=>boolean):{text:string;changed:boolean};
export function stampCertificate(artwork:Uint8Array|ArrayBuffer,layout:PreviewField[]|Field[],values:Partial<Record<string,string>>,options?:{preview?:boolean;title?:string}):Promise<{pdf:Buffer;warnings:string[]}>;
