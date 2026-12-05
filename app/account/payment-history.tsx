import type {CheckoutOrder} from '../server/plan-catalogue';
import {money} from '../server/invoice-types';
import {displayDate} from './profile-display';
export function PaymentHistory({orders}:{orders:CheckoutOrder[]|null}){
 return <div className="mp-payment-list">{orders===null?<p>Payment history unavailable.</p>:!orders.length?<p>No online checkout records yet.</p>:orders.map(o=><div className="mp-payment-row" key={o.reference}><div><strong>{o.tier} {o.mode==='test'?'· TEST':''}</strong><small>{displayDate(o.created_at)} · {o.reference}</small>{o.invoice_number&&<small>Invoice: {o.invoice_number}</small>}</div><div><strong>{money(o.amount_minor)}</strong><span className={'mp-status mp-'+(o.status==='verified'?'green':'amber')}>{o.status==='verified'?(o.mode==='test'?'Test verified':'Verified · reconcile'):o.status==='review_required'?'Needs review':'Pending'}</span></div></div>)}<small>Verified online payment records do not constitute official receipts or membership activation.</small></div>;
}
