import fs from 'node:fs';
import path from 'node:path';

const manifestPath = path.join(process.cwd(),'public','ppps-reference','routes.json');
const nativeAccountRoutes=new Set(['/','/contact','/academy/corporate-booking','/academy/enrol','/academy/register','/academy/corporate-training','/login','/login/recover','/register','/register/confirm','/plans','/plans/confirm','/plans/return','/newsletter','/privacy','/terms','/conference','/conference/2027/register','/events','/news','/gallery','/academy/training-resources','/academy/e-learning','/academy/cpd-courses','/academy/certification-programmes','/academy/training-calendar','/journal/issues','/get-involved','/get-involved/opportunities','/get-involved/donate','/get-involved/donate/invoice','/academy/corporate-training-proposal']);
const allRoutes=fs.existsSync(manifestPath)?JSON.parse(fs.readFileSync(manifestPath,'utf8')):[];
const proposalAliases=allRoutes.filter(r=>r.source.startsWith('/academy/')&&r.source!=='/academy/corporate-training-proposal'&&typeof r.destination==='string'&&r.destination.startsWith('/ppps-reference/pages/')&&(()=>{try{const html=fs.readFileSync(path.join(process.cwd(),'public',r.destination),'utf8');return /Request a Corporate Training Proposal/i.test(html)&&/<form\b/i.test(html);}catch{return false;}})());
const routes=allRoutes.filter(r=>!nativeAccountRoutes.has(r.source)&&!proposalAliases.some(a=>a.source===r.source)&&!/^\/admin(?:\/|$)/.test(r.source)&&!/^\/editorial(?:\/|$)/.test(r.source));
const aliases = {'/conference/2027/register':'/conference-register?role=delegate','/about-us':'/#about','/policy-research-analysis':'/initiatives#policy-research-analysis','/capacity-building-training':'/initiatives#capacity-building-training','/advocacy-public-engagement':'/initiatives#advocacy-public-engagement','/membership-plans':'/plans','/events-2':'/events','/about-journal':'/journal','/governance-and-secretariat':'/governance','/contact-us':'/contact','/privacy-policy':'/privacy','/terms-and-conditions':'/terms','/opportunities-at-pppsk':'/get-involved/opportunities'};
const policy = "default-src 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";
const nextConfig = {
  experimental:{serverActions:{bodySizeLimit:'26mb'}},
  serverExternalPackages:['pdfkit','standardwebhooks','pdf-lib','@pdf-lib/fontkit'],
  async rewrites() {
    return {beforeFiles:routes.map(({source,destination})=>({source,destination})),afterFiles:[],fallback:[]};
  },
  async redirects() {
    return [...Object.entries(aliases).map(([source,destination])=>({source,destination,permanent:false})),...proposalAliases.map(r=>({source:r.source,destination:'/academy/corporate-training-proposal',permanent:false}))];
  },
  async headers() {
    const headers=[{key:'Cache-Control',value:'no-transform'},{key:'X-Robots-Tag',value:'noindex, nofollow'},{key:'Content-Security-Policy',value:policy},{key:'Referrer-Policy',value:'no-referrer'}];
    const securityHeaders=[{key:'Strict-Transport-Security',value:'max-age=31536000; includeSubDomains'},{key:'X-Content-Type-Options',value:'nosniff'},{key:'X-Frame-Options',value:'SAMEORIGIN'},{key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=(), payment=(), usb=()'},{key:'Content-Security-Policy',value:"frame-ancestors 'self'; base-uri 'self'; object-src 'none'"}];
    const htmlHeaders=[{source:'/:path*',headers:[{key:'Cache-Control',value:'no-transform'},...securityHeaders]}];
    const accountHeaders=['/admin/:path*','/editorial/:path*','/login/:path*','/account/:path*','/register/:path*','/register','/plans','/plans/:path*','/newsletter'].map(source=>({source,headers:[{key:'Cache-Control',value:'private, no-store, no-transform'},{key:'X-Robots-Tag',value:'noindex, nofollow'},{key:'X-Content-Type-Options',value:'nosniff'},{key:'Referrer-Policy',value:'no-referrer'}]}));
    return routes.length ? [...htmlHeaders,...accountHeaders,...routes.map(({source})=>({source,headers})),{source:'/ppps-reference/:path*',headers},{source:'/ppps-reference/optimized/:file',headers:[{key:'Cache-Control',value:'public, max-age=31536000, immutable'}]},{source:'/ppps-reference/assets/:path*',headers:[{key:'Cache-Control',value:'public, max-age=86400, stale-while-revalidate=604800'}]}] : [...htmlHeaders,...accountHeaders];
  }
};
export default nextConfig;
