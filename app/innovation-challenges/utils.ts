export function dateLabel(v?:string|null){return v?new Intl.DateTimeFormat('en-KE',{dateStyle:'medium',timeZone:'Africa/Nairobi'}).format(new Date(v)):'';}
