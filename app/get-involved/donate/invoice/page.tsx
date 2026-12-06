import {DonationForm} from './donation-form';
export const metadata={title:'Donation invoice',robots:{index:false,follow:false}};
export default function DonationInvoice(){return <section className="ppps-service-shell"><article className="ppps-service-card"><p className="auth-kicker">DONATION</p><h1>Make a donation</h1><DonationForm/></article></section>}
