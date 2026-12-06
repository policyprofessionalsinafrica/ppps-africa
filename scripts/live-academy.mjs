// Replaces never-loading placeholders and disabled "preview only" forms on recovered Academy pages with working links.
// The generated mirror (public/ppps-reference) is rebuilt on every build, so these changes must live here.
const balanced=(html,start)=>{let depth=0;for(const m of html.slice(start).matchAll(/<div\b|<\/div>/g)){depth+=m[0]==='<div'?1:-1;if(depth===0)return start+m.index+m[0].length;}return -1;};
const card=(title,text,href,label)=>'<a class="block border border-gray-200 rounded-2xl p-6 hover:border-[#1a3d28] transition-colors" href="'+href+'"><h3 class="text-xl font-bold text-[#1a3d28] mb-2">'+title+'</h3><p class="text-gray-600 text-sm leading-relaxed mb-3">'+text+'</p><span class="text-sm text-pppsk-green font-semibold">'+label+'</span></a>';
export function liveAcademy(html,route){
 let out=html;
 if(route==='/academy/corporate-training'){
  const i=out.indexOf('<div class="space-y-5"><p class="migration-disabled">');
  const j=i<0?-1:balanced(out,i);
  if(j>0)out=out.slice(0,i)+'<div class="space-y-5"><p class="text-gray-700 leading-relaxed">Tell us about your organisation, the training you need and the number of participants. Sign in with a verified account to submit your request securely; the Academy team will review it and respond with a customised proposal.</p><a class="inline-flex items-center px-7 py-3 bg-[#1a3d28] text-[#dafdd1] font-semibold rounded-lg hover:bg-[#163824] transition-colors" href="/academy/corporate-training-proposal">Request a proposal →</a></div>'+out.slice(j);
  out=out.replace('Complete the form below and our team will be in touch','Our team will be in touch');
 }
 if(route==='/academy/training-resources')out=out.replace(/<div class="space-y-3">(?:<div class="h-16 animate-pulse[^"]*"><\/div>)+<\/div>/,'<p class="font-serif text-sm text-gray-700">Resources are shared with signed-in participants. Log in or register to access guides, calendars and documents.</p>');
 if(route==='/academy'){
  out=out.replace(/(?:<div class="h-40 rounded-2xl bg-gray-100 animate-pulse"><\/div>){3}/,card('PPPSK Executive Masterclass Series','Executive sessions with experienced policy practitioners, academics and leaders.','/academy/programmes/pppsk-executive-masterclass-series','View programme →')+card('Policy Simulation Boot Camp','Experiential learning through realistic policy scenarios.','/academy/programmes/policy-simulation-boot-camp','View programme →')+card('Training calendar','Dates, venues, modes and fees for every upcoming session.','/academy/training-calendar','Open the calendar →'));
  out=out.replace(/(?:<div class="border border-gray-200 rounded-xl p-5 animate-pulse">(?:<div class="h-[34][^>]*><\/div>)+<\/div>){4}/,'<a class="block sm:col-span-2 border border-gray-200 rounded-xl p-6 hover:border-[#1a3d28] transition-colors" href="/academy/training-calendar"><h3 class="text-xl font-bold text-[#1a3d28] mb-2">See every upcoming session</h3><p class="text-gray-600 text-sm leading-relaxed mb-3">The training calendar lists each published session by quarter, with dates, venue, mode and fees, and filters by pillar and mode.</p><span class="text-sm text-pppsk-green font-semibold">Open the training calendar →</span></a>');
 }
 return out;
}
