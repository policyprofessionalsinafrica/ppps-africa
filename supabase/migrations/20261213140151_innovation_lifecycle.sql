alter table public.ppps_cohorts
  add column if not exists theme text not null default '',
  add column if not exists objectives text not null default '',
  add column if not exists eligibility_criteria text not null default '',
  add column if not exists application_guidelines text not null default '',
  add column if not exists opens_at timestamptz,
  add column if not exists closes_at timestamptz,
  add column if not exists application_fee_minor bigint not null default 0 check (application_fee_minor >= 0),
  add column if not exists fee_timing text not null default 'none' check (fee_timing in ('none','submission','finalist')),
  add column if not exists awards jsonb not null default '[]'::jsonb check (jsonb_typeof(awards) = 'array'),
  add column if not exists supporting_requirements jsonb not null default '[]'::jsonb check (jsonb_typeof(supporting_requirements) = 'array'),
  add column if not exists evaluation_criteria jsonb not null default '[]'::jsonb check (jsonb_typeof(evaluation_criteria) = 'array'),
  add column if not exists published_at timestamptz,
  add column if not exists archived_at timestamptz;

alter table public.ppps_cohorts drop constraint if exists ppps_cohorts_status_check;
alter table public.ppps_cohorts add constraint ppps_cohorts_status_check
  check (status in ('draft','active','closed','archived'));

alter table public.ppps_reviewers
  add column if not exists auth_user_id uuid references auth.users(id) on delete set null;
create unique index if not exists ppps_reviewers_auth_user_id_unique
  on public.ppps_reviewers(auth_user_id) where auth_user_id is not null;

alter table public.ppps_conference_submissions
  add column if not exists cohort_id uuid references public.ppps_cohorts(id) on delete set null,
  add column if not exists applicant_type text not null default 'individual' check (applicant_type in ('individual','team','institution')),
  add column if not exists problem_statement text not null default '',
  add column if not exists proposed_solution text not null default '',
  add column if not exists uniqueness text not null default '',
  add column if not exists expected_impact text not null default '',
  add column if not exists beneficiaries text not null default '',
  add column if not exists implementation_strategy text not null default '',
  add column if not exists sustainability text not null default '',
  add column if not exists supporting_documents jsonb not null default '[]'::jsonb check (jsonb_typeof(supporting_documents) = 'array'),
  add column if not exists screening_reason text,
  add column if not exists action_required text,
  add column if not exists award_details jsonb not null default '{}'::jsonb check (jsonb_typeof(award_details) = 'object'),
  add column if not exists monitoring jsonb not null default '{}'::jsonb check (jsonb_typeof(monitoring) = 'object');

alter table public.ppps_conference_submissions drop constraint if exists ppps_conference_submissions_status_check;
alter table public.ppps_conference_submissions add constraint ppps_conference_submissions_status_check
  check (status in ('draft','submitted','pending_payment','paid','eligibility_screening','in_review','revision','advanced','finalist','winner','rejected'));
alter table public.ppps_conference_submissions drop constraint if exists ppps_conference_submissions_fee_status_check;
alter table public.ppps_conference_submissions add constraint ppps_conference_submissions_fee_status_check
  check (fee_status in ('unpaid','paid','waived','refunded','not_applicable'));
create index if not exists ppps_innovation_submissions_cohort_created_idx
  on public.ppps_conference_submissions(cohort_id, created_at desc) where kind = 'innovation';
create unique index if not exists ppps_innovation_reference_unique
  on public.ppps_conference_submissions(reference) where kind = 'innovation' and reference is not null;

create table if not exists public.ppps_innovation_assignments (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.ppps_conference_submissions(id) on delete cascade,
  reviewer_id uuid not null references public.ppps_reviewers(id) on delete restrict,
  stage_name text not null default 'Evaluation' check (char_length(stage_name) between 1 and 120),
  assigned_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (submission_id, reviewer_id, stage_name)
);

