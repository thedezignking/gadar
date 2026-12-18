begin;
alter table private.ticket_mail add column kind text not null default 'tickets' check(kind in ('tickets','change','cancelled','postponed')),
 add column notice jsonb;
create function private.event_changes(p_old jsonb,p_new jsonb) returns jsonb language sql immutable set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('field',key,'before',p_old->>key,'after',p_new->>key) order by key),'[]'::jsonb)
 from unnest(array['start','end','timezone','format','venue','address']) key where p_old->key is distinct from p_new->key
$$;
revoke all on function private.event_changes(jsonb,jsonb) from public,anon,authenticated;
create function private.notify_event_changes() returns trigger language plpgsql security definer set search_path='' as $$
declare changes jsonb;
begin
 changes:=private.event_changes(old.payload,new.payload);
 if jsonb_array_length(changes)>0 then
 insert into private.ticket_mail(registration_id,kind,notice)
 select r.id,'change',jsonb_build_object('title',new.payload->>'title','slug',new.slug,'changes',changes)
 from public.registrations r where r.event_id=new.event_id and r.status='confirmed';
 end if;
 return new;
end $$;
revoke all on function private.notify_event_changes() from public,anon,authenticated;
create trigger notify_event_changes after update of payload on private.event_publications for each row execute function private.notify_event_changes();
create function private.review_event_change(p_id uuid,p_revision integer) returns jsonb language plpgsql security definer set search_path='' as $$
declare e public.events; old jsonb; proposed jsonb; changes jsonb;
begin
 select * into e from public.events where id=p_id;
 if auth.uid() is null or not exists(select 1 from public.organizers where id=e.organizer_id and owner_id=auth.uid()) then raise exception 'Event unavailable'; end if;
 if e.editor_revision<>p_revision then raise exception 'Event changed. Reload'; end if;
 select payload into old from private.event_publications where event_id=p_id;
 proposed:=jsonb_build_object('start',(e.editor_draft->>'start')::timestamp at time zone (e.editor_draft->>'timezone'),'end',(e.editor_draft->>'end')::timestamp at time zone (e.editor_draft->>'timezone'),
 'timezone',e.editor_draft->>'timezone','format',e.editor_draft->>'format','venue',case when e.editor_draft->>'format'='online' then 'Online event' else e.editor_draft->>'venue' end,
 'address',case when e.editor_draft->>'format'='online' then '' else e.editor_draft->>'address' end);
 changes:=case when old is null then '[]'::jsonb else private.event_changes(old,proposed) end;
 return jsonb_build_object('changes',changes,'recipients',(select count(*) from public.registrations where event_id=p_id and status='confirmed'));
end $$;
revoke all on function private.review_event_change(uuid,integer) from public,anon;
grant execute on function private.review_event_change(uuid,integer) to authenticated;
create function public.review_event_change(p_id uuid,p_revision integer) returns jsonb language sql security invoker set search_path='' as $$ select private.review_event_change(p_id,p_revision) $$;
revoke all on function public.review_event_change(uuid,integer) from public,anon;
grant execute on function public.review_event_change(uuid,integer) to authenticated;

create function private.stop_event(p_id uuid,p_revision integer,p_status text) returns text language plpgsql security definer set search_path='' as $$
declare e public.events; snapshot jsonb;
begin
 if p_status not in ('cancelled','postponed') then raise exception 'Invalid status'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_id::text,1));
 select * into e from public.events where id=p_id for update;
 if auth.uid() is null or not exists(select 1 from public.organizers where id=e.organizer_id and owner_id=auth.uid()) then raise exception 'Event unavailable'; end if;
 if e.editor_revision<>p_revision then raise exception 'Event changed. Reload'; end if;
 if e.status=p_status then return e.slug; end if;
 if e.status not in ('published','postponed') then raise exception 'Event cannot change status'; end if;
 if exists(select 1 from public.registrations where event_id=p_id and kind='paid') then raise exception 'Paid cancellation requires refunds'; end if;
 select payload into snapshot from private.event_publications where event_id=p_id;
 update public.events set status=p_status where id=p_id;
 insert into private.ticket_mail(registration_id,kind,notice) select id,p_status,jsonb_build_object('title',snapshot->>'title','slug',e.slug) from public.registrations where event_id=p_id and status='confirmed';
 return e.slug;
