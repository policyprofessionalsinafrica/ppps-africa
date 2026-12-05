import type {PreviewField} from './certificate-preview-layout';
export const fieldStyles:Record<string,{size:number;min:number;maxWidth:number;align:'center'|'left'}>;
export function fitToFont(value:string,hasGlyph:(codePoint:number)=>boolean):{text:string;changed:boolean};
export function stampCertificate(artwork:Uint8Array|ArrayBuffer,layout:PreviewField[],values:Partial<Record<string,string>>,options?:{preview?:boolean;title?:string}):Promise<{pdf:Buffer;warnings:string[]}>;
