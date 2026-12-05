export type DocumentCategory='cv'|'academic'|'other';
export const categories:DocumentCategory[];
export function validCategory(value:unknown):value is DocumentCategory;
export function documentFileName(name:string,category:DocumentCategory):string;
export function classifyDocument(key:string):{category:DocumentCategory;name:string};
