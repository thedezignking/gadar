begin;
-- C 6a/6b · Free guest registration with server-enforced capacity.
-- Decisions (17 Dec 2026): up to 5 places per booking; one confirmed booking
-- per email per event; receipts open with a secret token, never an account.

-- Issued places per ticket type. The check keeps the allocation within quantity
-- even if a later edit tries to shrink it.
alter table public.ticket_types add column issued integer not null default 0;
alter table public.ticket_types add constraint issued_within_quantity check(issued>=0 and issued<=quantity);

create table public.registrations(
 id uuid primary key default gen_random_uuid(),
 event_id uuid not null references public.events(id),
 ticket_type_id uuid not null references public.ticket_types(id),
 full_name text not null check(length(trim(full_name)) between 1 and 120),
 email text not null check(length(email)<=254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
 email_key text not null,
 places integer not null check(places between 1 and 5),
 kind text not null default 'free' check(kind in ('free','paid')),
 status text not null default 'confirmed' check(status in ('confirmed','cancelled')),
 -- Retries with the same request reuse the booking instead of taking more places.
 request_id uuid not null unique,
 -- SHA-256 of the receipt token. The token itself is never stored.
 receipt_hash text not null check(receipt_hash ~ '^[0-9a-f]{64}$'),
 created_at timestamptz not null default now()
);
create unique index one_booking_per_email on public.registrations(event_id,email_key) where status='confirmed';
create index registrations_event on public.registrations(event_id,created_at desc);
alter table public.registrations enable row level security;
revoke all on public.registrations from public,anon,authenticated;
-- Owners read their events' registrations, without receipt secrets.
grant select(id,event_id,ticket_type_id,full_name,email,places,kind,status,created_at) on public.registrations to authenticated;
create policy owner_registrations on public.registrations for select to authenticated
using(event_id in (select id from public.events where organizer_id in (select id from public.organizers)));

-- Re-key published ticket types to the editor's ticket ids so later publishes
-- can sync them in place. No registrations exist before this migration.
do $$
declare e record; t jsonb; x jsonb; tid uuid; list jsonb;
begin
 for e in select ev.id,ev.editor_draft,ev.timezone,p.payload from public.events ev join private.event_publications p on p.event_id=ev.id loop
  delete from public.ticket_types where event_id=e.id;
  list:='[]'::jsonb;
  for t in select * from jsonb_array_elements(e.payload->'tickets') loop
   x:=null;
   select y into x from jsonb_array_elements(e.editor_draft->'tickets') y
    where y->>'name'=t->>'name' and y->>'id' ~ '^[0-9a-f-]{36}$'
     and not list @> jsonb_build_array(jsonb_build_object('id',y->>'id')) limit 1;
   tid:=coalesce((x->>'id')::uuid,gen_random_uuid());
   insert into public.ticket_types(id,event_id,name,description,price_kobo,quantity,sales_start,sales_end)
   values(tid,e.id,t->>'name',t->>'description',0,(t->>'quantity')::integer,
    nullif(x->>'start','')::timestamp at time zone e.timezone,nullif(x->>'end','')::timestamp at time zone e.timezone);
   list:=list||jsonb_build_array(jsonb_build_object('id',tid,'name',t->>'name','description',t->>'description','quantity',(t->>'quantity')::integer,'price',0,
    'start',nullif(x->>'start','')::timestamp at time zone e.timezone,'end',nullif(x->>'end','')::timestamp at time zone e.timezone));
  end loop;
  update private.event_publications set payload=jsonb_set(payload,'{tickets}',list) where event_id=e.id;
 end loop;
end $$;

-- Publishing now syncs bookable ticket types with the published tickets and
-- includes ticket ids and sales windows in the public snapshot.
create or replace function private.publish_event(p_id uuid,p_revision integer,p_artwork text)
returns text language plpgsql security definer set search_path='' as $$
declare e public.events; d jsonb; t jsonb; stamp timestamptz; finish timestamptz;
 host text; payload jsonb; event_slug text; ids uuid[]:='{}'; tid uuid;
begin
 if auth.uid() is null then raise exception 'Sign in to publish'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_id::text,1));
 select * into e from public.events where id=p_id for update;
 if e.id is null or not exists(select 1 from public.organizers where id=e.organizer_id and owner_id=auth.uid()) then raise exception 'Event unavailable'; end if;
 if e.status not in ('draft','published') then raise exception 'This event cannot be published'; end if;
 if e.editor_revision<>p_revision then raise exception 'Event changed. Reload before publishing'; end if;
 if e.status='published' and e.published_revision=p_revision then return e.slug; end if;
 d:=e.editor_draft;
 if d is null or length(trim(coalesce(d->>'title','')))=0 or length(trim(coalesce(d->>'description','')))=0 or
 not exists(select 1 from public.categories where name=d->>'category') then raise exception 'Complete event details'; end if;
 if d->>'timezone' not in ('Africa/Lagos','UTC') or coalesce(d->>'start','')='' or coalesce(d->>'end','')='' then raise exception 'Check schedule'; end if;
 stamp:=(d->>'start')::timestamp at time zone (d->>'timezone');
 finish:=(d->>'end')::timestamp at time zone (d->>'timezone');
 if stamp<=now() or finish<=stamp then raise exception 'Choose a future, valid schedule'; end if;
 if (d->>'format'='in_person' and (length(trim(coalesce(d->>'venue','')))=0 or length(trim(coalesce(d->>'address','')))=0))
 or (d->>'format'='online' and length(trim(coalesce(d->>'onlineInfo','')))=0)
 or d->>'format' not in ('in_person','online') then raise exception 'Complete location'; end if;
 if d->>'visibility' not in ('public','unlisted') then raise exception 'Choose visibility'; end if;
 if coalesce(d->>'artworkPath','')='' or split_part(d->>'artworkPath','/',1)<>auth.uid()::text
 or not exists(select 1 from storage.objects where bucket_id='gadar-artwork' and name=d->>'artworkPath') then raise exception 'Upload event artwork'; end if;
 if p_artwork is null or split_part(p_artwork,'/',1)<>p_id::text or not exists(select 1 from storage.objects where bucket_id='gadar-public' and name=p_artwork) then raise exception 'Public artwork unavailable'; end if;
 if jsonb_typeof(d->'tickets')<>'array' or jsonb_array_length(d->'tickets')<1 then raise exception 'Add tickets'; end if;
 for t in select * from jsonb_array_elements(d->'tickets') loop
 if coalesce((t->>'paid')::boolean,true) then raise exception 'Paid sales are not enabled'; end if;
 if coalesce(t->>'id','') !~ '^[0-9a-f-]{36}$' or length(trim(coalesce(t->>'name','')))=0 or coalesce((t->>'quantity')::integer,0)<1 then raise exception 'Check ticket details'; end if;
 if nullif(t->>'start','') is not null and nullif(t->>'end','') is not null and t->>'end'<=t->>'start' then raise exception 'Check ticket sales window'; end if;
 if nullif(t->>'end','') is not null and t->>'end'>d->>'end' then raise exception 'Ticket sales end after event'; end if;
 tid:=(t->>'id')::uuid;
 if tid=any(ids) then raise exception 'Check ticket details'; end if;
 ids:=ids||tid;
 if exists(select 1 from public.ticket_types where id=tid and event_id<>p_id) then raise exception 'Check ticket details'; end if;
 if exists(select 1 from public.ticket_types where id=tid and issued>(t->>'quantity')::integer) then raise exception 'Ticket quantity is below places already registered'; end if;
 end loop;
 if exists(select 1 from public.ticket_types where event_id=p_id and not id=any(ids) and issued>0) then raise exception 'A ticket type with registrations cannot be removed'; end if;
 delete from public.ticket_types where event_id=p_id and not id=any(ids);
 for t in select * from jsonb_array_elements(d->'tickets') loop
 insert into public.ticket_types(id,event_id,name,description,price_kobo,quantity,sales_start,sales_end)
 values((t->>'id')::uuid,p_id,trim(t->>'name'),t->>'description',0,(t->>'quantity')::integer,
  nullif(t->>'start','')::timestamp at time zone (d->>'timezone'),nullif(t->>'end','')::timestamp at time zone (d->>'timezone'))
 on conflict(id) do update set name=excluded.name,description=excluded.description,quantity=excluded.quantity,
  sales_start=excluded.sales_start,sales_end=excluded.sales_end;
 end loop;
 select name into host from public.organizers where id=e.organizer_id;
 event_slug:=coalesce(e.slug,'event-'||p_id::text);
 -- onlineInfo, private artwork path, account identity and editor JSON are excluded.
 payload:=jsonb_build_object('id',p_id,'title',d->>'title','description',d->>'description','category',d->>'category',
 'start',stamp,'end',finish,'timezone',d->>'timezone','format',d->>'format','venue',case when d->>'format'='online' then 'Online event' else d->>'venue' end,
 'address',case when d->>'format'='online' then '' else d->>'address' end,'visibility',d->>'visibility','host',host,'artwork',p_artwork,
 'artworkFit',d->>'artworkFit','tickets',(select jsonb_agg(jsonb_build_object('id',x->>'id','name',x->>'name','description',x->>'description','quantity',(x->>'quantity')::integer,'price',0,
  'start',nullif(x->>'start','')::timestamp at time zone (d->>'timezone'),'end',nullif(x->>'end','')::timestamp at time zone (d->>'timezone'))) from jsonb_array_elements(d->'tickets') x));
 insert into private.event_publications(event_id,slug,payload) values(p_id,event_slug,payload)
 on conflict(event_id) do update set payload=excluded.payload;
 update public.events set status='published',slug=event_slug,published_revision=p_revision,
 title=d->>'title',description=d->>'description',category=d->>'category',format=d->>'format',
 location=case when d->>'format'='online' then 'Online' else d->>'venue' end,
 starts_at=stamp,ends_at=finish,timezone=d->>'timezone',visibility=d->>'visibility',artwork_path=d->>'artworkPath' where id=p_id;
 return event_slug;
