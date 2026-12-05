const esc=(v)=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glyph=(kind)=>{const paths={user:'<circle cx="12" cy="8" r="3.3"/><path d="M4.5 20v-2a7.5 7.5 0 0 1 15 0v2"/>',dashboard:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',file:'<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10z M13 3v7h7 M8 14h8 M8 17h5"/>',award:'<circle cx="12" cy="8" r="5"/><path d="m8 12-2 9 6-3 6 3-2-9"/>',logout:'<path d="M10 17l5-5-5-5 M15 12H3 M15 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/>',chevron:'<path d="m6 9 6 6 6-6"/>'};return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[kind]+'</svg>';};
export function renderAccountDropdown(account){
 const name=String(account.name||'Member').trim().slice(0,100)||'Member';
 const initials=name.split(/\s+/).slice(0,2).map(x=>Array.from(x)[0]).join('').toUpperCase();
 const short=account.admin?'Admin':name.split(/\s+/)[0];
 const role=account.admin?'Administrator':'Member account';
 const item=(href,kind,label)=>'<a class="ppps-account-item" href="'+href+'">'+glyph(kind)+'<span>'+label+'</span></a>';
 return '<div class="ppps-shared-account ppps-account-signed"><details class="ppps-account-menu"><summary aria-label="Open account menu"><span class="ppps-account-avatar">'+esc(initials)+'</span><span class="ppps-account-trigger-text"><small>Welcome back</small><strong>'+esc(short)+'</strong></span><span class="ppps-account-chevron">'+glyph('chevron')+'</span></summary><div class="ppps-account-popover"><div class="ppps-account-identity"><span class="ppps-account-avatar">'+esc(initials)+'</span><div><strong>'+esc(name)+'</strong><small>'+role+'</small></div></div><div class="ppps-account-links">'+(account.admin?item('/admin','dashboard','Admin dashboard'):item('/account','dashboard','My account')+item('/account#profile','user','My profile')+item('/account#invoices','file','Invoices &amp; receipts')+item('/account#certificates','award','My certificates'))+'</div><div class="ppps-account-signout">'+item('/account/logout','logout','Sign out')+'</div></div></details></div>';
}
export function withAccountHeader(html,account){
 if(!account)return html;
 const marker=/<div class="ppps-shared-account">[\s\S]*?<\/div>/;
 if(!marker.test(html))throw Error('Shared account slot missing');
 return html.replace(marker,()=>renderAccountDropdown(account));
}
