create table if not exists public.ppps_expertise_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 3 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  position integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.ppps_expertise_categories(name,slug,position) values
 ('Public Policy Development and Analysis','public-policy-development-and-analysis',1),
 ('Public Administration and Governance','public-administration-and-governance',2),
 ('Public Finance and Economics','public-finance-and-economics',3),
 ('Monitoring, Evaluation and Learning','monitoring-evaluation-and-learning',4),
 ('Legislative Affairs and Policy Research','legislative-affairs-and-policy-research',5),
 ('Digital Governance and Public Sector Innovation','digital-governance-and-public-sector-innovation',6),
 ('Devolution and County Governance','devolution-and-county-governance',7),
 ('International Relations and Diplomacy','international-relations-and-diplomacy',8),
 ('Social Policy and Human Development','social-policy-and-human-development',9),
 ('Climate Change and Environmental Policy','climate-change-and-environmental-policy',10),
 ('Health Policy and Education Policy','health-policy-and-education-policy',11),
 ('Security and Strategic Policy','security-and-strategic-policy',12),
 ('Public Sector Leadership and Institutional Development','public-sector-leadership-and-institutional-development',13),
 ('Research, Data and Evidence-Informed Policymaking','research-data-and-evidence-informed-policymaking',14)
on conflict(slug) do nothing;

create table if not exists public.ppps_policy_expert_profiles (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null unique references public.ppps_members(source_record_id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  photo_url text,
  organisation text not null default '' check (char_length(organisation) <= 200),
  sector text not null default '' check (char_length(sector) <= 160),
  professional_designation text not null default '' check (char_length(professional_designation) <= 200),
  academic_qualifications text not null default '' check (char_length(academic_qualifications) <= 3000),
  expertise text[] not null default '{}',
  professional_experience integer check (professional_experience between 0 and 70),
  biography text not null default '' check (char_length(biography) <= 4000),
  country text not null default 'Kenya' check (char_length(country) <= 100),
  professional_email text check (professional_email is null or char_length(professional_email) <= 254),
  professional_contact text check (professional_contact is null or char_length(professional_contact) <= 80),
  linkedin_url text check (linkedin_url is null or char_length(linkedin_url) <= 500),
  show_email boolean not null default false,
  show_contact boolean not null default false,
  consent boolean not null default false,
  consent_at timestamptz,
  status text not null default 'draft' check (status in ('draft','pending_review','changes_requested','approved','rejected','suspended','removed')),
  admin_note text not null default '' check (char_length(admin_note) <= 2000),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists ppps_policy_expert_status_idx on public.ppps_policy_expert_profiles(status,updated_at desc);
create index if not exists ppps_policy_expert_expertise_gin on public.ppps_policy_expert_profiles using gin(expertise);
create index if not exists ppps_policy_expert_country_idx on public.ppps_policy_expert_profiles(country);

alter table public.ppps_expertise_categories enable row level security;
alter table public.ppps_policy_expert_profiles enable row level security;

drop policy if exists ppps_expertise_categories_public_read on public.ppps_expertise_categories;
create policy ppps_expertise_categories_public_read on public.ppps_expertise_categories
  for select to anon, authenticated using (active);
drop policy if exists ppps_expertise_categories_admin_all on public.ppps_expertise_categories;
create policy ppps_expertise_categories_admin_all on public.ppps_expertise_categories
  for all to authenticated
  using (exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled))
  with check (exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled));
drop policy if exists ppps_policy_expert_admin_all on public.ppps_policy_expert_profiles;
create policy ppps_policy_expert_admin_all on public.ppps_policy_expert_profiles
  for all to authenticated
  using (exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled))
  with check (exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled));
drop policy if exists ppps_policy_expert_owner_read on public.ppps_policy_expert_profiles;
create policy ppps_policy_expert_owner_read on public.ppps_policy_expert_profiles
  for select to authenticated using (exists(
    select 1 from public.ppps_members m where m.source_record_id=member_id and m.owner_user_id=auth.uid()
  ));