create table if not exists public.ppps_innovation_evaluations (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null unique references public.ppps_innovation_assignments(id) on delete cascade,
  conflict_declared boolean,
  conflict_note text not null default '',
  scores jsonb not null default '{}'::jsonb check (jsonb_typeof(scores) = 'object'),
  total_score numeric(8,2),
  comments text not null default '',
  recommendation text check (recommendation is null or recommendation in ('advance','revise','reject','finalist')),
  completed_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.ppps_innovation_status_history (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.ppps_conference_submissions(id) on delete cascade,
  from_status text,
  to_status text not null,
  note text not null default '',
  actor_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists ppps_innovation_status_history_submission_idx
  on public.ppps_innovation_status_history(submission_id, created_at desc);

create table if not exists public.ppps_innovation_billing (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.ppps_conference_submissions(id) on delete cascade,
  invoice_number text not null unique references public.ppps_invoices(invoice_number) on delete restrict,
  fee_stage text not null check (fee_stage in ('submission','finalist')),
  amount_minor bigint not null check (amount_minor > 0),
  status text not null default 'pending' check (status in ('pending','paid','waived','refunded','void')),
  waiver_reason text,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (submission_id, fee_stage)
);

create table if not exists public.ppps_innovation_monitoring_updates (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.ppps_conference_submissions(id) on delete cascade,
  update_type text not null check (update_type in ('mentorship','implementation','partnership','funding','commercialisation','policy_adoption','impact')),
  title text not null check (char_length(title) between 1 and 200),
  details text not null default '',
  progress_percent smallint check (progress_percent between 0 and 100),
  recorded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.ppps_innovation_assignments enable row level security;
alter table public.ppps_innovation_evaluations enable row level security;
alter table public.ppps_innovation_status_history enable row level security;
alter table public.ppps_innovation_billing enable row level security;
alter table public.ppps_innovation_monitoring_updates enable row level security;

drop policy if exists ppps_innovation_challenges_public_read on public.ppps_cohorts;
create policy ppps_innovation_challenges_public_read on public.ppps_cohorts
 for select to anon,authenticated using (status='active' and published_at is not null and archived_at is null);
drop policy if exists ppps_innovation_categories_public_read on public.ppps_cohort_categories;
create policy ppps_innovation_categories_public_read on public.ppps_cohort_categories
 for select to anon,authenticated using (exists(select 1 from public.ppps_cohorts c where c.id=ppps_cohort_categories.cohort_id and c.status='active' and c.published_at is not null and c.archived_at is null));
drop policy if exists ppps_innovation_challenges_assigned_judge_read on public.ppps_cohorts;
create policy ppps_innovation_challenges_assigned_judge_read on public.ppps_cohorts
 for select to authenticated using (exists(
  select 1 from public.ppps_conference_submissions s join public.ppps_innovation_assignments a on a.submission_id=s.id join public.ppps_reviewers r on r.id=a.reviewer_id
  where s.cohort_id=ppps_cohorts.id and r.auth_user_id=auth.uid() and r.kind='judge' and r.status='approved'
  and not exists(select 1 from public.ppps_innovation_evaluations e where e.assignment_id=a.id and e.conflict_declared=true)
 ));

create policy ppps_innovation_assignments_admin_all on public.ppps_innovation_assignments
  for all to authenticated using (exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled))
  with check (exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled));
create policy ppps_innovation_assignments_judge_read on public.ppps_innovation_assignments
  for select to authenticated using (exists(select 1 from public.ppps_reviewers r where r.id=reviewer_id and r.auth_user_id=auth.uid() and r.kind='judge' and r.status='approved'));
create policy ppps_innovation_evaluations_admin_all on public.ppps_innovation_evaluations
  for all to authenticated using (exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled))
  with check (exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled));
create policy ppps_innovation_evaluations_judge_read on public.ppps_innovation_evaluations
  for select to authenticated using (exists(select 1 from public.ppps_innovation_assignments x join public.ppps_reviewers r on r.id=x.reviewer_id where x.id=assignment_id and r.auth_user_id=auth.uid() and r.kind='judge' and r.status='approved'));
create policy ppps_innovation_history_admin_all on public.ppps_innovation_status_history
  for all to authenticated using (exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled))
  with check (exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled));
create policy ppps_innovation_history_owner_read on public.ppps_innovation_status_history
  for select to authenticated using (exists(select 1 from public.ppps_conference_submissions s where s.id=submission_id and s.owner_user_id=auth.uid()));
create policy ppps_innovation_billing_admin_all on public.ppps_innovation_billing
  for all to authenticated using (exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled))
  with check (exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled));
create policy ppps_innovation_billing_owner_read on public.ppps_innovation_billing
  for select to authenticated using (exists(select 1 from public.ppps_conference_submissions s where s.id=submission_id and s.owner_user_id=auth.uid()));
create policy ppps_innovation_monitoring_admin_all on public.ppps_innovation_monitoring_updates
  for all to authenticated using (exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled))
  with check (exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled));
