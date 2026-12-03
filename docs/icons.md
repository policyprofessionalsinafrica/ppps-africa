# CoreUI icon standard

Use `@coreui/icons` 3.1.0 and `app/coreui-icon.tsx` for new native UI icons. Import individual CoreUI Free definitions and use SVGs with currentColor; do not add another icon library or use emoji for controls. Icons accompanying text are decorative; icon-only controls need an accessible name. Preserve branding, logos, photos and original content.

`reference-icons.mjs` replaces matching known SVG signatures in the read-only reference HTML during preparation. Unknown artwork remains unchanged; no scripts are injected into the HTML. The existing CSP and noindex restrictions remain unchanged.

Attribution: CoreUI / creativeLabs, https://github.com/coreui/coreui-icons — free icons CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/); brand icons CC0, trademarks belong to their owners. https://coreui.io/icons/license/ . Changes to markup include sizing and inherited color.

## Flags and social artwork
Tabler Flags (MIT, copyright Paweł Kuna) are stored in public/icons/flags with the upstream license. Kenya, Uganda, Tanzania, Rwanda and African Union SVGs are available; use CountryFlag for native pages. The Kenya flag accompanies the verified Nairobi conference venue. No nationality is inferred from a person's name.

Requested social collection: https://github.com/gauravghongde/social-icons (no reuse license was found in the repository). Do not copy its artwork without permission. The SocialIcon component and reference importer support permission-cleared local SVGs from that collection under public/icons/social (Facebook.svg, Instagram.svg, Tik Tok.svg, WhatsApp.svg); otherwise CoreUI brand icons remain the fallback. Social links and text labels remain intact. No external image CDN is required.

Public attribution is maintained at `/credits`, linked from the imported terms page, rather than as a visible footer credit. The license notices and documentation remain intact.
