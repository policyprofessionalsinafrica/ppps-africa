'use client';
import Script from 'next/script';
import {usePathname} from 'next/navigation';
import {JOTFORM_AGENT_SRC,WHATSAPP_CSS,whatsappButtonHtml} from './site-widgets-shared.mjs';

/** JotForm AI agent and floating WhatsApp button on public pages (not in the admin or editorial dashboards). */
export function SiteWidgets(){
 const path=usePathname()||'/';
 if(/^\/(admin|editorial)(\/|$)/.test(path))return null;
 return <>
  <style>{WHATSAPP_CSS}</style>
  <span style={{display:'contents'}} dangerouslySetInnerHTML={{__html:whatsappButtonHtml}}/>
  <Script id="jotform-agent" src={JOTFORM_AGENT_SRC} strategy="afterInteractive"/>
 </>;
}
