-- Innovation Lab completion: private drafts, staff roles and award certificates.
create table if not exists public.ppps_innovation_staff_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  role text not null check (role in ('innovation_admin','challenge_coordinator')),
  cohort_id uuid references public.ppps_cohorts(id) on delete cascade,
  enabled boolean not null default true,
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check ((role='innovation_admin' and cohort_id is null) or role='challenge_coordinator'),
  unique(user_id,role,cohort_id)
);
alter table public.ppps_innovation_staff_roles enable row level security;
drop policy if exists ppps_innovation_staff_roles_self_read on public.ppps_innovation_staff_roles;
create policy ppps_innovation_staff_roles_self_read on public.ppps_innovation_staff_roles for select to authenticated using (user_id=auth.uid());
drop policy if exists ppps_innovation_staff_roles_super_read on public.ppps_innovation_staff_roles;
create policy ppps_innovation_staff_roles_super_read on public.ppps_innovation_staff_roles for select to authenticated using (exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled));

create or replace function ppps_internal.innovation_role_allowed(p_roles text[] default array['innovation_admin','challenge_coordinator'],p_cohort uuid default null)
returns boolean language sql stable security definer set search_path to '' as $function$
 select exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled)
 or exists(select 1 from public.ppps_innovation_staff_roles r where r.user_id=auth.uid() and r.enabled and r.role=any(p_roles)
   and (r.role='innovation_admin' or p_cohort is null or r.cohort_id=p_cohort));
$function$;
revoke all on function ppps_internal.innovation_role_allowed(text[],uuid) from public;
grant execute on function ppps_internal.innovation_role_allowed(text[],uuid) to authenticated;

create or replace function public.ppps_admin_set_innovation_role(p_email text,p_role text,p_cohort uuid default null,p_enabled boolean default true)
returns boolean language plpgsql security definer set search_path to '' as $function$
declare target uuid; clean_email text:=lower(btrim(coalesce(p_email,'')));
begin
 if not exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled) then return false; end if;
 if p_role not in ('innovation_admin','challenge_coordinator') or clean_email !~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
   or (p_role='innovation_admin' and p_cohort is not null) or (p_role='challenge_coordinator' and p_cohort is null) then return false; end if;
 select id into target from auth.users where lower(email)=clean_email and email_confirmed_at is not null and coalesce(is_anonymous,false)=false limit 1;
 if target is null then return false; end if;
 insert into public.ppps_innovation_staff_roles(user_id,email,role,cohort_id,enabled,granted_by)
 values(target,clean_email,p_role,p_cohort,p_enabled,auth.uid())
 on conflict(user_id,role,cohort_id) do update set email=excluded.email,enabled=excluded.enabled,granted_by=auth.uid();
 return true;
end $function$;
revoke all on function public.ppps_admin_set_innovation_role(text,text,uuid,boolean) from public;
grant execute on function public.ppps_admin_set_innovation_role(text,text,uuid,boolean) to authenticated;

create table if not exists public.ppps_innovation_certificates (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.ppps_conference_submissions(id) on delete cascade,
  certificate_number text not null unique,
  recipient_name text not null,
  innovation_title text not null,
  award_title text not null,
  issued_by uuid references auth.users(id) on delete set null,
  issued_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique(submission_id)
);
alter table public.ppps_innovation_certificates enable row level security;
drop policy if exists ppps_innovation_certificates_owner_read on public.ppps_innovation_certificates;
create policy ppps_innovation_certificates_owner_read on public.ppps_innovation_certificates for select to authenticated using (exists(select 1 from public.ppps_conference_submissions s where s.id=submission_id and s.owner_user_id=auth.uid()));
drop policy if exists ppps_innovation_certificates_admin_read on public.ppps_innovation_certificates;
create policy ppps_innovation_certificates_admin_read on public.ppps_innovation_certificates for select to authenticated using (exists(select 1 from public.ppps_conference_submissions s where s.id=submission_id and ppps_internal.innovation_role_allowed(array['innovation_admin','challenge_coordinator'],s.cohort_id)));

