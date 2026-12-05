import {NextResponse} from 'next/server';
import {currentSession,getRestoredRows} from '../../../server/session';
import {orderFields,type CheckoutOrder} from '../../../server/plan-catalogue';
export const dynamic='force-dynamic';
export async function GET(req:Request){
 const session=await currentSession();const headers={'Cache-Control':'private, no-store'};
 if(!session?.admin)return NextResponse.json({error:'Unauthorized'},{status:403,headers});
 const id=new URL(req.url).searchParams.get('member')??'';
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id))return NextResponse.json({error:'Invalid member'},{status:400,headers});
 const orders=await getRestoredRows<CheckoutOrder>(session,'ppps_membership_checkout','select='+orderFields+'&member_id=eq.'+encodeURIComponent(id)+'&order=created_at.desc&limit=50');
 return NextResponse.json({orders},{headers,status:orders===null?503:200});
}
