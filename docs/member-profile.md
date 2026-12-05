# Member detail
Source-inspired responsive profile with personal, location, professional, expertise, motivation, supporting document and membership sections. Source profile fields are admin-only and separately imported; one supplied source profile is restored. Missing data is explicit. Supporting document filenames are metadata, not uploaded bytes. Documents are private; original expiring source URLs are not copied. Existing membership invoice and certificate tools remain available; certificate regeneration is disabled pending approved issuance workflow.


Member self-service: Edit profile sends new users with no assigned tier or established membership to `/plans`. The initial application remains accessible separately at `/register`. Established memberships, archived profiles and administrator editing are unaffected. Plan selection must assign the actual membership tier before the editing button reopens. The registration form retains ID type rather than collecting raw identity numbers.

Members with a verified linked profile and selected plan can open `/register?edit=1` (or Register) to review prefilled details in the four-step form and save to their own record. Existing membership finance, status and document references are not modified by the profile save. New applicants still complete a fresh form; unsaved guest data is not retained persistently. Existing uploaded PDFs remain in Other supporting documents. Newly uploaded CV and academic PDFs are categorized by a bounded filename marker within the existing RLS-protected storage key format; no changes to original stored files or storage permissions. Only PDF files up to 20 MB are accepted. No raw government ID numbers or identity verification uploads are added.

Optional internal conference reference: the new PPPSK-issued reference is separate from ID type, with a required PPPSK-CONF-20YY- prefix and a 1–6 digit event sequence. This is a newly chosen format, not a claim that historical badges used it. Members can enter it in registration/edit profile and reveal it in My Account; admin member details also show a masked reference. RLS protects the existing profile row, with verified member self-service and admin read. No public listing, authentication, government ID/passport collection, or automatic attendance verification. Existing records default to null and older edit operations preserve the reference.

Member-visible application documents: CVs and academic certificates placed in a member's profile slots (`supporting/<member>/<cv|academic-N>/<id>.pdf`, e.g. via /admin/document-import) appear read-only in that member's My Account → Supporting documents, under CV or Academic documents. Members can view and download but not delete them; their own uploads stay deletable. Admins see the same files on the member's Documents card. Requires the storage policy below (migration `member_read_own_supporting_documents`):

```sql
create policy ppps_member_supporting_read on storage.objects for select to authenticated using (
  bucket_id = 'ppps-private-documents'
  and name ~ '^supporting/[0-9a-f-]{36}/(cv|academic-[1-9][0-9]?)/[0-9a-f-]{36}[.]pdf$'
  and exists (select 1 from public.ppps_members m where m.source_record_id::text = (storage.foldername(name))[2] and m.owner_user_id = (select auth.uid()) and m.archived_at is null)
);
```