-- Save or update a draft; this never creates an invoice or screening history.
create or replace function public.ppps_save_innovation_draft(p_challenge uuid,p_application jsonb,p_draft uuid default null)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare uid uuid:=auth.uid(); u record; v_id uuid:=p_draft;
begin
 select * into u from auth.users where id=uid and email_confirmed_at is not null and coalesce(is_anonymous,false)=false;
 if not found then return jsonb_build_object('ok',false,'error','signin'); end if;
 if not exists(select 1 from public.ppps_cohorts c where c.id=p_challenge and c.status in ('active','closed') and c.archived_at is null) then return jsonb_build_object('ok',false,'error','challenge'); end if;
 if p_draft is not null and not exists(select 1 from public.ppps_conference_submissions s where s.id=p_draft and s.owner_user_id=uid and s.cohort_id=p_challenge and s.kind='innovation' and s.status='draft') then return jsonb_build_object('ok',false,'error','draft'); end if;
 if v_id is null then
  insert into public.ppps_conference_submissions(kind,category,title,summary,status,fee_status,author_name,author_email,author_phone,organisation,country,co_authors,owner_user_id,cohort_id,applicant_type,problem_statement,proposed_solution,uniqueness,expected_impact,beneficiaries,implementation_strategy,sustainability,supporting_documents,file_name,file_path)
  values('innovation',left(coalesce(p_application->>'category',''),200),left(coalesce(p_application->>'title','Untitled draft'),300),left(coalesce(p_application->>'description',''),6000),'draft','not_applicable',left(coalesce(p_application->>'name',''),200),lower(u.email),left(coalesce(p_application->>'phone',''),40),left(coalesce(p_application->>'organisation',''),200),left(coalesce(p_application->>'country','Kenya'),100),left(coalesce(p_application->>'team_members',''),1000),uid,p_challenge,coalesce(nullif(p_application->>'applicant_type',''),'individual'),left(coalesce(p_application->>'problem_statement',''),6000),left(coalesce(p_application->>'proposed_solution',''),6000),left(coalesce(p_application->>'uniqueness',''),6000),left(coalesce(p_application->>'expected_impact',''),6000),left(coalesce(p_application->>'beneficiaries',''),3000),left(coalesce(p_application->>'implementation_strategy',''),6000),left(coalesce(p_application->>'sustainability',''),6000),case when jsonb_typeof(p_application->'supporting_documents')='array' then p_application->'supporting_documents' else '[]'::jsonb end,nullif(p_application->>'file_name',''),nullif(p_application->>'file_path','')) returning id into v_id;
 else
  update public.ppps_conference_submissions set category=left(coalesce(p_application->>'category',''),200),title=left(coalesce(p_application->>'title','Untitled draft'),300),summary=left(coalesce(p_application->>'description',''),6000),author_name=left(coalesce(p_application->>'name',''),200),author_phone=left(coalesce(p_application->>'phone',''),40),organisation=left(coalesce(p_application->>'organisation',''),200),country=left(coalesce(p_application->>'country','Kenya'),100),co_authors=left(coalesce(p_application->>'team_members',''),1000),applicant_type=coalesce(nullif(p_application->>'applicant_type',''),'individual'),problem_statement=left(coalesce(p_application->>'problem_statement',''),6000),proposed_solution=left(coalesce(p_application->>'proposed_solution',''),6000),uniqueness=left(coalesce(p_application->>'uniqueness',''),6000),expected_impact=left(coalesce(p_application->>'expected_impact',''),6000),beneficiaries=left(coalesce(p_application->>'beneficiaries',''),3000),implementation_strategy=left(coalesce(p_application->>'implementation_strategy',''),6000),sustainability=left(coalesce(p_application->>'sustainability',''),6000),supporting_documents=case when jsonb_typeof(p_application->'supporting_documents')='array' then p_application->'supporting_documents' else supporting_documents end,file_name=coalesce(nullif(p_application->>'file_name',''),file_name),file_path=coalesce(nullif(p_application->>'file_path',''),file_path) where id=v_id and owner_user_id=uid and kind='innovation' and status='draft';
 end if;
 return jsonb_build_object('ok',true,'id',v_id);
end $function$;
revoke all on function public.ppps_save_innovation_draft(uuid,jsonb,uuid) from public;
grant execute on function public.ppps_save_innovation_draft(uuid,jsonb,uuid) to authenticated;

