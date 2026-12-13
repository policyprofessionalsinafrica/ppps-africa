create table public.ppps_journal_desk(
 id uuid primary key, revision int not null default 1, data jsonb not null,
 updated_at timestamptz not null default now()
);
create table public.ppps_journal_documents(
 id uuid primary key, paper uuid references public.ppps_journal_desk(id) not null,
 content text not null check(length(content) between 1 and 15000000)
);
create table public.ppps_journal_mail(
 id uuid primary key default gen_random_uuid(), paper uuid references public.ppps_journal_desk(id),
 recipient text not null, body text not null, due timestamptz not null default now(),
 assignment uuid, claimed timestamptz, sent timestamptz
);
create index journal_mail_due on public.ppps_journal_mail(due) where sent is null;
alter table public.ppps_journal_desk enable row level security;
alter table public.ppps_journal_documents enable row level security;
alter table public.ppps_journal_mail enable row level security;
revoke all on public.ppps_journal_desk,public.ppps_journal_documents,public.ppps_journal_mail from public,anon,authenticated;
grant select on public.ppps_journal_desk,public.ppps_journal_documents,public.ppps_journal_mail to service_role;
grant update(sent) on public.ppps_journal_mail to service_role;
insert into public.ppps_journal_desk(id,data) values('00000000-0000-0000-0000-000000000001','{"team":[],"fee":0,"instructions":"","audit":[]}');

create function public.ppps_journal_user(address text) returns uuid language sql security definer set search_path='' as $$
 select id from auth.users where lower(email)=lower(address) and email_confirmed_at is not null and deleted_at is null limit 1
$$;
create function public.ppps_journal_save(key_id uuid,expected int,payload jsonb,documents jsonb,messages jsonb)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if expected=0 then
  insert into public.ppps_journal_desk(id,data) values(key_id,payload);
 else
  update public.ppps_journal_desk set data=payload,revision=revision+1,updated_at=now() where id=key_id and revision=expected;
  if not found then return false; end if;
 end if;
 insert into public.ppps_journal_documents(id,paper,content)
 select id,key_id,content from jsonb_to_recordset(documents) d(id uuid,content text);
 insert into public.ppps_journal_mail(paper,recipient,body,due,assignment)
 select key_id,recipient,body,coalesce(due,now()),assignment from jsonb_to_recordset(messages) m(recipient text,body text,due timestamptz,assignment uuid);
 return true;
end $$;
create function public.ppps_journal_queue() returns table(id uuid,recipient text,body text)
language sql security definer set search_path='' as $$
 with pending as (
 select m.id from public.ppps_journal_mail m join public.ppps_journal_desk p on p.id=m.paper
 where m.sent is null and m.due<=now() and (m.claimed is null or m.claimed<now()-interval '10 minutes')
 and (m.assignment is null or exists(select 1 from jsonb_array_elements(p.data->'reviews') r
 where r->>'id'=m.assignment::text and r->>'state' in ('Invited','Accepted') and p.data->>'stage'='Under Review'))
 order by m.due limit 12 for update of m skip locked)
 update public.ppps_journal_mail q set claimed=now() from pending where q.id=pending.id returning q.id,q.recipient,q.body
$$;
revoke all on function public.ppps_journal_user(text),public.ppps_journal_save(uuid,int,jsonb,jsonb,jsonb),public.ppps_journal_queue() from public,anon,authenticated;
grant execute on function public.ppps_journal_user(text),public.ppps_journal_save(uuid,int,jsonb,jsonb,jsonb),public.ppps_journal_queue() to service_role;
