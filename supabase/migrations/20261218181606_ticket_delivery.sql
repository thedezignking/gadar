begin;
create table private.tickets (
 id uuid primary key default gen_random_uuid(),
 registration_id uuid not null references public.registrations(id),
 ordinal integer not null check(ordinal between 1 and 5),
 barcode text not null unique default (gen_random_uuid()::text||gen_random_uuid()::text),
 unique(registration_id,ordinal)
);
alter table private.tickets enable row level security;
revoke all on private.tickets from public,anon,authenticated;
create table private.ticket_mail (
 id uuid primary key default gen_random_uuid(),
 registration_id uuid not null references public.registrations(id),
 token text not null unique default (gen_random_uuid()::text||gen_random_uuid()::text),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '24 hours',
 used_at timestamptz,
 attempts integer not null default 0,
 next_attempt timestamptz not null default now(),
 lease uuid,
 sent_at timestamptz,
 provider_id text,
 payload jsonb,
 status text not null default 'pending' check(status in ('pending','sending','sent','failed'))
);
alter table private.ticket_mail enable row level security;
revoke all on private.ticket_mail from public,anon,authenticated;
create function private.issue_tickets() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status='confirmed' then
 insert into private.tickets(registration_id,ordinal) select new.id,i from generate_series(1,new.places) i on conflict do nothing;
 insert into private.ticket_mail(registration_id) values(new.id);
 end if;
 return new;
end $$;
revoke all on function private.issue_tickets() from public,anon,authenticated;
create trigger issue_tickets after insert on public.registrations for each row execute function private.issue_tickets();
insert into private.tickets(registration_id,ordinal) select r.id,i from public.registrations r cross join lateral generate_series(1,r.places) i where r.status='confirmed';
insert into private.ticket_mail(registration_id) select id from public.registrations where status='confirmed';

-- Authorization stays identical to the receipt reader; QR credentials never enter public snapshots.
create or replace function private.booking_receipt(p_id uuid,p_receipt text) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',r.id,'fullName',r.full_name,'email',r.email,'places',r.places,'status',r.status,
 'createdAt',r.created_at,'ticket',t.name,'event',p.payload-'tickets'-'description'||jsonb_build_object('slug',p.slug,'status',e.status),
 'tickets',(select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'ordinal',q.ordinal,'barcode',q.barcode) order by q.ordinal),'[]'::jsonb) from private.tickets q where q.registration_id=r.id))
 from public.registrations r join public.ticket_types t on t.id=r.ticket_type_id join public.events e on e.id=r.event_id
 join private.event_publications p on p.event_id=e.id where r.id=p_id and r.receipt_hash=p_receipt
$$;

-- Server-only recovery queue, serialized per email; uniform public response is handled by the app.
create function public.queue_ticket_recovery(p_email text) returns void language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(lower(trim(p_email)),71));
 if exists(select 1 from private.ticket_mail m join public.registrations r on r.id=m.registration_id where r.email_key=lower(trim(p_email)) and m.created_at>now()-interval '5 minutes') then return; end if;
 insert into private.ticket_mail(registration_id) select r.id from public.registrations r join public.events e on e.id=r.event_id where r.email_key=lower(trim(p_email)) and r.status='confirmed' and e.ends_at>now()-interval '7 days' limit 20;
end $$;
revoke all on function public.queue_ticket_recovery(text) from public,anon,authenticated;
grant execute on function public.queue_ticket_recovery(text) to service_role;

create function public.claim_ticket_mail() returns jsonb language plpgsql security definer set search_path='' as $$
declare m private.ticket_mail; result jsonb;
begin
 select * into m from private.ticket_mail where sent_at is null and attempts<8 and next_attempt<=now() and expires_at>now() order by created_at for update skip locked limit 1;
 if m.id is null then return null; end if;
 update private.ticket_mail set status='sending',attempts=attempts+1,next_attempt=now()+interval '5 minutes',lease=gen_random_uuid() where id=m.id returning * into m;
 select jsonb_build_object('id',m.id,'lease',m.lease,'token',m.token,'email',r.email,'name',r.full_name,'title',p.payload->>'title',
 'tickets',(select jsonb_agg(jsonb_build_object('id',t.id,'ordinal',t.ordinal,'barcode',t.barcode) order by ordinal) from private.tickets t where t.registration_id=r.id)) into result
 from public.registrations r join private.event_publications p on p.event_id=r.event_id where r.id=m.registration_id;
 if m.payload is null then update private.ticket_mail set payload=result where id=m.id; else result:=m.payload||jsonb_build_object('lease',m.lease); end if;
 return result;
end $$;
revoke all on function public.claim_ticket_mail() from public,anon,authenticated;
grant execute on function public.claim_ticket_mail() to service_role;
create function public.finish_ticket_mail(p_id uuid,p_lease uuid,p_provider text) returns void language sql security definer set search_path='' as $$
 update private.ticket_mail set status=case when p_provider is null then 'failed' else 'sent' end,
 sent_at=case when p_provider is not null then now() end,provider_id=p_provider,
 next_attempt=now()+interval '5 minutes' where id=p_id and lease=p_lease and sent_at is null
$$;
revoke all on function public.finish_ticket_mail(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.finish_ticket_mail(uuid,uuid,text) to service_role;
create function public.redeem_ticket_link(p_token text,p_receipt text) returns uuid language plpgsql security definer set search_path='' as $$
declare m private.ticket_mail;
begin
 if p_receipt !~ '^[0-9a-f]{64}$' then return null; end if;
 select * into m from private.ticket_mail where token=p_token and used_at is null and expires_at>now() for update;
 if m.id is null then return null; end if;
 update private.ticket_mail set used_at=now() where id=m.id;
 update public.registrations set receipt_hash=p_receipt where id=m.registration_id;
 return m.registration_id;
end $$;
revoke all on function public.redeem_ticket_link(text,text) from public,anon,authenticated;
grant execute on function public.redeem_ticket_link(text,text) to service_role;

-- Per-source throttling is server-only; source identifiers are HMACs, never raw IP addresses.
create table private.ticket_recovery_limits(key text primary key,started_at timestamptz not null default now(),attempts integer not null default 1);
alter table private.ticket_recovery_limits enable row level security;
revoke all on private.ticket_recovery_limits from public,anon,authenticated;
create function public.allow_ticket_recovery(p_key text) returns boolean language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 insert into private.ticket_recovery_limits(key) values(p_key) on conflict(key) do update set
 attempts=case when private.ticket_recovery_limits.started_at<now()-interval '1 hour' then 1 else private.ticket_recovery_limits.attempts+1 end,
 started_at=case when private.ticket_recovery_limits.started_at<now()-interval '1 hour' then now() else private.ticket_recovery_limits.started_at end returning attempts into n;
 delete from private.ticket_recovery_limits where started_at<now()-interval '2 days';
 return n<=10;
end $$;
revoke all on function public.allow_ticket_recovery(text) from public,anon,authenticated;
grant execute on function public.allow_ticket_recovery(text) to service_role;
commit;