create or replace function public.ppps_get_innovation_draft(p_draft uuid)
returns jsonb language sql stable security definer set search_path to '' as $function$
 select jsonb_build_object('ok',true,'application',jsonb_build_object('name',s.author_name,'phone',s.author_phone,'organisation',s.organisation,'country',s.country,'applicant_type',s.applicant_type,'category',s.category,'title',s.title,'problem_statement',s.problem_statement,'proposed_solution',s.proposed_solution,'uniqueness',s.uniqueness,'expected_impact',s.expected_impact,'beneficiaries',s.beneficiaries,'implementation_strategy',s.implementation_strategy,'sustainability',s.sustainability,'team_members',s.co_authors,'file_name',s.file_name))
 from public.ppps_conference_submissions s where s.id=p_draft and s.kind='innovation' and s.status='draft' and s.owner_user_id=auth.uid()
$function$;
revoke all on function public.ppps_get_innovation_draft(uuid) from public;
grant execute on function public.ppps_get_innovation_draft(uuid) to authenticated;

-- Finalize an existing draft, assigning its reference and creating any required invoice.
create or replace function public.ppps_finalize_innovation_draft(p_challenge uuid,p_application jsonb,p_draft uuid)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare uid uuid:=auth.uid(); s public.ppps_conference_submissions%rowtype; c public.ppps_cohorts%rowtype; inv text; fee bigint:=0; v_payment_details jsonb; yr text:=to_char(now() at time zone 'Africa/Nairobi','YYYY'); serial bigint; st text; fs text;
begin
 select * into s from public.ppps_conference_submissions where id=p_draft and owner_user_id=uid and cohort_id=p_challenge and kind='innovation' and status='draft' for update;
 if not found then return jsonb_build_object('ok',false,'error','draft'); end if;
 select * into c from public.ppps_cohorts where id=p_challenge and status='active' and published_at is not null and archived_at is null and (opens_at is null or opens_at<=now()) and (closes_at is null or closes_at>=now());
 if not found then return jsonb_build_object('ok',false,'error','closed'); end if;
 if char_length(btrim(coalesce(p_application->>'name','')))<2 or char_length(btrim(coalesce(p_application->>'title','')))<3 or char_length(btrim(coalesce(p_application->>'problem_statement','')))<30 or char_length(btrim(coalesce(p_application->>'proposed_solution','')))<30 then return jsonb_build_object('ok',false,'error','invalid'); end if;
 if exists(select 1 from public.ppps_conference_submissions where owner_user_id=uid and cohort_id=p_challenge and kind='innovation' and id<>p_draft and status<>'draft' and created_at>now()-interval '1 day') then return jsonb_build_object('ok',false,'error','duplicate'); end if;
 if c.fee_timing='submission' and c.application_fee_minor>0 then fee:=c.application_fee_minor;st:='pending_payment';fs:='unpaid';else st:='eligibility_screening';fs:='not_applicable';end if;
 update public.ppps_conference_submissions set category=left(btrim(coalesce(p_application->>'category','')),200),title=left(btrim(p_application->>'title'),300),summary=left(btrim(coalesce(p_application->>'description','')),6000),status=st,fee_status=fs,reference='PPPSK-INNO-'||yr||'-'||lpad(nextval('public.ppps_conf_sub_seq')::text,5,'0'),author_name=left(btrim(p_application->>'name'),200),author_phone=left(btrim(coalesce(p_application->>'phone','')),40),organisation=left(btrim(coalesce(p_application->>'organisation','')),200),country=left(btrim(coalesce(p_application->>'country','Kenya')),100),co_authors=left(btrim(coalesce(p_application->>'team_members','')),1000),applicant_type=coalesce(nullif(p_application->>'applicant_type',''),'individual'),problem_statement=left(btrim(p_application->>'problem_statement'),6000),proposed_solution=left(btrim(p_application->>'proposed_solution'),6000),uniqueness=left(btrim(coalesce(p_application->>'uniqueness','')),6000),expected_impact=left(btrim(coalesce(p_application->>'expected_impact','')),6000),beneficiaries=left(btrim(coalesce(p_application->>'beneficiaries','')),3000),implementation_strategy=left(btrim(coalesce(p_application->>'implementation_strategy','')),6000),sustainability=left(btrim(coalesce(p_application->>'sustainability','')),6000),supporting_documents=case when jsonb_typeof(p_application->'supporting_documents')='array' then p_application->'supporting_documents' else s.supporting_documents end,file_name=coalesce(nullif(p_application->>'file_name',''),s.file_name),file_path=coalesce(nullif(p_application->>'file_path',''),s.file_path) where id=p_draft;
 if fee>0 then
  select details into v_payment_details from ppps_internal.invoice_payment_configuration where singleton;
  if v_payment_details is null or jsonb_typeof(v_payment_details)<>'object' or pg_column_size(v_payment_details)>=4096 then v_payment_details:='{}'::jsonb;end if;
  perform pg_advisory_xact_lock(hashtextextended('ppps-invoice-draft-'||yr,0));
  select greatest(899999,coalesce(max(split_part(invoice_number,'-',4)::bigint),0))+1 into serial from (select invoice_number from public.ppps_invoices union all select invoice_number from ppps_internal.deleted_billing_numbers) x where invoice_number like 'PPPSK-INV-'||yr||'-%';
  inv:='PPPSK-INV-'||yr||'-'||lpad(serial::text,greatest(6,length(serial::text)),'0');
  insert into public.ppps_invoices(invoice_number,subject,amount_minor,currency,status,billed_to_name,billed_to_email,owner_user_id,issued_at,description,due_on,source) values(inv,'innovation_submission',fee,'KES','issued',s.author_name,s.author_email,uid,now(),'Innovation challenge application fee · '||left(c.name,120),((now() at time zone 'Africa/Nairobi')::date+14),'new_platform_issued');
  insert into public.ppps_invoice_dispatch(invoice_number,payment_details) values(inv,v_payment_details);insert into public.ppps_innovation_billing(submission_id,invoice_number,fee_stage,amount_minor) values(p_draft,inv,'submission',fee);update public.ppps_conference_submissions set invoice_number=inv where id=p_draft;
 end if;
 insert into public.ppps_conference_submission_versions(submission_id,version_no,note) values(p_draft,1,'Innovation application submitted from saved draft');
 insert into public.ppps_innovation_status_history(submission_id,to_status,note,actor_user_id) values(p_draft,st,'Application submitted',uid);
 return jsonb_build_object('ok',true,'id',p_draft,'reference',(select reference from public.ppps_conference_submissions where id=p_draft),'invoice',inv,'status',st);