end; $$;

-- Live availability for an event page. Remaining places are public; who booked is not.
create function private.ticket_availability(p_slug text) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',t.id,'remaining',t.quantity-t.issued,
  'onSale',(t.sales_start is null or t.sales_start<=now()) and (t.sales_end is null or t.sales_end>now()) and e.ends_at>now())),'[]'::jsonb)
 from private.event_publications p join public.events e on e.id=p.event_id join public.ticket_types t on t.event_id=e.id
 where p.slug=p_slug and e.status='published'
$$;

create function private.register_free(p_slug text,p_ticket uuid,p_places integer,p_name text,p_email text,p_request uuid,p_receipt text)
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
 select ev.* into e from private.event_publications p join public.events ev on ev.id=p.event_id where p.slug=p_slug;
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

create function private.booking_receipt(p_id uuid,p_receipt text) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',r.id,'fullName',r.full_name,'email',r.email,'places',r.places,'status',r.status,
  'createdAt',r.created_at,'ticket',t.name,'event',p.payload-'tickets'-'description'||jsonb_build_object('slug',p.slug,'status',e.status))
 from public.registrations r join public.ticket_types t on t.id=r.ticket_type_id
 join public.events e on e.id=r.event_id join private.event_publications p on p.event_id=e.id
 where r.id=p_id and r.receipt_hash=p_receipt
