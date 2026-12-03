# PPPS Africa

Production target: https://pppsafrica.org/

## Status
Migration preparation only. Original website contents have not yet been extracted or rebuilt. No deployment is configured.

## Backup handling
The original 5.67 GB hosting backup must remain outside Git. Inventory it locally, identify the target website and corresponding database, and migrate only reviewed assets and content. Never commit credentials, private email, personal data, full database dumps or hosting backups.

## Proposed stack
Next.js, TypeScript, Tailwind CSS, Supabase PostgreSQL and Storage, HCode. Confirm compatibility and existing functionality before implementation.

## Migration checklist
- [ ] Identify original website root and database
- [ ] Audit routes, content, templates, plugins and forms
- [ ] Export reviewed content and public assets
- [ ] Rebuild public site and admin features
- [ ] Preserve URL paths and SEO metadata
- [ ] Test authentication, access controls and forms
- [ ] Validate staging build and migration completeness
- [ ] Connect production domain after testing