end $function$;
revoke all on function public.ppps_finalize_innovation_draft(uuid,jsonb,uuid) from public;
grant execute on function public.ppps_finalize_innovation_draft(uuid,jsonb,uuid) to authenticated;

-- Only authorized Innovation Lab staff can issue certificate records for winners and runners-up.
create or replace function public.ppps_admin_issue_innovation_certificate(p_submission uuid)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare s public.ppps_conference_submissions%rowtype; n text;
begin
 select * into s from public.ppps_conference_submissions where id=p_submission and kind='innovation' and status in ('winner','finalist') for update;
 if not found or not ppps_internal.innovation_role_allowed(array['innovation_admin','challenge_coordinator'],s.cohort_id) then return jsonb_build_object('ok',false); end if;
 if coalesce(s.award_details->>'decision','') not in ('winner','runner_up') then return jsonb_build_object('ok',false); end if;
 n:='PPPSK-IL-'||to_char(now() at time zone 'Africa/Nairobi','YYYY')||'-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));
 insert into public.ppps_innovation_certificates(submission_id,certificate_number,recipient_name,innovation_title,award_title,issued_by)
 values(s.id,n,coalesce(nullif(s.author_name,''),'Innovation Award Recipient'),s.title,coalesce(nullif(s.award_details->>'prize',''),case when s.award_details->>'decision'='runner_up' then 'Runner-up' else 'Innovation Challenge Winner' end),auth.uid())
 on conflict(submission_id) do update set recipient_name=excluded.recipient_name,innovation_title=excluded.innovation_title,award_title=excluded.award_title;
 update public.ppps_conference_submissions set award_details=award_details||jsonb_build_object('certificate_id',(select id from public.ppps_innovation_certificates where submission_id=s.id),'certificate_number',(select certificate_number from public.ppps_innovation_certificates where submission_id=s.id)) where id=s.id;
 return jsonb_build_object('ok',true,'certificate_id',(select id from public.ppps_innovation_certificates where submission_id=s.id),'certificate_number',(select certificate_number from public.ppps_innovation_certificates where submission_id=s.id));
