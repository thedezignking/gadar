begin;
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon,authenticated;
alter table public.events add column published_revision integer not null default 0;
-- Private editor rows are owner-only. Public pages use the explicit snapshot below.
drop policy visible_events on public.events;
revoke select on public.events,public.ticket_types from anon;
create policy stage_published on public.events for update to authenticated
using(status='published' and organizer_id in (select id from public.organizers))
with check(status='published' and organizer_id in (select id from public.organizers));
create table private.event_publications(
 event_id uuid primary key references public.events(id),
 slug text unique not null,
 payload jsonb not null,
 published_at timestamptz not null default now()
);
alter table private.event_publications enable row level security;
revoke all on private.event_publications from public,anon,authenticated;

insert into storage.buckets(id,name,public,allowed_mime_types)
values('gadar-public','gadar-public',true,array['image/jpeg','image/png','image/webp']);
create policy own_public_art on storage.objects to authenticated
using(bucket_id='gadar-public' and (storage.foldername(name))[1] in (select id::text from public.events where organizer_id in (select id from public.organizers)))
with check(bucket_id='gadar-public' and (storage.foldername(name))[1] in (select id::text from public.events where organizer_id in (select id from public.organizers)));

create or replace function public.save_event_draft(p_draft jsonb,p_revision integer)
returns integer language plpgsql security invoker set search_path='' as $$
declare
 v_event_id uuid := (p_draft->>'id')::uuid;
 owner uuid; existing public.events; rev integer; ticket jsonb;
begin
 if auth.uid() is null then raise exception 'Sign in to continue'; end if;
 select id into owner from public.organizers where owner_id=auth.uid();
 if owner is null then raise exception 'Complete your organizer profile first'; end if;
 if p_revision<0 or jsonb_typeof(p_draft->'tickets')<>'array' or jsonb_array_length(p_draft->'tickets')>30 then raise exception 'Invalid draft'; end if;
 if nullif(p_draft->>'artworkPath','') is not null and split_part(p_draft->>'artworkPath','/',1)<>auth.uid()::text then raise exception 'Invalid artwork owner'; end if;
 perform pg_advisory_xact_lock(hashtextextended(v_event_id::text,1));
 select * into existing from public.events where id=v_event_id;
 if existing.id is not null and (existing.status not in ('draft','published') or existing.organizer_id<>owner or existing.editor_revision<>p_revision) then raise exception 'Draft changed. Reload before editing.'; end if;
 if existing.id is null and p_revision<>0 then raise exception 'Draft no longer exists'; end if;
 rev:=p_revision+1;
 if existing.status='published' then
 update public.events set editor_draft=p_draft,editor_revision=rev where id=v_event_id and organizer_id=owner;
 return rev;
 end if;
 if existing.id is null then
 insert into public.events(id,organizer_id,title,editor_draft,editor_revision) values(v_event_id,owner,nullif(trim(p_draft->>'title'),''),p_draft,rev);
 end if;
 update public.events set title=nullif(trim(p_draft->>'title'),''),
 description=p_draft->>'description',category=nullif(p_draft->>'category',''),format=p_draft->>'format',
 location=case when p_draft->>'format'='online' then 'Online' else nullif(p_draft->>'venue','') end,
 starts_at=case when nullif(p_draft->>'start','') is not null and p_draft->>'end'>p_draft->>'start' then (p_draft->>'start')::timestamp at time zone (p_draft->>'timezone') else null end,
 ends_at=case when nullif(p_draft->>'start','') is not null and p_draft->>'end'>p_draft->>'start' then (p_draft->>'end')::timestamp at time zone (p_draft->>'timezone') else null end,
 timezone=p_draft->>'timezone',visibility=p_draft->>'visibility',fee_payer=nullif(p_draft->>'feePayer',''),
 artwork_path=nullif(p_draft->>'artworkPath',''),editor_draft=p_draft,editor_revision=rev
 where id=v_event_id and status='draft' and organizer_id=owner;
 -- Only unsold draft types exist at this milestone. All changes roll back together.
 delete from public.ticket_types where public.ticket_types.event_id=v_event_id;
 for ticket in select * from jsonb_array_elements(p_draft->'tickets') loop
 insert into public.ticket_types(event_id,name,description,price_kobo,quantity,sales_start,sales_end)
 values(v_event_id,trim(ticket->>'name'),ticket->>'description',
 case when (ticket->>'paid')::boolean then ((ticket->>'price')::numeric*100)::bigint else 0 end,
 (ticket->>'quantity')::integer, nullif(ticket->>'start','')::timestamp at time zone (p_draft->>'timezone'), nullif(ticket->>'end','')::timestamp at time zone (p_draft->>'timezone'));
 end loop;
 return rev;
