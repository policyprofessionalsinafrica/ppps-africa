-- Enforce the administrator-controlled ICPPI submission window at the database boundary.
create or replace function ppps_internal.conference_submission_window_open()
returns boolean
language plpgsql
stable
security definer
set search_path to ''
as $function$
declare
 cfg jsonb;
 opens_value text;
 deadline_value text;
 opens_at timestamptz;
 deadline_at timestamptz;
begin
 select data into cfg from public.ppps_conference_config where id=1;
 if not found or lower(coalesce(cfg->>'accept','false')) not in ('true','t','1','yes','on') then return false; end if;

 opens_value:=nullif(btrim(cfg->>'opens_at'),'');
 deadline_value:=nullif(btrim(cfg->>'deadline'),'');
 if opens_value is not null then
  if opens_value ~* '(z|[+-][0-9]{2}:?[0-9]{2})$' then opens_at:=opens_value::timestamptz;
  else opens_at:=opens_value::timestamp without time zone at time zone 'Africa/Nairobi'; end if;
 end if;
 if deadline_value is not null then
  if deadline_value ~* '(z|[+-][0-9]{2}:?[0-9]{2})$' then deadline_at:=deadline_value::timestamptz;
  else deadline_at:=deadline_value::timestamp without time zone at time zone 'Africa/Nairobi'; end if;
 end if;
 return (opens_at is null or now()>=opens_at) and (deadline_at is null or now()<=deadline_at);
exception when others then
 return false;
end $function$;
revoke all on function ppps_internal.conference_submission_window_open() from public;

create or replace function ppps_internal.enforce_conference_submission_window()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
 if new.kind not in ('paper','innovation') or not ppps_internal.conference_submission_window_open() then
  if new.kind not in ('paper','innovation') then return new; end if;
  if auth.uid() is not null and (
    exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled)
    or exists(select 1 from auth.users u where u.id=auth.uid() and u.raw_app_meta_data->>'ppps_role'='super_admin')
  ) then return new; end if;
  raise exception using errcode='P0001',message='CONFERENCE_SUBMISSIONS_CLOSED';
 end if;
 return new;
end $function$;
revoke all on function ppps_internal.enforce_conference_submission_window() from public;

drop trigger if exists ppps_enforce_conference_submission_window on public.ppps_conference_submissions;
create trigger ppps_enforce_conference_submission_window
before insert on public.ppps_conference_submissions
for each row execute function ppps_internal.enforce_conference_submission_window();
