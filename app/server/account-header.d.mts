export type HeaderAccount={name:string;admin:boolean};
export function renderAccountDropdown(account:HeaderAccount):string;
export function withAccountHeader(html:string,account:HeaderAccount|null):string;
