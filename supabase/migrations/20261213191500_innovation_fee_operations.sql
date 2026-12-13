-- Keep original receipts intact. A refund records money already returned externally.
create or replace function public.ppps_innovation_fee_decision(p_submission uuid,p_invoice text,p_action text,p_reason text)
returns boolean language plpgsql security definer set search_path='' as $$
declare s public.ppps_conference_submissions%rowtype; new_fee text; next_stage text;
begin
 if not exists(select 1 from public.ppps_admin_access where user_id=auth.uid() and enabled)
 or coalesce(length(trim(p_reason)),0) not between 5 and 500
 or coalesce(p_action,'') not in ('waiver','sponsorship','exemption','refund') then return false; end if;
 perform 1 from public.ppps_invoices where invoice_number=p_invoice and subject='innovation_submission'
 and status=case when p_action='refund' then 'paid' else 'issued' end for update;
 if not found then return false; end if;
 select * into s from public.ppps_conference_submissions where id=p_submission and kind='innovation' and invoice_number=p_invoice for update;
 if not found then return false; end if;
 new_fee:=case when p_action='refund' then 'refunded' else 'waived' end;
 update public.ppps_innovation_billing set status=new_fee,updated_by=auth.uid(),updated_at=now(),waiver_reason=p_action||' · '||p_reason
 where submission_id=s.id and invoice_number=p_invoice and status=case when p_action='refund' then 'paid' else 'pending' end;
 if not found then return false; end if;
 if new_fee='waived' then update public.ppps_invoices set status='void' where invoice_number=p_invoice; end if;
 next_stage:=case when s.status='pending_payment' and new_fee='waived' then 'eligibility_screening' else s.status end;
 update public.ppps_conference_submissions set status=next_stage,fee_status=new_fee where id=s.id;
 insert into public.ppps_innovation_status_history(submission_id,from_status,to_status,note,actor_user_id)
 values(s.id,s.status,next_stage,p_invoice||' · '||p_action||' · '||p_reason,auth.uid());
 return true;
end $$;
revoke all on function public.ppps_innovation_fee_decision(uuid,text,text,text) from public,anon;
grant execute on function public.ppps_innovation_fee_decision(uuid,text,text,text) to authenticated;

alter table public.ppps_innovation_billing add column if not exists reminders_sent integer not null default 0,
 add column if not exists reminder_claimed_at timestamptz;
create or replace function public.ppps_claim_innovation_reminders()
returns table(bill uuid,recipient text,number text,attempt integer)
language sql security definer set search_path='' as $$
 with due as (
  select b.id,i.billed_to_email from public.ppps_innovation_billing b
  join public.ppps_invoices i on i.invoice_number=b.invoice_number
  join public.ppps_conference_submissions s on s.id=b.submission_id and s.invoice_number=i.invoice_number
  where b.status='pending' and i.subject='innovation_submission' and i.status='issued'
   and s.kind='innovation' and s.status in ('pending_payment','finalist') and s.fee_status='unpaid'
   and b.reminders_sent<2 and b.created_at<now()-interval '3 days'
   and (b.reminders_sent=0 or b.reminder_claimed_at<now()-interval '7 days')
   and (b.reminder_claimed_at is null or b.reminder_claimed_at<now()-interval '1 hour')
  order by b.created_at limit 20 for update of b skip locked
 )
 update public.ppps_innovation_billing b set reminder_claimed_at=now() from due
 where b.id=due.id returning b.id,due.billed_to_email,b.invoice_number,b.reminders_sent+1
$$;
revoke all on function public.ppps_claim_innovation_reminders() from public,anon,authenticated;
grant execute on function public.ppps_claim_innovation_reminders() to service_role;
create or replace function public.ppps_ack_innovation_reminder(p_bill uuid,p_attempt int)
returns void language sql security definer set search_path='' as $$
 update public.ppps_innovation_billing set reminders_sent=p_attempt
 where id=p_bill and reminders_sent=p_attempt-1 and p_attempt between 1 and 2
$$;
revoke all on function public.ppps_ack_innovation_reminder(uuid,int) from public,anon,authenticated;
grant execute on function public.ppps_ack_innovation_reminder(uuid,int) to service_role;
