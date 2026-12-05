export const fieldLabels={recipient:'Recipient name',membership:'Membership number',certificate:'Certificate number',year:'Issue year',issued:'Issue date',expiry:'Expiry date'} as const;
export type FieldId=keyof typeof fieldLabels;
export type PreviewField={id:FieldId;enabled:boolean;x:number;y:number};
const ids=Object.keys(fieldLabels) as FieldId[];
export function defaultLayout():PreviewField[]{return ids.map((id,i)=>({id,enabled:i<3,x:50,y:[45,58,77,83,88,93][i]}));}
export function validateLayout(value:unknown):value is PreviewField[]{return Array.isArray(value)&&value.length===ids.length&&new Set(value.map(v=>v?.id)).size===ids.length&&value.every(v=>v&&typeof v==='object'&&ids.includes(v.id)&&typeof v.enabled==='boolean'&&Number.isFinite(v.x)&&v.x>=15&&v.x<=85&&Number.isFinite(v.y)&&v.y>=7&&v.y<=93&&Object.keys(v).every(k=>['id','enabled','x','y'].includes(k)));}
export function savedLayout(value:unknown){return validateLayout(value)?value:defaultLayout();}
export function pagination(total:number,size:number,page:number){const pages=Math.max(1,Math.ceil(total/size)),current=Math.min(Math.max(1,page),pages);return {pages,current,start:(current-1)*size,end:Math.min(current*size,total)};}
