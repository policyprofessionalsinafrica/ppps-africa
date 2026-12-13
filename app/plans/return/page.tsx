import Link from 'next/link';
export const metadata={title:'Manual payment confirmation',robots:{index:false,follow:false}};
export default function PaymentReturn(){
 return <section className="mp-page"><div className="mp-shell"><div className="mp-panel mp-return">
  <p className="mp-eyebrow">MEMBERSHIP</p>
  <h1>Manual payment confirmation</h1>
  <p>Use the M-Pesa Paybill or bank transfer details on your invoice. Include your invoice number as the payment reference.</p>
  <p>If you have already paid, please wait for the Secretariat to confirm your payment. For help, send your invoice number and transaction reference to <a href="mailto:info@pppsk.org">info@pppsk.org</a>.</p>
  <Link className="mp-btn mp-outline" href="/account">View invoices and receipts</Link>
 </div></div></section>;
}
