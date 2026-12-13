-- Issue the configured registration invoice when a submission reaches finalist.
create or replace function ppps_internal.set_innovation_status(p_submission uuid,p_status text,p_reason text)
returns boolean language plpgsql security definer set search_path to '' as $function$
declare
 old_status text;
 actor uuid:=auth.uid();
 challenge_id uuid;
 challenge public.ppps_cohorts%rowtype;
 invoice_no text;
 fee bigint;
 payment_details jsonb;
 invoice_year text:=to_char(now() at time zone 'Africa/Nairobi','YYYY');
 invoice_serial bigint;
 history_note text:=left(coalesce(p_reason,''),2000);
begin
 if p_status not in ('draft','submitted','pending_payment','paid','eligibility_screening','in_review','revision','advanced','finalist','winner','rejected') then return false; end if;
 select status,cohort_id into old_status,challenge_id
 from public.ppps_conference_submissions where id=p_submission and kind='innovation' for update;
 if not found or not ppps_internal.innovation_role_allowed(array['innovation_admin','challenge_coordinator'],challenge_id) then return false; end if;

 if p_status='finalist' then
  select * into challenge from public.ppps_cohorts where id=challenge_id;
  fee:=coalesce(challenge.application_fee_minor,0);
  if challenge.fee_timing='finalist' and fee>0
     and not exists(select 1 from public.ppps_innovation_billing where submission_id=p_submission and fee_stage='finalist') then
   select details into payment_details from ppps_internal.invoice_payment_configuration where singleton;
   if payment_details is null or jsonb_typeof(payment_details)<>'object' or pg_column_size(payment_details)>=4096 then payment_details:='{}'::jsonb; end if;
   perform pg_advisory_xact_lock(hashtextextended('ppps-invoice-draft-'||invoice_year,0));
   select greatest(899999,coalesce(max(split_part(invoice_number,'-',4)::bigint),0))+1 into invoice_serial
   from (select invoice_number from public.ppps_invoices union all select invoice_number from ppps_internal.deleted_billing_numbers) all_invoices
   where invoice_number like 'PPPSK-INV-'||invoice_year||'-%';
   invoice_no:='PPPSK-INV-'||invoice_year||'-'||lpad(invoice_serial::text,greatest(6,length(invoice_serial::text)),'0');
   insert into public.ppps_invoices(invoice_number,subject,amount_minor,currency,status,billed_to_name,billed_to_email,owner_user_id,issued_at,description,due_on,source)
   select invoice_no,'innovation_submission',fee,'KES','issued',s.author_name,s.author_email,s.owner_user_id,now(),
    'Innovation finalist registration · '||left(challenge.name,120),((now() at time zone 'Africa/Nairobi')::date+14),'new_platform_issued'
   from public.ppps_conference_submissions s where s.id=p_submission;
   insert into public.ppps_invoice_dispatch(invoice_number,payment_details) values(invoice_no,payment_details);
   insert into public.ppps_innovation_billing(submission_id,invoice_number,fee_stage,amount_minor)
   values(p_submission,invoice_no,'finalist',fee);
   update public.ppps_conference_submissions set invoice_number=invoice_no,fee_status='unpaid' where id=p_submission;
   history_note:=left(concat_ws(E'\n',nullif(history_note,''),'Finalist registration invoice issued: '||invoice_no),2000);
  end if;
 end if;

 update public.ppps_conference_submissions
 set status=p_status,
     screening_reason=case when p_status='rejected' then left(coalesce(p_reason,''),2000) else screening_reason end,
     action_required=case when p_status='revision' then left(coalesce(p_reason,''),2000) else action_required end
 where id=p_submission;
 insert into public.ppps_innovation_status_history(submission_id,from_status,to_status,note,actor_user_id)
 values(p_submission,old_status,p_status,history_note,actor);
 return true;
end $function$;