end $$;
revoke all on function private.stop_event(uuid,integer,text) from public,anon;
grant execute on function private.stop_event(uuid,integer,text) to authenticated;
create function public.stop_event(p_id uuid,p_revision integer,p_status text) returns text language sql security invoker set search_path='' as $$ select private.stop_event(p_id,p_revision,p_status) $$;
revoke all on function public.stop_event(uuid,integer,text) from public,anon;
grant execute on function public.stop_event(uuid,integer,text) to authenticated;
create or replace function private.event_page(p_slug text) returns jsonb language sql security definer set search_path='' as $$
 select p.payload||jsonb_build_object('slug',p.slug,'status',e.status) from private.event_publications p join public.events e on e.id=p.event_id
 where p.slug=p_slug and e.status in ('published','postponed','cancelled')
$$;
create or replace function private.register_free(p_slug text,p_ticket uuid,p_places integer,p_name text,p_email text,p_request uuid,p_receipt text)
returns uuid language plpgsql security definer set search_path='' as $$
declare e public.events; tt public.ticket_types; email_norm text:=lower(trim(coalesce(p_email,''))); booking uuid;
begin
 select r.id into booking from public.registrations r where r.request_id=p_request and r.email_key=email_norm;
 if booking is not null then
  -- A retry of the same submission: issue a fresh receipt for the same booking.
  update public.registrations set receipt_hash=p_receipt where id=booking;
  return booking;
 end if;
 if p_places is null or p_places not between 1 and 5 or length(trim(coalesce(p_name,''))) not between 1 and 120
  or length(email_norm)>254 or email_norm !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or coalesce(p_receipt,'') !~ '^[0-9a-f]{64}$'
  then raise exception 'REG_INVALID'; end if;
 select ev.* into e from private.event_publications p join public.events ev on ev.id=p.event_id where p.slug=p_slug for share of ev;
 if e.id is null or e.status<>'published' or e.ends_at<=now() then raise exception 'REG_CLOSED'; end if;
 select * into tt from public.ticket_types where id=p_ticket and event_id=e.id;
 if tt.id is null then raise exception 'REG_INVALID'; end if;
 if tt.price_kobo>0 then raise exception 'REG_PAID'; end if;
 if (tt.sales_start is not null and tt.sales_start>now()) or (tt.sales_end is not null and tt.sales_end<=now()) then raise exception 'REG_CLOSED'; end if;
 if exists(select 1 from public.registrations where event_id=e.id and email_key=email_norm and status='confirmed') then raise exception 'REG_DUPLICATE'; end if;
 -- The conditional update takes a row lock, so concurrent bookings for the last
 -- places serialize here and only those that fit succeed.
 update public.ticket_types set issued=issued+p_places where id=tt.id and issued+p_places<=quantity;
 if not found then raise exception 'REG_SOLD_OUT'; end if;
 begin
  insert into public.registrations(event_id,ticket_type_id,full_name,email,email_key,places,request_id,receipt_hash)
  values(e.id,tt.id,trim(p_name),trim(p_email),email_norm,p_places,p_request,p_receipt) returning id into booking;
 exception when unique_violation then
  -- A concurrent booking with the same email or request won; this one rolls back.
  raise exception 'REG_DUPLICATE';
 end;
 return booking;
end; $$;

create or replace function public.claim_ticket_mail() returns jsonb language plpgsql security definer set search_path='' as $$
declare m private.ticket_mail; result jsonb;
begin
 select * into m from private.ticket_mail where sent_at is null and attempts<8 and next_attempt<=now() and expires_at>now() order by created_at for update skip locked limit 1;
 if m.id is null then return null; end if;
 update private.ticket_mail set status='sending',attempts=attempts+1,next_attempt=now()+interval '5 minutes',lease=gen_random_uuid() where id=m.id returning * into m;
 select jsonb_build_object('id',m.id,'lease',m.lease,'token',m.token,'kind',m.kind,'notice',m.notice,'email',r.email,'name',r.full_name,'title',p.payload->>'title',
 'tickets',(select jsonb_agg(jsonb_build_object('id',t.id,'ordinal',t.ordinal,'barcode',t.barcode) order by ordinal) from private.tickets t where t.registration_id=r.id)) into result
 from public.registrations r join private.event_publications p on p.event_id=r.event_id where r.id=m.registration_id;
 if m.payload is null then update private.ticket_mail set payload=result where id=m.id; else result:=m.payload||jsonb_build_object('lease',m.lease); end if;
 return result;
end $$;

commit;