create or replace function ppps_internal.policy_expert_is_eligible(p_member uuid)
returns boolean language sql stable security definer set search_path to '' as $function$
  select exists(
    select 1 from public.ppps_members m
    left join public.ppps_member_profiles mp on mp.member_id=m.source_record_id
    where m.source_record_id=p_member and m.archived_at is null and m.legacy_status='active'
      and lower(trim(coalesce(m.membership_tier,''))) in (
        'professional member','senior professional','senior professional member',
        'fellow','fellow member','honorary member'
      )
      and (mp.expires_on is null or mp.expires_on >= (now() at time zone 'Africa/Nairobi')::date)
  )
$function$;
revoke all on function ppps_internal.policy_expert_is_eligible(uuid) from public,anon,authenticated;

create or replace function public.ppps_policy_expert_upsert(p_profile jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare uid uuid:=auth.uid(); member_id uuid; v_id uuid; v_slug text; v_consent boolean; v_bio text; v_exp text[]; v_email text; v_phone text; v_link text; v_photo text;
begin
 if uid is null or jsonb_typeof(p_profile)<>'object' then return jsonb_build_object('ok',false,'error','invalid'); end if;
 select source_record_id into member_id from public.ppps_members where owner_user_id=uid and archived_at is null limit 2;
 if member_id is null or (select count(*) from public.ppps_members where owner_user_id=uid and archived_at is null)<>1
    or not ppps_internal.policy_expert_is_eligible(member_id) then return jsonb_build_object('ok',false,'error','ineligible'); end if;
 v_bio:=btrim(coalesce(p_profile->>'biography','')); v_consent:=coalesce((p_profile->>'consent')::boolean,false);
 if char_length(v_bio)<300 or char_length(v_bio)>4000
    or (length(regexp_replace(v_bio,'[^[:space:]]+','x','g')) not between 80 and 240)
    or char_length(btrim(coalesce(p_profile->>'professional_designation','')))<2
    or char_length(btrim(coalesce(p_profile->>'organisation','')))<2
    or char_length(btrim(coalesce(p_profile->>'sector','')))<2
    or char_length(btrim(coalesce(p_profile->>'academic_qualifications','')))<2
    or not v_consent then return jsonb_build_object('ok',false,'error','incomplete'); end if;
 if jsonb_typeof(p_profile->'expertise')<>'array' or jsonb_array_length(p_profile->'expertise')<1 or jsonb_array_length(p_profile->'expertise')>10 then return jsonb_build_object('ok',false,'error','expertise'); end if;
 select array_agg(distinct c.name) into v_exp from jsonb_array_elements_text(p_profile->'expertise') picked(name)
  join public.ppps_expertise_categories c on c.name=picked.name and c.active;
 if coalesce(cardinality(v_exp),0)<>jsonb_array_length(p_profile->'expertise') then return jsonb_build_object('ok',false,'error','expertise'); end if;
 v_email:=nullif(btrim(p_profile->>'professional_email'),''); v_phone:=nullif(btrim(p_profile->>'professional_contact'),''); v_link:=nullif(btrim(p_profile->>'linkedin_url'),''); v_photo:=nullif(btrim(p_profile->>'photo_url'),'');
 if v_email is not null and v_email !~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then return jsonb_build_object('ok',false,'error','email'); end if;
 if v_link is not null and v_link !~ '^https://(www[.])?linkedin[.]com/' then return jsonb_build_object('ok',false,'error','linkedin'); end if;
 if v_photo is not null and v_photo !~ '^https://' then return jsonb_build_object('ok',false,'error','photo'); end if;
 v_slug:=trim(both '-' from regexp_replace(lower((select full_name from public.ppps_members where source_record_id=member_id)),'[^a-z0-9]+','-','g'))||'-'||substr(member_id::text,1,8);
 insert into public.ppps_policy_expert_profiles(member_id,slug,photo_url,organisation,sector,professional_designation,academic_qualifications,expertise,professional_experience,biography,country,professional_email,professional_contact,linkedin_url,show_email,show_contact,consent,consent_at,status,admin_note,updated_at)
 values(member_id,v_slug,v_photo,left(btrim(p_profile->>'organisation'),200),left(btrim(p_profile->>'sector'),160),left(btrim(p_profile->>'professional_designation'),200),left(btrim(p_profile->>'academic_qualifications'),3000),v_exp,nullif(p_profile->>'professional_experience','')::integer,v_bio,left(btrim(coalesce(p_profile->>'country','Kenya')),100),v_email,v_phone,v_link,coalesce((p_profile->>'show_email')::boolean,false),coalesce((p_profile->>'show_contact')::boolean,false),true,now(),'pending_review','',now())
 on conflict(member_id) do update set photo_url=excluded.photo_url,organisation=excluded.organisation,sector=excluded.sector,professional_designation=excluded.professional_designation,academic_qualifications=excluded.academic_qualifications,expertise=excluded.expertise,professional_experience=excluded.professional_experience,biography=excluded.biography,country=excluded.country,professional_email=excluded.professional_email,professional_contact=excluded.professional_contact,linkedin_url=excluded.linkedin_url,show_email=excluded.show_email,show_contact=excluded.show_contact,consent=true,consent_at=now(),status='pending_review',admin_note='',updated_at=now()
 returning id into v_id;
 return jsonb_build_object('ok',true,'id',v_id,'status','pending_review');
exception when others then return jsonb_build_object('ok',false,'error','unavailable');
end $function$;

create or replace function public.ppps_policy_expert_withdraw()
returns boolean language plpgsql security definer set search_path to '' as $function$
declare uid uuid:=auth.uid();
begin
 update public.ppps_policy_expert_profiles e set consent=false,status='removed',updated_at=now()
  from public.ppps_members m where e.member_id=m.source_record_id and m.owner_user_id=uid;
 return found;
end $function$;

create or replace function public.ppps_admin_review_policy_expert(p_profile uuid,p_status text,p_note text default '')
returns boolean language plpgsql security definer set search_path to '' as $function$
begin
 if not exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled)
   or p_status not in ('approved','rejected','changes_requested','suspended','removed') then return false; end if;
 update public.ppps_policy_expert_profiles set status=p_status,admin_note=left(coalesce(p_note,''),2000),reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now()
 where id=p_profile;
 return found;
