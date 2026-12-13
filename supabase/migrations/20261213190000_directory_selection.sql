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
      and (mp.active_from is null or mp.active_from <= (now() at time zone 'Africa/Nairobi')::date) and (mp.expires_on is null or mp.expires_on >= (now() at time zone 'Africa/Nairobi')::date)
  )
$function$;
revoke all on function ppps_internal.policy_expert_is_eligible(uuid) from public,anon,authenticated;

create or replace function public.ppps_policy_expert_upsert(p_profile jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare uid uuid:=auth.uid(); v_member uuid; v_id uuid; v_slug text; v_consent boolean; v_bio text; v_exp text[]; v_email text; v_phone text; v_link text; v_photo text;
begin
 if uid is null or jsonb_typeof(p_profile)<>'object' then return jsonb_build_object('ok',false,'error','invalid'); end if;
 select source_record_id into v_member from public.ppps_members where owner_user_id=uid and archived_at is null limit 2;
 if v_member is null or (select count(*) from public.ppps_members where owner_user_id=uid and archived_at is null)<>1
    or not ppps_internal.policy_expert_is_eligible(v_member) then return jsonb_build_object('ok',false,'error','ineligible'); end if;
 v_bio:=btrim(coalesce(p_profile->>'biography','')); v_consent:=coalesce((p_profile->>'consent')::boolean,false);
 if char_length(v_bio)>4000
    or (cardinality(regexp_split_to_array(v_bio,'[[:space:]]+')) not between 80 and 240)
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
 v_slug:=trim(both '-' from left(regexp_replace(lower((select full_name from public.ppps_members where source_record_id=v_member)),'[^a-z0-9]+','-','g'),110))||'-'||substr(v_member::text,1,8);
 insert into public.ppps_policy_expert_profiles(member_id,slug,photo_url,organisation,sector,professional_designation,academic_qualifications,expertise,professional_experience,biography,country,professional_email,professional_contact,linkedin_url,show_email,show_contact,consent,consent_at,status,admin_note,updated_at)
 values(v_member,v_slug,v_photo,left(btrim(p_profile->>'organisation'),200),left(btrim(p_profile->>'sector'),160),left(btrim(p_profile->>'professional_designation'),200),left(btrim(p_profile->>'academic_qualifications'),3000),v_exp,nullif(p_profile->>'professional_experience','')::integer,v_bio,left(btrim(coalesce(p_profile->>'country','Kenya')),100),v_email,v_phone,v_link,coalesce((p_profile->>'show_email')::boolean,false),coalesce((p_profile->>'show_contact')::boolean,false),true,now(),'pending_review','',now())
 on conflict(member_id) do update set photo_url=excluded.photo_url,organisation=excluded.organisation,sector=excluded.sector,professional_designation=excluded.professional_designation,academic_qualifications=excluded.academic_qualifications,expertise=excluded.expertise,professional_experience=excluded.professional_experience,biography=excluded.biography,country=excluded.country,professional_email=excluded.professional_email,professional_contact=excluded.professional_contact,linkedin_url=excluded.linkedin_url,show_email=excluded.show_email,show_contact=excluded.show_contact,consent=true,consent_at=now(),status='pending_review',admin_note='',updated_at=now()
 returning id into v_id;
 return jsonb_build_object('ok',true,'id',v_id,'status','pending_review');
exception when others then return jsonb_build_object('ok',false,'error','unavailable');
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
  where e.status='approved' and e.consent and ppps_internal.policy_expert_is_eligible(e.member_id) and m.archived_at is null and m.legacy_status='active'
    and lower(trim(coalesce(m.membership_tier,''))) in ('professional member','senior professional','senior professional member','fellow','fellow member','honorary member')
    and (mp.expires_on is null or mp.expires_on >= (now() at time zone 'Africa/Nairobi')::date)
 )
 select e.*,count(*) over() from eligible e
 where (coalesce(p_search,'')='' or concat_ws(' ',e.full_name,e.professional_designation,e.organisation,e.country,e.membership_category,e.sector,array_to_string(e.expertise,' ')) ilike '%'||p_search||'%')
   and (coalesce(p_expertise,'')='' or e.expertise @> array[p_expertise])
   and (coalesce(p_category,'')='' or e.membership_category=p_category)
   and (coalesce(p_sector,'')='' or e.sector ilike '%'||p_sector||'%')
   and (coalesce(p_country,'')='' or lower(e.country)=lower(p_country))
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
 where e.slug=p_slug and e.status='approved' and e.consent and ppps_internal.policy_expert_is_eligible(e.member_id) and m.archived_at is null and m.legacy_status='active'
   and lower(trim(coalesce(m.membership_tier,''))) in ('professional member','senior professional','senior professional member','fellow','fellow member','honorary member')
   and (mp.expires_on is null or mp.expires_on >= (now() at time zone 'Africa/Nairobi')::date)
 limit 1
$function$;

create or replace function public.ppps_admin_review_policy_expert(p_profile uuid,p_status text,p_note text default '')
returns boolean language plpgsql security definer set search_path to '' as $function$
begin
 if not exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled)
   or p_status not in ('approved','rejected','changes_requested','suspended','removed') then return false; end if;
 update public.ppps_policy_expert_profiles set status=p_status,admin_note=left(coalesce(p_note,''),2000),reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now()
 where id=p_profile and (p_status<>'approved' or
 (status in ('pending_review','suspended') and consent and ppps_internal.policy_expert_is_eligible(member_id)));
 return found;
end $function$;

create or replace function public.ppps_directory_batch(p_action text,p_items jsonb)
returns integer language plpgsql security definer set search_path='' as $$
declare affected integer;
begin
 if not exists(select 1 from public.ppps_admin_access where user_id=auth.uid() and enabled)
 or jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 100 then
   raise exception 'Invalid directory selection';
 end if;
 if p_action='nominate' then
  insert into public.ppps_policy_expert_profiles(member_id,slug,reviewed_by)
  select m.source_record_id,'expert-'||m.source_record_id::text,auth.uid()
  from public.ppps_members m join jsonb_to_recordset(p_items) x(id uuid) on x.id=m.source_record_id
  where ppps_internal.policy_expert_is_eligible(m.source_record_id)
  on conflict(member_id) do nothing;
 elsif p_action in ('approve','suspend') then
  update public.ppps_policy_expert_profiles e set
    status=case when p_action='approve' then 'approved' else 'suspended' end,
    reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now(),admin_note=''
  from jsonb_to_recordset(p_items) x(id uuid,updated_at timestamptz)
  where x.id=e.member_id and x.updated_at=e.updated_at
   and ((p_action='suspend' and e.status='approved') or
        (p_action='approve' and e.status='pending_review' and e.consent
          and ppps_internal.policy_expert_is_eligible(e.member_id)));
 else raise exception 'Unknown directory action';
 end if;
 get diagnostics affected=row_count;
 return affected;
end $$;
revoke all on function public.ppps_directory_batch(text,jsonb) from public,anon;
grant execute on function public.ppps_directory_batch(text,jsonb) to authenticated;
