import {headers} from 'next/headers';
import {authConfig} from '../../server/auth-config';
export const dynamic='force-dynamic';
export const metadata={title:'Verify PPPSK membership',robots:{index:false,follow:false}};
type Result={found:boolean;valid?:boolean;name?:string;category?:string;membership_number?:string;serial?:string;admitted_on?:string;expires_on?:string|null};
async function lookup(code:string):Promise<Result|null>{
 if(!/^[a-f0-9]{10,40}$/i.test(code))return {found:false};
 const {url,key}=authConfig();
 try{const r=await fetch(url+'/rest/v1/rpc/ppps_verify_membership',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({p_code:code}),cache:'no-store',signal:AbortSignal.timeout(10000)});if(!r.ok)return null;return await r.json();}catch{return null;}
}
const day=(d?:string|null)=>d?new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}):'-';
export default async function Verify({params}:{params:Promise<{code:string}>}){
 await headers();const {code}=await params;const r=await lookup(code);
 return <main style={{maxWidth:560,margin:'4rem auto',padding:'0 1rem',fontFamily:'system-ui,sans-serif'}}>
  <p style={{letterSpacing:'.12em',fontSize:12,color:'#6b7280'}}>PPPSK MEMBERSHIP VERIFICATION</p>
  {r===null?<><h1>Verification unavailable</h1><p>The register could not be reached. Please try again shortly or contact info@pppsk.org.</p></>
  :!r.found?<><h1 style={{color:'#b3261e'}}>Not found</h1><p>No membership certificate matches this code. If you scanned a PPPSK certificate, please contact info@pppsk.org.</p></>
  :<><h1 style={{color:r.valid?'#1d6b4f':'#b3261e'}}>{r.valid?'Valid PPPSK membership':'Membership not currently valid'}</h1>
   <dl style={{display:'grid',gridTemplateColumns:'auto 1fr',gap:'.6rem 1.2rem'}}><dt>Name</dt><dd>{r.name}</dd><dt>Category</dt><dd>{r.category}</dd><dt>Membership number</dt><dd>{r.membership_number}</dd><dt>Certificate serial</dt><dd>{r.serial}</dd><dt>Admitted</dt><dd>{day(r.admitted_on)}</dd>{r.expires_on&&<><dt>Valid until</dt><dd>{day(r.expires_on)}</dd></>}</dl>
   <p style={{color:'#6b7280',fontSize:14}}>Issued by the Public Policy Professionals Society of Kenya (PPPSK).</p></>}
 </main>;
}