end;
$$;

-- A public wrapper exposes only this operation. Privilege elevation is confined
-- to this non-exposed helper, whose owner, status and version checks are explicit.
create function private.publish_event(p_id uuid,p_revision integer,p_artwork text)
returns text language plpgsql security definer set search_path='' as $$
declare e public.events; d jsonb; t jsonb; stamp timestamptz; finish timestamptz;
 host text; payload jsonb; event_slug text;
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
 if length(trim(coalesce(t->>'name','')))=0 or coalesce((t->>'quantity')::integer,0)<1 then raise exception 'Check ticket details'; end if;
 if nullif(t->>'start','') is not null and nullif(t->>'end','') is not null and t->>'end'<=t->>'start' then raise exception 'Check ticket sales window'; end if;
 if nullif(t->>'end','') is not null and t->>'end'>d->>'end' then raise exception 'Ticket sales end after event'; end if;
 end loop;
 select name into host from public.organizers where id=e.organizer_id;
 event_slug:=coalesce(e.slug,'event-'||p_id::text);
 -- onlineInfo, private artwork path, account identity and editor JSON are excluded.
 payload:=jsonb_build_object('id',p_id,'title',d->>'title','description',d->>'description','category',d->>'category',
 'start',stamp,'end',finish,'timezone',d->>'timezone','format',d->>'format','venue',case when d->>'format'='online' then 'Online event' else d->>'venue' end,
 'address',case when d->>'format'='online' then '' else d->>'address' end,'visibility',d->>'visibility','host',host,'artwork',p_artwork,
 'artworkFit',d->>'artworkFit','tickets',(select jsonb_agg(jsonb_build_object('name',x->>'name','description',x->>'description','quantity',(x->>'quantity')::integer,'price',0)) from jsonb_array_elements(d->'tickets') x));
 insert into private.event_publications(event_id,slug,payload) values(p_id,event_slug,payload)
 on conflict(event_id) do update set payload=excluded.payload;
 update public.events set status='published',slug=event_slug,published_revision=p_revision,
 title=d->>'title',description=d->>'description',category=d->>'category',format=d->>'format',
 location=case when d->>'format'='online' then 'Online' else d->>'venue' end,
 starts_at=stamp,ends_at=finish,timezone=d->>'timezone',visibility=d->>'visibility',artwork_path=d->>'artworkPath' where id=p_id;
 return event_slug;
end; $$;
revoke all on function private.publish_event(uuid,integer,text) from public,anon,authenticated;
grant execute on function private.publish_event(uuid,integer,text) to authenticated;
create function public.publish_event(p_id uuid,p_revision integer,p_artwork text) returns text
language sql security invoker set search_path='' as $$ select private.publish_event(p_id,p_revision,p_artwork) $$;
revoke all on function public.publish_event(uuid,integer,text) from public,anon;
grant execute on function public.publish_event(uuid,integer,text) to authenticated;

create function private.event_page(p_slug text) returns jsonb
language sql security definer set search_path='' as $$
 select p.payload||jsonb_build_object('slug',p.slug) from private.event_publications p
 join public.events e on e.id=p.event_id
 where p.slug=p_slug and e.status='published'
$$;
revoke all on function private.event_page(text) from public;
grant execute on function private.event_page(text) to anon,authenticated;
create function public.event_page(p_slug text) returns jsonb
language sql security invoker set search_path='' as $$ select private.event_page(p_slug) $$;
revoke all on function public.event_page(text) from public;
grant execute on function public.event_page(text) to anon,authenticated;
commit;