end $function$;

create or replace function public.ppps_admin_rename_expertise_category(p_id uuid,p_name text,p_slug text)
returns boolean language plpgsql security definer set search_path to '' as $function$
declare old_name text;
begin
 if not exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled)
   or char_length(btrim(coalesce(p_name,''))) not between 3 and 160 or p_slug !~ '^[a-z0-9-]+$' then return false; end if;
 select name into old_name from public.ppps_expertise_categories where id=p_id for update;
 if not found then return false; end if;
 update public.ppps_expertise_categories set name=btrim(p_name),slug=p_slug where id=p_id;
 update public.ppps_policy_expert_profiles e set expertise=array(select case when item=old_name then btrim(p_name) else item end from unnest(e.expertise) as items(item)),updated_at=now() where old_name=any(e.expertise);
 return true;
exception when unique_violation then return false;
end $function$;

create or replace function public.ppps_policy_expert_public_list(
 p_search text default '',p_expertise text default '',p_category text default '',p_sector text default '',p_country text default '',p_institution text default '',p_limit integer default 24,p_offset integer default 0
) returns table(id uuid,slug text,full_name text,professional_designation text,organisation text,membership_category text,expertise text[],professional_experience integer,biography text,country text,sector text,photo_url text,professional_email text,professional_contact text,linkedin_url text,total_count bigint)
language sql stable security definer set search_path to '' as $function$
 with eligible as (
  select e.id,e.slug,m.full_name,e.professional_designation,e.organisation,m.membership_tier as membership_category,e.expertise,e.professional_experience,e.biography,e.country,e.sector,e.photo_url,
    case when e.show_email then e.professional_email end as professional_email,
    case when e.show_contact then e.professional_contact end as professional_contact,e.linkedin_url
  from public.ppps_policy_expert_profiles e join public.ppps_members m on m.source_record_id=e.member_id
  left join public.ppps_member_profiles mp on mp.member_id=m.source_record_id
  where e.status='approved' and e.consent and m.archived_at is null and m.legacy_status='active'
    and lower(trim(coalesce(m.membership_tier,''))) in ('professional member','senior professional','senior professional member','fellow','fellow member','honorary member')
    and (mp.expires_on is null or mp.expires_on >= (now() at time zone 'Africa/Nairobi')::date)
 )
 select e.*,count(*) over() from eligible e
 where (coalesce(p_search,'')='' or concat_ws(' ',e.full_name,e.professional_designation,e.organisation,e.country,e.membership_category,e.sector,array_to_string(e.expertise,' ')) ilike '%'||p_search||'%')
   and (coalesce(p_expertise,'')='' or e.expertise @> array[p_expertise])
   and (coalesce(p_category,'')='' or e.membership_category=p_category)
   and (coalesce(p_sector,'')='' or e.sector=p_sector)
   and (coalesce(p_country,'')='' or e.country=p_country)
   and (coalesce(p_institution,'')='' or e.organisation ilike '%'||p_institution||'%')
 order by e.full_name offset greatest(p_offset,0) limit least(greatest(p_limit,1),48)
