begin;
alter table public.events add column editor_draft jsonb, add column editor_revision integer not null default 0;
grant insert(id,editor_draft,editor_revision),update(editor_draft,editor_revision) on public.events to authenticated;
create function public.save_event_draft(p_draft jsonb,p_revision integer)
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
 if existing.id is not null and (existing.status<>'draft' or existing.organizer_id<>owner or existing.editor_revision<>p_revision) then raise exception 'Draft changed. Reload before editing.'; end if;
 if existing.id is null and p_revision<>0 then raise exception 'Draft no longer exists'; end if;
 rev:=p_revision+1;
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
revoke all on function public.save_event_draft(jsonb,integer) from public,anon;
grant execute on function public.save_event_draft(jsonb,integer) to authenticated;
commit;
