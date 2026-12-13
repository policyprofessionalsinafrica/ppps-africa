-- Break RLS cycles between cohorts, submissions, assignments and evaluations.
-- Helpers expose only boolean authorization decisions and execute with a fixed search path.
create or replace function ppps_internal.innovation_staff_can_access_submission(p_submission uuid)
returns boolean
language sql stable security definer set search_path to '' as $function$
  select exists (
    select 1
    from public.ppps_conference_submissions s
    where s.id = p_submission
      and s.kind = 'innovation'
      and ppps_internal.innovation_role_allowed(array['innovation_admin','challenge_coordinator'], s.cohort_id)
  );
$function$;

create or replace function ppps_internal.innovation_staff_can_access_assignment(p_assignment uuid)
returns boolean
language sql stable security definer set search_path to '' as $function$
  select exists (
    select 1
    from public.ppps_innovation_assignments a
    join public.ppps_conference_submissions s on s.id = a.submission_id
    where a.id = p_assignment
      and s.kind = 'innovation'
      and ppps_internal.innovation_role_allowed(array['innovation_admin','challenge_coordinator'], s.cohort_id)
  );
$function$;

create or replace function ppps_internal.innovation_judge_can_access_submission(p_submission uuid)
returns boolean
language sql stable security definer set search_path to '' as $function$
  select exists (
    select 1
    from public.ppps_innovation_assignments a
    join public.ppps_reviewers r on r.id = a.reviewer_id
    where a.submission_id = p_submission
      and r.auth_user_id = auth.uid()
      and r.kind = 'judge'
      and r.status = 'approved'
      and not exists (
        select 1 from public.ppps_innovation_evaluations e
        where e.assignment_id = a.id and e.conflict_declared is true
      )
  );
$function$;

create or replace function ppps_internal.innovation_judge_can_access_cohort(p_cohort uuid)
returns boolean
language sql stable security definer set search_path to '' as $function$
  select exists (
    select 1
    from public.ppps_conference_submissions s
    join public.ppps_innovation_assignments a on a.submission_id = s.id
    join public.ppps_reviewers r on r.id = a.reviewer_id
    where s.cohort_id = p_cohort
      and s.kind = 'innovation'
      and r.auth_user_id = auth.uid()
      and r.kind = 'judge'
      and r.status = 'approved'
      and not exists (
        select 1 from public.ppps_innovation_evaluations e
        where e.assignment_id = a.id and e.conflict_declared is true
      )
  );
$function$;

revoke all on function ppps_internal.innovation_staff_can_access_submission(uuid) from public;
revoke all on function ppps_internal.innovation_staff_can_access_assignment(uuid) from public;
revoke all on function ppps_internal.innovation_judge_can_access_submission(uuid) from public;
revoke all on function ppps_internal.innovation_judge_can_access_cohort(uuid) from public;
grant execute on function ppps_internal.innovation_staff_can_access_submission(uuid) to authenticated;
grant execute on function ppps_internal.innovation_staff_can_access_assignment(uuid) to authenticated;
grant execute on function ppps_internal.innovation_judge_can_access_submission(uuid) to authenticated;
grant execute on function ppps_internal.innovation_judge_can_access_cohort(uuid) to authenticated;

drop policy if exists ppps_innovation_challenges_assigned_judge_read on public.ppps_cohorts;
create policy ppps_innovation_challenges_assigned_judge_read on public.ppps_cohorts
  for select to authenticated using (ppps_internal.innovation_judge_can_access_cohort(id));

drop policy if exists ppps_innovation_submission_judge_read on public.ppps_conference_submissions;
create policy ppps_innovation_submission_judge_read on public.ppps_conference_submissions
  for select to authenticated using (
    kind = 'innovation'
    and ppps_internal.innovation_judge_can_access_submission(id)
  );

drop policy if exists ppps_innovation_assignments_admin_all on public.ppps_innovation_assignments;
create policy ppps_innovation_assignments_admin_all on public.ppps_innovation_assignments
  for all to authenticated
  using (ppps_internal.innovation_staff_can_access_submission(submission_id))
  with check (ppps_internal.innovation_staff_can_access_submission(submission_id));

drop policy if exists ppps_innovation_evaluations_admin_all on public.ppps_innovation_evaluations;
create policy ppps_innovation_evaluations_admin_all on public.ppps_innovation_evaluations
  for all to authenticated
  using (ppps_internal.innovation_staff_can_access_assignment(assignment_id))
  with check (ppps_internal.innovation_staff_can_access_assignment(assignment_id));

drop policy if exists ppps_innovation_history_admin_all on public.ppps_innovation_status_history;
create policy ppps_innovation_history_admin_all on public.ppps_innovation_status_history
  for all to authenticated
  using (ppps_internal.innovation_staff_can_access_submission(submission_id))
  with check (ppps_internal.innovation_staff_can_access_submission(submission_id));

drop policy if exists ppps_innovation_billing_admin_all on public.ppps_innovation_billing;
create policy ppps_innovation_billing_admin_all on public.ppps_innovation_billing
  for all to authenticated
  using (ppps_internal.innovation_staff_can_access_submission(submission_id))
  with check (ppps_internal.innovation_staff_can_access_submission(submission_id));

drop policy if exists ppps_innovation_monitoring_admin_all on public.ppps_innovation_monitoring_updates;
create policy ppps_innovation_monitoring_admin_all on public.ppps_innovation_monitoring_updates
  for all to authenticated
  using (ppps_internal.innovation_staff_can_access_submission(submission_id))
  with check (ppps_internal.innovation_staff_can_access_submission(submission_id));

drop policy if exists ppps_innovation_certificates_admin_read on public.ppps_innovation_certificates;
create policy ppps_innovation_certificates_admin_read on public.ppps_innovation_certificates
  for select to authenticated
  using (ppps_internal.innovation_staff_can_access_submission(submission_id));