create policy ppps_innovation_monitoring_owner_read on public.ppps_innovation_monitoring_updates
  for select to authenticated using (exists(select 1 from public.ppps_conference_submissions s where s.id=submission_id and s.owner_user_id=auth.uid()));

create or replace function ppps_internal.submit_innovation_owned(p_challenge uuid, p_application jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare uid uuid:=auth.uid(); u record; c public.ppps_cohorts%rowtype; v_id uuid; v_ref text; v_invoice text; v_fee bigint:=0; v_details jsonb; v_year text:=to_char(now() at time zone 'Africa/Nairobi','YYYY'); v_serial bigint; v_status text; v_fee_status text;
begin
 if uid is null then return jsonb_build_object('ok',false,'error','signin'); end if;
 select * into u from auth.users where id=uid and email_confirmed_at is not null and coalesce(is_anonymous,false)=false and coalesce(raw_app_meta_data->>'ppps_role','')<>'super_admin';
 if not found then return jsonb_build_object('ok',false,'error','signin'); end if;
 select * into c from public.ppps_cohorts where id=p_challenge and status='active' and published_at is not null and archived_at is null and (opens_at is null or opens_at<=now()) and (closes_at is null or closes_at>=now());
 if not found then return jsonb_build_object('ok',false,'error','closed'); end if;
 if char_length(btrim(coalesce(p_application->>'name','')))<2 or char_length(btrim(coalesce(p_application->>'title','')))<3 or char_length(btrim(coalesce(p_application->>'problem_statement','')))<30 or char_length(btrim(coalesce(p_application->>'proposed_solution','')))<30 then return jsonb_build_object('ok',false,'error','invalid'); end if;
 if exists(select 1 from public.ppps_conference_submissions where owner_user_id=uid and cohort_id=p_challenge and kind='innovation' and status<>'draft' and created_at>now()-interval '1 day') then return jsonb_build_object('ok',false,'error','duplicate'); end if;
 if c.fee_timing='submission' and c.application_fee_minor>0 then v_fee:=c.application_fee_minor; v_status:='pending_payment'; v_fee_status:='unpaid'; else v_status:='eligibility_screening'; v_fee_status:='not_applicable'; end if;
 v_ref:='PPPSK-INNO-'||v_year||'-'||lpad(nextval('public.ppps_conf_sub_seq')::text,5,'0');
 insert into public.ppps_conference_submissions(kind,category,title,summary,status,fee_status,reference,author_name,author_email,author_phone,organisation,country,co_authors,owner_user_id,cohort_id,applicant_type,problem_statement,proposed_solution,uniqueness,expected_impact,beneficiaries,implementation_strategy,sustainability,supporting_documents,file_name,file_path)
 values('innovation',left(btrim(coalesce(p_application->>'category','')),200),left(btrim(p_application->>'title'),300),left(btrim(coalesce(p_application->>'description','')),6000),v_status,v_fee_status,v_ref,left(btrim(p_application->>'name'),200),lower(u.email),left(btrim(coalesce(p_application->>'phone','')),40),left(btrim(coalesce(p_application->>'organisation','')),200),left(btrim(coalesce(p_application->>'country','Kenya')),100),left(btrim(coalesce(p_application->>'team_members','')),1000),uid,p_challenge,coalesce(nullif(p_application->>'applicant_type',''),'individual'),left(btrim(p_application->>'problem_statement'),6000),left(btrim(p_application->>'proposed_solution'),6000),left(btrim(coalesce(p_application->>'uniqueness','')),6000),left(btrim(coalesce(p_application->>'expected_impact','')),6000),left(btrim(coalesce(p_application->>'beneficiaries','')),3000),left(btrim(coalesce(p_application->>'implementation_strategy','')),6000),left(btrim(coalesce(p_application->>'sustainability','')),6000),case when jsonb_typeof(p_application->'supporting_documents')='array' then p_application->'supporting_documents' else '[]'::jsonb end,nullif(p_application->>'file_name',''),nullif(p_application->>'file_path',''))
 returning id into v_id;
 if v_fee>0 then
  select details into v_details from ppps_internal.invoice_payment_configuration where singleton;
  if v_details is null or jsonb_typeof(v_details)<>'object' or pg_column_size(v_details)>=4096 then v_details:='{}'::jsonb; end if;
  perform pg_advisory_xact_lock(hashtextextended('ppps-invoice-draft-'||v_year,0));
  select greatest(899999,coalesce(max(split_part(invoice_number,'-',4)::bigint),0))+1 into v_serial from (select invoice_number from public.ppps_invoices union all select invoice_number from ppps_internal.deleted_billing_numbers) a where invoice_number like 'PPPSK-INV-'||v_year||'-%';
  v_invoice:='PPPSK-INV-'||v_year||'-'||lpad(v_serial::text,greatest(6,length(v_serial::text)),'0');
  insert into public.ppps_invoices(invoice_number,subject,amount_minor,currency,status,billed_to_name,billed_to_email,owner_user_id,issued_at,description,due_on,source)
  values(v_invoice,'innovation_submission',v_fee,'KES','issued',left(btrim(p_application->>'name'),200),lower(u.email),uid,now(),'Innovation challenge application fee · '||left(c.name,120),((now() at time zone 'Africa/Nairobi')::date+14),'new_platform_issued');
  insert into public.ppps_invoice_dispatch(invoice_number,payment_details) values(v_invoice,v_details);
  insert into public.ppps_innovation_billing(submission_id,invoice_number,fee_stage,amount_minor) values(v_id,v_invoice,'submission',v_fee);
  update public.ppps_conference_submissions set invoice_number=v_invoice where id=v_id;
 end if;
 insert into public.ppps_conference_submission_versions(submission_id,version_no,note) values(v_id,1,'Initial innovation challenge application');
 insert into public.ppps_innovation_status_history(submission_id,to_status,note,actor_user_id) values(v_id,v_status,'Application submitted',uid);
 return jsonb_build_object('ok',true,'id',v_id,'reference',v_ref,'invoice',v_invoice,'amount_minor',v_fee,'status',v_status);
end $function$;

create or replace function public.ppps_submit_innovation_application(p_challenge uuid, p_application jsonb)
returns jsonb language sql security definer set search_path to '' as $function$
  select ppps_internal.submit_innovation_owned(p_challenge,p_application)
$function$;
revoke all on function public.ppps_submit_innovation_application(uuid,jsonb) from public;
grant execute on function public.ppps_submit_innovation_application(uuid,jsonb) to authenticated;

create or replace function ppps_internal.set_innovation_status(p_submission uuid,p_status text,p_reason text)
returns boolean language plpgsql security definer set search_path to '' as $function$
declare old text; actor uuid:=auth.uid();
begin
 if not exists(select 1 from public.ppps_admin_access a where a.user_id=actor and a.enabled) then return false; end if;
 if p_status not in ('draft','submitted','pending_payment','paid','eligibility_screening','in_review','revision','advanced','finalist','winner','rejected') then return false; end if;
 select status into old from public.ppps_conference_submissions where id=p_submission and kind='innovation' for update;
 if not found then return false; end if;
 update public.ppps_conference_submissions set status=p_status,screening_reason=case when p_status='rejected' then left(coalesce(p_reason,''),2000) else screening_reason end,action_required=case when p_status='revision' then left(coalesce(p_reason,''),2000) else action_required end where id=p_submission;
 insert into public.ppps_innovation_status_history(submission_id,from_status,to_status,note,actor_user_id) values(p_submission,old,p_status,left(coalesce(p_reason,''),2000),actor);
 return true;
end $function$;
create or replace function public.ppps_innovation_set_status(p_submission uuid,p_status text,p_reason text default '')
returns boolean language sql security definer set search_path to '' as $function$
  select ppps_internal.set_innovation_status(p_submission,p_status,p_reason)
$function$;
revoke all on function public.ppps_innovation_set_status(uuid,text,text) from public;
grant execute on function public.ppps_innovation_set_status(uuid,text,text) to authenticated;

create or replace function ppps_internal.submit_innovation_evaluation(p_assignment uuid,p_conflict boolean,p_conflict_note text,p_scores jsonb,p_total numeric,p_comments text,p_recommendation text)
returns boolean language plpgsql security definer set search_path to '' as $function$
declare uid uuid:=auth.uid(); reviewer uuid; subid uuid;
begin
 select r.id,a.submission_id into reviewer,subid from public.ppps_innovation_assignments a join public.ppps_reviewers r on r.id=a.reviewer_id where a.id=p_assignment and r.auth_user_id=uid and r.kind='judge' and r.status='approved';
 if reviewer is null then return false; end if;
 if p_conflict is null then return false; end if;
 if p_conflict then
  insert into public.ppps_innovation_evaluations(assignment_id,conflict_declared,conflict_note,completed_at) values(p_assignment,true,left(coalesce(p_conflict_note,''),2000),now()) on conflict(assignment_id) do update set conflict_declared=true,conflict_note=excluded.conflict_note,completed_at=now(),updated_at=now();
  return true;
 end if;
 if jsonb_typeof(p_scores)<>'object' or p_total<0 or p_total>100 or p_recommendation not in ('advance','revise','reject','finalist') then return false; end if;
 insert into public.ppps_innovation_evaluations(assignment_id,conflict_declared,conflict_note,scores,total_score,comments,recommendation,completed_at)
 values(p_assignment,false,left(coalesce(p_conflict_note,''),2000),p_scores,p_total,left(coalesce(p_comments,''),6000),p_recommendation,now())
 on conflict(assignment_id) do update set conflict_declared=false,conflict_note=excluded.conflict_note,scores=excluded.scores,total_score=excluded.total_score,comments=excluded.comments,recommendation=excluded.recommendation,completed_at=now(),updated_at=now();
 return true;
end $function$;
create or replace function public.ppps_innovation_submit_evaluation(p_assignment uuid,p_conflict boolean,p_conflict_note text,p_scores jsonb,p_total numeric,p_comments text,p_recommendation text)
returns boolean language sql security definer set search_path to '' as $function$
  select ppps_internal.submit_innovation_evaluation(p_assignment,p_conflict,p_conflict_note,p_scores,p_total,p_comments,p_recommendation)
$function$;
revoke all on function public.ppps_innovation_submit_evaluation(uuid,boolean,text,jsonb,numeric,text,text) from public;
grant execute on function public.ppps_innovation_submit_evaluation(uuid,boolean,text,jsonb,numeric,text,text) to authenticated;

create or replace function ppps_internal.sync_innovation_invoice()
returns trigger language plpgsql security definer set search_path to '' as $function$
begin
 if new.subject='innovation_submission' and new.status='paid' and old.status is distinct from new.status then
  update public.ppps_innovation_billing set status='paid',updated_at=now() where invoice_number=new.invoice_number;
  insert into public.ppps_innovation_status_history(submission_id,from_status,to_status,note,actor_user_id)
   select s.id,s.status,'eligibility_screening','Application fee payment confirmed.',auth.uid()
   from public.ppps_conference_submissions s join public.ppps_innovation_billing b on b.submission_id=s.id
   where b.invoice_number=new.invoice_number and s.kind='innovation' and s.status='pending_payment';
  update public.ppps_conference_submissions s set fee_status='paid',status=case when s.status='pending_payment' then 'eligibility_screening' else s.status end
   where s.id in (select submission_id from public.ppps_innovation_billing where invoice_number=new.invoice_number) and s.kind='innovation';
 end if;
 return new;
end $function$;
drop trigger if exists ppps_innovation_invoice_paid on public.ppps_invoices;
create trigger ppps_innovation_invoice_paid after update of status on public.ppps_invoices
for each row execute function ppps_internal.sync_innovation_invoice();

-- Assigned judges may see only the innovation submissions attached to their own assignments.
drop policy if exists ppps_innovation_submission_judge_read on public.ppps_conference_submissions;
create policy ppps_innovation_submission_judge_read on public.ppps_conference_submissions
 for select to authenticated using (kind='innovation' and exists(
  select 1 from public.ppps_innovation_assignments a join public.ppps_reviewers r on r.id=a.reviewer_id
  where a.submission_id=ppps_conference_submissions.id and r.auth_user_id=auth.uid() and r.kind='judge' and r.status='approved'
  and not exists(select 1 from public.ppps_innovation_evaluations e where e.assignment_id=a.id and e.conflict_declared=true)
  and (exists(select 1 from public.ppps_innovation_evaluations e where e.assignment_id=a.id and e.conflict_declared=false) is false)
 ));

create or replace function public.ppps_admin_link_innovation_judge(p_judge uuid,p_email text)
returns boolean language plpgsql security definer set search_path to '' as $function$
declare target uuid;
begin
 if not exists(select 1 from public.ppps_admin_access a where a.user_id=auth.uid() and a.enabled)
  or p_email !~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then return false; end if;
 select id into target from auth.users where lower(email)=lower(btrim(p_email)) and email_confirmed_at is not null and coalesce(is_anonymous,false)=false limit 1;
 if target is null then return false; end if;
 update public.ppps_reviewers set auth_user_id=target where id=p_judge and kind='judge' and status='approved';
 return found;
end $function$;
revoke all on function public.ppps_admin_link_innovation_judge(uuid,text) from public;
grant execute on function public.ppps_admin_link_innovation_judge(uuid,text) to authenticated;

create or replace function ppps_internal.submit_innovation_evaluation(p_assignment uuid,p_conflict boolean,p_conflict_note text,p_scores jsonb,p_total numeric,p_comments text,p_recommendation text)
returns boolean language plpgsql security definer set search_path to '' as $function$
declare uid uuid:=auth.uid(); reviewer uuid; subid uuid; rubric jsonb; item jsonb; score numeric; weight numeric; weight_total numeric:=0; calculated numeric:=0; criteria_count integer:=0;
begin
 select r.id,a.submission_id into reviewer,subid from public.ppps_innovation_assignments a join public.ppps_reviewers r on r.id=a.reviewer_id where a.id=p_assignment and r.auth_user_id=uid and r.kind='judge' and r.status='approved';
 if reviewer is null or p_conflict is null then return false; end if;
 if p_conflict then
  insert into public.ppps_innovation_evaluations(assignment_id,conflict_declared,conflict_note,completed_at) values(p_assignment,true,left(coalesce(p_conflict_note,''),2000),null)
  on conflict(assignment_id) do update set conflict_declared=true,conflict_note=excluded.conflict_note,scores='{}'::jsonb,total_score=null,comments='',recommendation=null,completed_at=null,updated_at=now();
  return true;
 end if;
 if jsonb_typeof(p_scores)<>'object' or p_recommendation not in ('advance','revise','reject','finalist') then return false; end if;
 select c.evaluation_criteria into rubric from public.ppps_conference_submissions s join public.ppps_cohorts c on c.id=s.cohort_id where s.id=subid;
 if jsonb_typeof(rubric)<>'array' or jsonb_array_length(rubric)<1 then return false; end if;
 for item in select value from jsonb_array_elements(rubric) loop
  criteria_count:=criteria_count+1;
  if not (p_scores ? (item->>'name')) then return false; end if;
  begin score:=(p_scores->>(item->>'name'))::numeric;weight:=(item->>'weight')::numeric;exception when others then return false;end;
  if score<0 or score>100 or weight<=0 then return false;end if;
  weight_total:=weight_total+weight;calculated:=calculated+(score*weight/100);
 end loop;
 if weight_total<>100 or jsonb_object_length(p_scores)<>criteria_count then return false;end if;
 insert into public.ppps_innovation_evaluations(assignment_id,conflict_declared,conflict_note,scores,total_score,comments,recommendation,completed_at)
 values(p_assignment,false,left(coalesce(p_conflict_note,''),2000),p_scores,round(calculated,2),left(coalesce(p_comments,''),6000),p_recommendation,now())
 on conflict(assignment_id) do update set conflict_declared=false,conflict_note=excluded.conflict_note,scores=excluded.scores,total_score=excluded.total_score,comments=excluded.comments,recommendation=excluded.recommendation,completed_at=now(),updated_at=now();
 return true;
end $function$;

create or replace function public.ppps_admin_innovation_rankings()
returns table(submission_id uuid,title text,reference text,status text,completed_judges bigint,mean_score numeric,rank bigint)
language sql stable security definer set search_path to '' as $function$
 with totals as (
  select s.id,s.title,s.reference,s.status,count(e.id) filter(where e.completed_at is not null and not e.conflict_declared) as completed_judges,
   round(avg(e.total_score) filter(where e.completed_at is not null and not e.conflict_declared),2) as mean_score
  from public.ppps_conference_submissions s left join public.ppps_innovation_assignments a on a.submission_id=s.id
  left join public.ppps_innovation_evaluations e on e.assignment_id=a.id where s.kind='innovation'
  group by s.id,s.title,s.reference,s.status
 )
 select t.id,t.title,t.reference,t.status,t.completed_judges,t.mean_score,
  rank() over(order by t.mean_score desc nulls last,t.reference) from totals t
 where exists(select 1 from public.ppps_admin_access x where x.user_id=auth.uid() and x.enabled)
 order by t.mean_score desc nulls last,t.title
$function$;
revoke all on function public.ppps_admin_innovation_rankings() from public;
grant execute on function public.ppps_admin_innovation_rankings() to authenticated;
