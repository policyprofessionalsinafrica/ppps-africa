# Public reference archive migration

The supplied website mirror contains static HTML, the original stylesheet and images, and API URL captures. It is NOT a backend or database backup.

## Install read-only preview
Upload the reviewed `ppps-reference.tar.gz` from the migration preparation to the repository root. Do not upload the original mirror, captured API files, client scripts, or private credentials.

`npm run dev` and `npm run build` automatically unpack the reviewed archive into `public/ppps-reference`. The route manifest enables the original public paths when the archive is available. If absent, the existing Next.js preview remains available.

51 routes are included: 39 substantive captures and 12 incomplete pages or registration shells. Forms are disabled, original JavaScript is excluded, and preview routes use a strict no-script/no-form CSP and noindex headers. These are public-page visual references, not completed interactive application features.

## Production migration
Implement and verify server-side authentication, data persistence, authorization, registration, event and Academy workflows, and payment integration before enabling production use. Rebuild interactive elements in native Next.js components. Do not point production DNS at the static preview.
