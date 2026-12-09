// Site-wide floating widgets: the JotForm AI agent and a WhatsApp chat button.
// Shared by the React layout, the prebuilt reference pages and the Content-Security-Policy headers.

export const JOTFORM_AGENT_SRC='https://cdn.jotfor.ms/agent/embedjs/01a25971250870008df1c73e257d746e031b/embed.js';
export const WHATSAPP_NUMBER='254737971639';
export const WHATSAPP_MESSAGE='Hello PPPS Africa, I would like to make an enquiry.';
export const WHATSAPP_URL='https://wa.me/'+WHATSAPP_NUMBER+'?text='+encodeURIComponent(WHATSAPP_MESSAGE);

const WHATSAPP_PATH='M23.328 19.177c-.401-.203-2.354-1.156-2.719-1.292-.365-.13-.63-.198-.896.203-.26.391-1.026 1.286-1.26 1.547s-.464.281-.859.104c-.401-.203-1.682-.62-3.203-1.984-1.188-1.057-1.979-2.359-2.214-2.76-.234-.396-.026-.62.172-.818.182-.182.401-.458.604-.698.193-.24.255-.401.396-.661.13-.281.063-.5-.036-.698s-.896-2.161-1.229-2.943c-.318-.776-.651-.677-.896-.677-.229-.021-.495-.021-.76-.021s-.698.099-1.063.479c-.365.401-1.396 1.359-1.396 3.297 0 1.943 1.427 3.823 1.625 4.104.203.26 2.807 4.26 6.802 5.979.953.401 1.693.641 2.271.839.953.302 1.823.26 2.51.161.76-.125 2.354-.964 2.688-1.901.339-.943.339-1.724.24-1.901-.099-.182-.359-.281-.76-.458zM16.083 29h-.021c-2.365 0-4.703-.641-6.745-1.839l-.479-.286-5 1.302 1.344-4.865-.323-.5a13.17 13.17 0 0 1-2.021-7.01c0-7.26 5.943-13.182 13.255-13.182 3.542 0 6.865 1.38 9.365 3.88a13.06 13.06 0 0 1 3.88 9.323C29.328 23.078 23.39 29 16.088 29zM27.359 4.599C24.317 1.661 20.317 0 16.062 0 7.286 0 .14 7.115.135 15.859c0 2.792.729 5.516 2.125 7.927L0 32l8.448-2.203a16.1 16.1 0 0 0 7.615 1.932h.005c8.781 0 15.927-7.115 15.932-15.865 0-4.234-1.651-8.219-4.661-11.214z';

// Sits on the right, above the JotForm agent launcher (bottom right) so the two never overlap.
export const WHATSAPP_CSS='.ppps-whatsapp{position:fixed;right:22px;bottom:104px;z-index:2147483000;width:58px;height:58px;border-radius:50%;background:#25d366;color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 18px rgba(0,0,0,.25);text-decoration:none;transition:transform .15s ease,box-shadow .15s ease}.ppps-whatsapp:hover,.ppps-whatsapp:focus-visible{transform:scale(1.07);box-shadow:0 8px 22px rgba(0,0,0,.3);color:#fff}.ppps-whatsapp:focus-visible{outline:3px solid #193e2b;outline-offset:3px}.ppps-whatsapp svg{width:32px;height:32px;fill:currentColor}@media (max-width:600px){.ppps-whatsapp{right:16px;bottom:92px;width:52px;height:52px}.ppps-whatsapp svg{width:28px;height:28px}}@media print{.ppps-whatsapp{display:none}}';

export const whatsappButtonHtml='<a class="ppps-whatsapp" href="'+WHATSAPP_URL.replace(/&/g,'&amp;')+'" target="_blank" rel="noopener noreferrer" aria-label="Chat with PPPS Africa on WhatsApp" title="Chat with us on WhatsApp"><svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="'+WHATSAPP_PATH+'"/></svg></a>';

/** Markup appended before </body> on the prebuilt (static) reference pages. */
export const siteWidgetsHtml='<style id="ppps-whatsapp-css">'+WHATSAPP_CSS+'</style>'+whatsappButtonHtml+'<script src="'+JOTFORM_AGENT_SRC+'" async></script>';

// The recovered pages carry an older WhatsApp bubble (no prefilled message); it is replaced by ours.
const legacyWhatsapp=/<div class="fixed bottom-8 right-8 z-50">(?:(?!<div class="fixed )[\s\S])*?aria-label="Chat on WhatsApp"[\s\S]*?<\/a><\/div><\/div>/gi;
export function addSiteWidgets(page){
 if(page.includes('class="ppps-whatsapp"'))return page;
 const html=page.replace(legacyWhatsapp,'');
 return /<\/body>/i.test(html)?html.replace(/<\/body>/i,siteWidgetsHtml+'</body>'):html+siteWidgetsHtml;
}

// Strict policy for the static reference pages, opened only for the JotForm agent.
const jot='https://*.jotfor.ms https://*.jotform.com https://*.jotform.io';
export const referencePagePolicy=["default-src 'none'","img-src 'self' data: blob: https:","style-src 'self' 'unsafe-inline' "+jot,"font-src 'self' data: "+jot,"script-src "+jot,"connect-src "+jot+" wss://*.jotform.com","frame-src "+jot,"media-src "+jot+" blob:","worker-src blob:","form-action 'none'","base-uri 'none'","frame-ancestors 'none'"].join('; ');
