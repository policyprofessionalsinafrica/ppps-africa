'use client';
import {useEffect,useState} from 'react';
import type {CheckoutOrder} from '../server/plan-catalogue';
import {PaymentHistory} from '../account/payment-history';
export function OnlineMembershipPayments({memberId}:{memberId:string}){
 const [orders,setOrders]=useState<CheckoutOrder[]|null>(null);
 useEffect(()=>{let active=true;fetch('/api/admin/membership-payments?member='+encodeURIComponent(memberId),{cache:'no-store'}).then(async r=>{if(!r.ok)throw Error();const d=await r.json();if(active)setOrders(Array.isArray(d.orders)?d.orders:null);}).catch(()=>{if(active)setOrders(null);});return()=>{active=false;};},[memberId]);
 return <section className="ap-profile-card"><h3>Previous online membership payments</h3><PaymentHistory orders={orders}/><p className="ap-muted">Verify the live Paystack reference and reconcile the official invoice and receipt using the existing billing workflow. Test transactions are not payments.</p></section>;
}
