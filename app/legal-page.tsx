import Link from 'next/link';
import {CoreIcon} from './coreui-icon';
const documents={
  "privacy": {
    "title": "Privacy Policy",
    "intro": "Your privacy matters. This notice explains how the Public Policy Professionals Society of Kenya (PPPSK) website handles information, and the choices available to you.",
    "sections": [
      [
        "Scope and contact",
        "This notice concerns the PPPSK website at pppsafrica.org. For privacy enquiries, contact the Society at info@pppsk.org. The current website provides public information and previews of membership services; online account creation, document submission and payments are not enabled."
      ],
      [
        "Information you provide",
        "If you contact the Society, your message and contact information may be used to respond. Please share only what is necessary for your enquiry. Do not email passwords, national identity numbers, payment credentials or copies of identity documents."
      ],
      [
        "Membership information",
        "The proposed membership process includes name, username, email, telephone, identity and demographic details, location, professional background and supporting documents. These fields are currently disabled. Before collection begins, the Society must confirm which fields are necessary, the purposes and lawful bases, access restrictions and retention periods. Identity information and credentials must not be publicly displayed."
      ],
      [
        "Technical information and cookies",
        "Hosting infrastructure may process technical information such as IP addresses and request logs for delivery, troubleshooting and security. Your browser may store technical data necessary to use the website. Any future optional analytics or marketing technology requires a separate assessment and appropriate notices and choices. The current hosting log retention and cookie inventory have not yet been confirmed."
      ],
      [
        "Use and disclosure",
        "Information received through enquiries may be used to answer questions and administer requested services. Any future membership processing must be limited to specified lawful purposes. Hosting, email and payment providers, if engaged, should receive only information necessary for their contracted function and be subject to appropriate safeguards. Disclosures required by law may occur."
      ],
      [
        "Security, retention and transfers",
        "The Society should limit access to personal information, use suitable security controls and retain information only for justified purposes. Exact retention schedules, processor arrangements and international transfer safeguards must be confirmed before the membership system is activated. No website can guarantee absolute security."
      ],
      [
        "Your data protection rights",
        "Under Kenya’s Data Protection Act, 2019, individuals have rights including information about data use, access to their personal data, objection to processing, correction of inaccurate or misleading information and deletion where applicable. Other rights and limitations may apply. Contact the Society to exercise your rights; you may also raise a complaint with the Office of the Data Protection Commissioner."
      ],
      [
        "Changes and enquiries",
        "This notice should be reviewed whenever data collection or website services change. Contact info@pppsk.org for questions or requests. The privacy notice must be approved and updated against actual processing practices before live registration or payments are enabled."
      ]
    ]
  },
  "terms": {
    "title": "Terms & Conditions",
    "intro": "These website-use terms explain how to access and use the public information and resources provided by the Public Policy Professionals Society of Kenya (PPPSK).",
    "sections": [
      [
        "About these terms",
        "These terms apply to use of pppsafrica.org. They are proposed website-use terms for the current informational service, not an approved membership contract, conference booking agreement or payment policy."
      ],
      [
        "Using the website",
        "Use the website lawfully and respectfully. Do not interfere with security, disrupt services, impersonate others, distribute malicious material or attempt unauthorized access to accounts or information."
      ],
      [
        "Membership and eligibility",
        "Membership information is available on the plans page. The registration design indicates an adult eligibility requirement of at least 18 years. Final admission criteria, categories, fees and approval procedures must be confirmed by the Society. Submitting an enquiry does not establish membership."
      ],
      [
        "Academy, conferences and events",
        "Programme descriptions and event information are provided for planning purposes. Confirm dates, availability, prices, eligibility and participation conditions with the relevant team before making arrangements. Any booking, cancellation or refund terms must be clearly supplied before payment."
      ],
      [
        "Accounts and payments",
        "Online account creation, sign-in and payments are not active in the current version. Do not send credentials or payment details through general enquiry channels. When these services are activated, applicable account security, payment and cancellation conditions must be published."
      ],
      [
        "Intellectual property and publications",
        "Respect applicable copyright, trademarks and publication rights. Third-party assets retain their respective ownership and license terms. Obtain permission where required before reproducing protected content. Journal submissions are subject to the published editorial and ethical guidelines."
      ],
      [
        "External links and information accuracy",
        "External links are provided for convenience and are subject to the relevant third party’s terms. Website information may change. Verify material details before relying on them for decisions. Nothing in these terms removes rights or remedies that cannot lawfully be excluded."
      ],
      [
        "Applicable law and questions",
        "Kenyan law applies where relevant. Contact the Society at info@pppsk.org with questions or concerns. Any formal dispute, membership, refund or contractual provisions require organizational review and approval before transactional services launch."
      ]
    ]
  }
} as const;
export function LegalPage({kind}:{kind:keyof typeof documents}){
 const d=documents[kind];return <article className="legal-page"><div className="legal-hero"><div className="legal-width"><nav aria-label="Breadcrumb"><Link href="/">Home</Link><span> / </span>Legal</nav><p className="legal-eyebrow">PPPSK · Governance & trust</p><h1>{d.title}</h1><p>{d.intro}</p><span className="legal-version">Draft for organizational approval · Website information service</span></div></div><div className="legal-width legal-layout"><aside className="legal-sidebar"><p className="legal-eyebrow">On this page</p><nav aria-label="Document contents">{d.sections.map(([title],i)=><a key={title} href={'#section-'+(i+1)}><span>{String(i+1).padStart(2,'0')}</span>{title}</a>)}</nav><div className="legal-contact"><CoreIcon name="mail" size={24}/><strong>Have a question?</strong><a href="mailto:info@pppsk.org">info@pppsk.org</a></div></aside><div className="legal-paper">{d.sections.map(([title,body],i)=><section key={title} id={'section-'+(i+1)}><p className="legal-number">{String(i+1).padStart(2,'0')}</p><h2>{title}</h2><p>{body}</p>{kind==='privacy'&&i===6&&<p><a href="https://kenyalaw.org/akn/ke/act/2019/24/">Data Protection Act, 2019</a> · <a href="https://www.odpc.go.ke/file-a-complaint/">ODPC complaints</a></p>}</section>)}<div className="legal-related"><Link href={kind==='privacy'?'/terms':'/privacy'}>{kind==='privacy'?'Terms & Conditions':'Privacy Policy'} <CoreIcon name="arrow" size={15}/></Link><Link href="/credits">Website credits</Link><Link href="/contact">Contact us</Link></div></div></div></article>
}
