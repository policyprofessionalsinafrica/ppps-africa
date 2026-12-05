# Hashed identity numbers

The registration form asks for a National ID / passport number (as on the original PPPSK form), but the raw number is never stored.

- The Next.js server action normalises the number (uppercase, no spaces/dashes) and computes `HMAC-SHA256(PPPS_ID_HASH_KEY, "ppps-id-v1|<type>|<number>")`.
- Only `id_number_hmac` (64 hex chars) and `id_number_hint` (last 3 characters) are saved in `ppps_member_profiles`.
- A keyed HMAC is used instead of a plain hash because Kenyan ID numbers are short enough to brute-force from a plain SHA-256.
- Members and admins see only `•••123`. Nobody, including admins, can read the full number back. To check a member's ID, recompute the HMAC on the server with the same key.

## Deployment secret

Set `PPPS_ID_HASH_KEY` in the hosting environment (never in Git, never in Supabase). Use 32+ random characters, e.g. `openssl rand -hex 32`.
If the key is missing, new applications are refused with "Identity verification is temporarily unavailable".
**Do not rotate or lose this key**: existing hashes can't be re-matched without it.

New applications require ID type and number. Profile edits may leave the number blank to keep the saved one.

## Migration `member_hashed_identity_number`

```sql
alter table public.ppps_member_profiles
  add column if not exists id_number_hmac text check (id_number_hmac is null or id_number_hmac ~ '^[0-9a-f]{64}$'),
  add column if not exists id_number_hint text check (id_number_hint is null or id_number_hint ~ '^[A-Z0-9]{1,3}$');
create index if not exists ppps_member_profiles_id_number_hmac_idx on public.ppps_member_profiles(id_number_hmac) where id_number_hmac is not null;
comment on column public.ppps_member_profiles.id_number_hmac is 'HMAC-SHA256 of normalised identity number keyed by server secret PPPS_ID_HASH_KEY. Raw numbers are never stored.';
comment on column public.ppps_member_profiles.id_number_hint is 'Last 3 characters of the identity number, for display only.';
```

`ppps_internal.submit_member_registration` inserts both columns from `p_profile`, and `ppps_internal.member_self_edit` updates them only when a new number is supplied (`coalesce` keeps the saved values otherwise). The full function bodies are in the Supabase migration history.
