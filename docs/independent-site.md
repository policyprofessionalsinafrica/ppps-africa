# Independent website migration

All website navigation uses local paths on the deployed host. The primary 51 routes serve saved, reviewed HTML from the archive; before the archive is installed the native Next.js route index supplies 50 local section shells plus the native homepage. Old migration aliases redirect only to local paths. No original-site image fallback exists.

Upload the updated ppps-reference.tar.gz (210 files including local native homepage images) to the repository root and deploy. The archive includes public HTML and assets only. The importer also rewrites old-host HTML href/src/action/poster attributes for previously prepared archives. Contact email addresses and third-party social/partner links remain as originally supplied; changing email addresses requires confirmed mailboxes.

Read-only preview: forms, payments, registration and login require new backend implementation. Incomplete captures must be completed from source data. Production DNS and indexing must remain disabled until review.
