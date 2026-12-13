'use client';
import {usePathname} from 'next/navigation';
import {WHATSAPP_CSS,whatsappButtonHtml} from './site-widgets-shared.mjs';

/** Floating WhatsApp button on public pages (not in the admin or editorial dashboards). */
export function SiteWidgets(){
 const path=usePathname()||'/';
 if(/^\/(admin|editorial)(\/|$)/.test(path))return null;
 return <>
  <style>{WHATSAPP_CSS}</style>
  <span style={{display:'contents'}} dangerouslySetInnerHTML={{__html:whatsappButtonHtml}}/>
 </>;
}