$function$;

create or replace function public.ppps_policy_expert_public_detail(p_slug text)
returns table(id uuid,slug text,full_name text,professional_designation text,organisation text,membership_category text,expertise text[],professional_experience integer,academic_qualifications text,biography text,country text,sector text,photo_url text,professional_email text,professional_contact text,linkedin_url text)
language sql stable security definer set search_path to '' as $function$
 select e.id,e.slug,m.full_name,e.professional_designation,e.organisation,m.membership_tier,e.expertise,e.professional_experience,e.academic_qualifications,e.biography,e.country,e.sector,e.photo_url,
   case when e.show_email then e.professional_email end,case when e.show_contact then e.professional_contact end,e.linkedin_url
 from public.ppps_policy_expert_profiles e join public.ppps_members m on m.source_record_id=e.member_id
 left join public.ppps_member_profiles mp on mp.member_id=m.source_record_id
 where e.slug=p_slug and e.status='approved' and e.consent and m.archived_at is null and m.legacy_status='active'
   and lower(trim(coalesce(m.membership_tier,''))) in ('professional member','senior professional','senior professional member','fellow','fellow member','honorary member')
   and (mp.expires_on is null or mp.expires_on >= (now() at time zone 'Africa/Nairobi')::date)
 limit 1
$function$;

create or replace function public.ppps_admin_policy_expert_profiles()
returns table(id uuid,member_id uuid,slug text,professional_designation text,academic_qualifications text,expertise text[],professional_experience integer,biography text,country text,professional_email text,professional_contact text,linkedin_url text,show_email boolean,show_contact boolean,consent boolean,status text,admin_note text,reviewed_at timestamptz,updated_at timestamptz,full_name text,email text,membership_tier text,legacy_status text,expires_on date,organisation text,sector text,photo_url text)
language sql stable security definer set search_path to '' as $function$
 select e.id,e.member_id,e.slug,e.professional_designation,e.academic_qualifications,e.expertise,e.professional_experience,e.biography,e.country,e.professional_email,e.professional_contact,e.linkedin_url,e.show_email,e.show_contact,e.consent,e.status,e.admin_note,e.reviewed_at,e.updated_at,m.full_name,m.email,m.membership_tier,m.legacy_status,mp.expires_on,e.organisation,e.sector,e.photo_url
 from public.ppps_policy_expert_profiles e join public.ppps_members m on m.source_record_id=e.member_id left join public.ppps_member_profiles mp on mp.member_id=m.source_record_id
 where exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled)
 order by e.updated_at desc
$function$;

revoke all on function public.ppps_policy_expert_upsert(jsonb) from public;
grant execute on function public.ppps_policy_expert_upsert(jsonb) to authenticated;
revoke all on function public.ppps_policy_expert_withdraw() from public;
grant execute on function public.ppps_policy_expert_withdraw() to authenticated;
revoke all on function public.ppps_admin_review_policy_expert(uuid,text,text) from public;
grant execute on function public.ppps_admin_review_policy_expert(uuid,text,text) to authenticated;
revoke all on function public.ppps_admin_rename_expertise_category(uuid,text,text) from public;
grant execute on function public.ppps_admin_rename_expertise_category(uuid,text,text) to authenticated;
revoke all on function public.ppps_policy_expert_public_list(text,text,text,text,text,text,integer,integer) from public;
grant execute on function public.ppps_policy_expert_public_list(text,text,text,text,text,text,integer,integer) to anon,authenticated;
revoke all on function public.ppps_policy_expert_public_detail(text) from public;
grant execute on function public.ppps_policy_expert_public_detail(text) to anon,authenticated;
revoke all on function public.ppps_admin_policy_expert_profiles() from public;
grant execute on function public.ppps_admin_policy_expert_profiles() to authenticated;

grant select on public.ppps_expertise_categories to anon,authenticated;
grant select on public.ppps_policy_expert_profiles to authenticated;