end $function$;
revoke all on function public.ppps_admin_issue_innovation_certificate(uuid) from public;
grant execute on function public.ppps_admin_issue_innovation_certificate(uuid) to authenticated;

-- Scoped staff can read and operate only on challenges assigned to them.
drop policy if exists ppps_innovation_cohorts_staff on public.ppps_cohorts;
create policy ppps_innovation_cohorts_staff on public.ppps_cohorts for all to authenticated
 using (ppps_internal.innovation_role_allowed(array['innovation_admin'],null) or exists(select 1 from public.ppps_innovation_staff_roles r where r.user_id=auth.uid() and r.enabled and r.role='challenge_coordinator' and r.cohort_id=ppps_cohorts.id))
 with check (ppps_internal.innovation_role_allowed(array['innovation_admin'],null) or exists(select 1 from public.ppps_innovation_staff_roles r where r.user_id=auth.uid() and r.enabled and r.role='challenge_coordinator' and r.cohort_id=ppps_cohorts.id));
drop policy if exists ppps_innovation_submissions_staff on public.ppps_conference_submissions;
create policy ppps_innovation_submissions_staff on public.ppps_conference_submissions for all to authenticated
 using (kind='innovation' and (ppps_internal.innovation_role_allowed(array['innovation_admin'],ppps_conference_submissions.cohort_id) or exists(select 1 from public.ppps_innovation_staff_roles r where r.user_id=auth.uid() and r.enabled and r.role='challenge_coordinator' and r.cohort_id=ppps_conference_submissions.cohort_id)))
 with check (kind='innovation' and (ppps_internal.innovation_role_allowed(array['innovation_admin'],ppps_conference_submissions.cohort_id) or exists(select 1 from public.ppps_innovation_staff_roles r where r.user_id=auth.uid() and r.enabled and r.role='challenge_coordinator' and r.cohort_id=ppps_conference_submissions.cohort_id)));
drop policy if exists ppps_innovation_assignments_admin_all on public.ppps_innovation_assignments;
create policy ppps_innovation_assignments_admin_all on public.ppps_innovation_assignments for all to authenticated
 using (exists(select 1 from public.ppps_conference_submissions s where s.id=submission_id and ppps_internal.innovation_role_allowed(array['innovation_admin','challenge_coordinator'],s.cohort_id)))
 with check (exists(select 1 from public.ppps_conference_submissions s where s.id=submission_id and ppps_internal.innovation_role_allowed(array['innovation_admin','challenge_coordinator'],s.cohort_id)));
drop policy if exists ppps_innovation_evaluations_admin_all on public.ppps_innovation_evaluations;
create policy ppps_innovation_evaluations_admin_all on public.ppps_innovation_evaluations for all to authenticated
 using (exists(select 1 from public.ppps_innovation_assignments a join public.ppps_conference_submissions s on s.id=a.submission_id where a.id=assignment_id and ppps_internal.innovation_role_allowed(array['innovation_admin','challenge_coordinator'],s.cohort_id)))
 with check (exists(select 1 from public.ppps_innovation_assignments a join public.ppps_conference_submissions s on s.id=a.submission_id where a.id=assignment_id and ppps_internal.innovation_role_allowed(array['innovation_admin','challenge_coordinator'],s.cohort_id)));
drop policy if exists ppps_innovation_history_admin_all on public.ppps_innovation_status_history;
create policy ppps_innovation_history_admin_all on public.ppps_innovation_status_history for all to authenticated
 using (exists(select 1 from public.ppps_conference_submissions s where s.id=submission_id and ppps_internal.innovation_role_allowed(array['innovation_admin','challenge_coordinator'],s.cohort_id)))
 with check (exists(select 1 from public.ppps_conference_submissions s where s.id=submission_id and ppps_internal.innovation_role_allowed(array['innovation_admin','challenge_coordinator'],s.cohort_id)));
drop policy if exists ppps_innovation_billing_admin_all on public.ppps_innovation_billing;
create policy ppps_innovation_billing_admin_all on public.ppps_innovation_billing for all to authenticated
 using (exists(select 1 from public.ppps_conference_submissions s where s.id=submission_id and ppps_internal.innovation_role_allowed(array['innovation_admin','challenge_coordinator'],s.cohort_id)))
 with check (exists(select 1 from public.ppps_conference_submissions s where s.id=submission_id and ppps_internal.innovation_role_allowed(array['innovation_admin','challenge_coordinator'],s.cohort_id)));
