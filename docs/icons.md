# CoreUI icon standard

Use `@coreui/icons` 3.1.0 and `app/coreui-icon.tsx` for new native UI icons. Import individual CoreUI Free definitions and use SVGs with currentColor; do not add another icon library or use emoji for controls. Icons accompanying text are decorative; icon-only controls need an accessible name. Preserve branding, logos, photos and original content.

`reference-icons.mjs` replaces matching known SVG signatures in the read-only reference HTML during preparation. Unknown artwork remains unchanged; no scripts are injected into the HTML. The existing CSP and noindex restrictions remain unchanged.

Attribution: CoreUI / creativeLabs, https://github.com/coreui/coreui-icons — free icons CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/); brand icons CC0, trademarks belong to their owners. https://coreui.io/icons/license/ . Changes to markup include sizing and inherited color.
