import './journal.css'
export default function Journal({children}:{children:React.ReactNode}){
 return <div className="jj"><nav aria-label="Public Policy Professionals Journal"><a href="/journal">PPPJ <i> / </i> Journal</a><a href="/journal/issues">Issues</a><a href="/journal/ethical-guidelines">Ethics</a><a href="/journal/submit">Submit research</a><a href="/journal/desk">My desk ↗</a></nav>{children}</div>
}