$$;

-- Discovery also reports when every place has been taken.
create or replace function private.discover_events() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(item order by item->>'start'),'[]'::jsonb) from (
  select p.payload||jsonb_build_object('slug',p.slug,'publishedAt',p.published_at,
   'soldOut',not exists(select 1 from public.ticket_types t where t.event_id=e.id and t.issued<t.quantity)) as item
  from private.event_publications p
  join public.events e on e.id=p.event_id
  where e.status='published'
   and p.payload->>'visibility'='public'
   and (p.payload->>'end')::timestamptz>now()
  order by (p.payload->>'start')::timestamptz
  limit 500
 ) listed
$$;

revoke all on function private.ticket_availability(text),private.register_free(text,uuid,integer,text,text,uuid,text),private.booking_receipt(uuid,text) from public;
grant execute on function private.ticket_availability(text),private.register_free(text,uuid,integer,text,text,uuid,text),private.booking_receipt(uuid,text) to anon,authenticated;
create function public.ticket_availability(p_slug text) returns jsonb
language sql stable security invoker set search_path='' as $$ select private.ticket_availability(p_slug) $$;
create function public.register_free(p_slug text,p_ticket uuid,p_places integer,p_name text,p_email text,p_request uuid,p_receipt text) returns uuid
language sql security invoker set search_path='' as $$ select private.register_free(p_slug,p_ticket,p_places,p_name,p_email,p_request,p_receipt) $$;
create function public.booking_receipt(p_id uuid,p_receipt text) returns jsonb
language sql stable security invoker set search_path='' as $$ select private.booking_receipt(p_id,p_receipt) $$;
revoke all on function public.ticket_availability(text),public.register_free(text,uuid,integer,text,text,uuid,text),public.booking_receipt(uuid,text) from public;
grant execute on function public.ticket_availability(text),public.register_free(text,uuid,integer,text,text,uuid,text),public.booking_receipt(uuid,text) to anon,authenticated;
commit;
