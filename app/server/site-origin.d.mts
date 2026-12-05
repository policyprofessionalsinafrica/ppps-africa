export function siteOrigin():string;
export function allowedSiteOrigin(origin:string|null):boolean;
export function validSiteSender(from:string|null|undefined):boolean;
export function sameSiteRequest(req:Request):boolean;