drop policy if exists ppps_innovation_monitoring_admin_all on public.ppps_innovation_monitoring_updates;
create policy ppps_innovation_monitoring_admin_all on public.ppps_innovation_monitoring_updates for all to authenticated
 using (exists(select 1 from public.ppps_conference_submissions s where s.id=submission_id and ppps_internal.innovation_role_allowed(array['innovation_admin','challenge_coordinator'],s.cohort_id)))
 with check (exists(select 1 from public.ppps_conference_submissions s where s.id=submission_id and ppps_internal.innovation_role_allowed(array['innovation_admin','challenge_coordinator'],s.cohort_id)));

create or replace function ppps_internal.set_innovation_status(p_submission uuid,p_status text,p_reason text)
returns boolean language plpgsql security definer set search_path to '' as $function$
declare old text; actor uuid:=auth.uid(); cohort uuid;
begin
 if p_status not in ('draft','submitted','pending_payment','paid','eligibility_screening','in_review','revision','advanced','finalist','winner','rejected') then return false; end if;
 select status,cohort_id into old,cohort from public.ppps_conference_submissions where id=p_submission and kind='innovation' for update;
 if not found or not ppps_internal.innovation_role_allowed(array['innovation_admin','challenge_coordinator'],cohort) then return false; end if;
 update public.ppps_conference_submissions set status=p_status,screening_reason=case when p_status='rejected' then left(coalesce(p_reason,''),2000) else screening_reason end,action_required=case when p_status='revision' then left(coalesce(p_reason,''),2000) else action_required end where id=p_submission;
 insert into public.ppps_innovation_status_history(submission_id,from_status,to_status,note,actor_user_id) values(p_submission,old,p_status,left(coalesce(p_reason,''),2000),actor);
 return true;
end $function$;
create or replace function public.ppps_admin_innovation_rankings()
returns table(submission_id uuid,title text,reference text,status text,completed_judges bigint,mean_score numeric,rank bigint)
language sql stable security definer set search_path to '' as $function$
 with totals as (select s.id,s.title,s.reference,s.status,count(e.id) filter(where e.completed_at is not null and not e.conflict_declared) as completed_judges,round(avg(e.total_score) filter(where e.completed_at is not null and not e.conflict_declared),2) as mean_score from public.ppps_conference_submissions s left join public.ppps_innovation_assignments a on a.submission_id=s.id left join public.ppps_innovation_evaluations e on e.assignment_id=a.id where s.kind='innovation' and ppps_internal.innovation_role_allowed(array['innovation_admin','challenge_coordinator'],s.cohort_id) group by s.id,s.title,s.reference,s.status)
 select t.id,t.title,t.reference,t.status,t.completed_judges,t.mean_score,rank() over(order by t.mean_score desc nulls last,t.reference) from totals t order by t.mean_score desc nulls last,t.title
$function$;

drop policy if exists ppps_innovation_reviewers_staff_read on public.ppps_reviewers;
create policy ppps_innovation_reviewers_staff_read on public.ppps_reviewers for select to authenticated using (kind='judge' and status='approved' and ppps_internal.innovation_role_allowed(array['innovation_admin','challenge_coordinator'],null));
create or replace function public.ppps_admin_link_innovation_judge(p_judge uuid,p_email text)
returns boolean language plpgsql security definer set search_path to '' as $function$
declare target uuid;
begin
 if not ppps_internal.innovation_role_allowed(array['innovation_admin','challenge_coordinator'],null) or p_email !~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then return false; end if;
 select id into target from auth.users where lower(email)=lower(btrim(p_email)) and email_confirmed_at is not null and coalesce(is_anonymous,false)=false limit 1;
 if target is null then return false; end if;
 update public.ppps_reviewers set auth_user_id=target where id=p_judge and kind='judge' and status='approved';
 return found;
end $function$;
revoke all on function public.ppps_admin_link_innovation_judge(uuid,text) from public;
grant execute on function public.ppps_admin_link_innovation_judge(uuid,text) to authenticated;
