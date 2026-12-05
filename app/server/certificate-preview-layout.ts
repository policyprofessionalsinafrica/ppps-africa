export const fieldLabels={recipient:'Recipient name',membership:'Membership number',certificate:'Certificate number',year:'Issue year',issued:'Issue date',expiry:'Expiry date'} as const;
export type FieldId=keyof typeof fieldLabels;
export type PreviewField={id:FieldId;enabled:boolean;x:number;y:number};
const ids=Object.keys(fieldLabels) as FieldId[];
export function defaultLayout():PreviewField[]{return ids.map((id,i)=>({id,enabled:i<3,x:50,y:[45,58,77,83,88,93][i]}));}
export function validateLayout(value:unknown):value is PreviewField[]{return Array.isArray(value)&&value.length===ids.length&&new Set(value.map(v=>v?.id)).size===ids.length&&value.every(v=>v&&typeof v==='object'&&ids.includes(v.id)&&typeof v.enabled==='boolean'&&Number.isFinite(v.x)&&v.x>=15&&v.x<=85&&Number.isFinite(v.y)&&v.y>=7&&v.y<=98&&Object.keys(v).every(k=>['id','enabled','x','y'].includes(k)));}
export function savedLayout(value:unknown){return validateLayout(value)?value:defaultLayout();}
export function pagination(total:number,size:number,page:number){const pages=Math.max(1,Math.ceil(total/size)),current=Math.min(Math.max(1,page),pages);return {pages,current,start:(current-1)*size,end:Math.min(current*size,total)};}

// Dimensions from the supplied Graduate generator; no signed artwork or credentials are embedded.
export const graduateSource={width:5796,height:8197,dpi:600} as const;
export function isGraduateTier(tier:unknown){return typeof tier==='string'&&['graduate','graduate member'].includes(tier.trim().toLowerCase());}
export function graduateGeneratorLayout():PreviewField[]{
 const positions:Partial<Record<FieldId,[number,number]>>={recipient:[3275,4520],membership:[3395,5915],certificate:[3330,7965]};
 return defaultLayout().map(f=>{const p=positions[f.id];return p?{...f,x:Math.round(p[0]/graduateSource.width*10000)/100,y:Math.round(p[1]/graduateSource.height*10000)/100}:f;});
}
export function templateLayout(value:unknown,tier:unknown){return validateLayout(value)?value:isGraduateTier(tier)?graduateGeneratorLayout():defaultLayout();}
