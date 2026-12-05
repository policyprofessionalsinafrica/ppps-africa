export function normalizedEmail(v:unknown):string|null;
export function issueToken(email:string,secret:string,now?:number):string;
export function readToken(token:unknown,secret:string,now?:number):string|null;
export function emailDigest(email:string,secret:string):string;
