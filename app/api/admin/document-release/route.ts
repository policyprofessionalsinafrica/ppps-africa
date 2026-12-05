import {sameSiteRequest} from '../../../server/site-origin.mjs';
import {currentSession,releaseDocument} from '../../../server/session';
import {NextResponse} from 'next/server';
export const dynamic='force-dynamic';
export async function POST(req:Request){const s=await currentSession();if(!s?.admin||!sameSiteRequest(req))return NextResponse.json({error:'Unauthorized'},{status:403});try{const data=await req.json();if(typeof data.key!=='string'||data.ack!==true||! /^(invoices\/PPPSK-INV-[0-9]{4}-[0-9]+|certificates\/[0-9a-f-]{36})\/[0-9a-f-]{36}[.]pdf$/.test(data.key))return NextResponse.json({error:'Invalid approval'},{status:400});const ok=await releaseDocument(s,data.key);return NextResponse.json({ok},{status:ok?200:409});}catch{return NextResponse.json({error:'Invalid request'},{status:400});}}
