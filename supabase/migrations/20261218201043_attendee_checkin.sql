begin;
create table private.checkins(
 ticket_id uuid primary key references private.tickets(id),
 event_id uuid not null references public.events(id),
 operator_id uuid not null references auth.users(id),
 request_id uuid not null unique,
 admitted_at timestamptz not null default now()
);
create index checkins_event on private.checkins(event_id);
alter table private.checkins enable row level security;
revoke all on private.checkins from public,anon,authenticated;
create function private.attendee_page(p_event uuid,p_search text default '',p_after uuid default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare e public.events; result jsonb;
begin
 select * into e from public.events where id=p_event;
 if auth.uid() is null or not exists(select 1 from public.organizers where id=e.organizer_id and owner_id=auth.uid()) then raise exception 'Event unavailable';end if;
 if length(coalesce(p_search,''))>120 then raise exception 'Search too long';end if;
 select jsonb_build_object('title',e.title,'status',e.status,
 'bookings',(select count(*) from public.registrations where event_id=p_event and status='confirmed'),
 'places',(select coalesce(sum(places),0) from public.registrations where event_id=p_event and status='confirmed'),
 'attended',(select count(*) from private.checkins where event_id=p_event),
 'matched',(select count(*) from private.tickets t join public.registrations r on r.id=t.registration_id where r.event_id=p_event and (coalesce(p_search,'')='' or position(lower(p_search) in lower(r.full_name||' '||r.email||' '||t.id::text))>0)),
 'rows',coalesce((select jsonb_agg(row order by id) from (
 select t.id,jsonb_build_object('id',t.id,'booking',r.id,'name',r.full_name,'email',r.email,'ticket',tt.name,'ordinal',t.ordinal,'places',r.places,'kind',r.kind,'status',r.status,'registeredAt',r.created_at,'checkedInAt',c.admitted_at) as row
 from private.tickets t join public.registrations r on r.id=t.registration_id join public.ticket_types tt on tt.id=r.ticket_type_id left join private.checkins c on c.ticket_id=t.id
 where r.event_id=p_event and (p_after is null or t.id>p_after) and (coalesce(p_search,'')='' or position(lower(p_search) in lower(r.full_name||' '||r.email||' '||t.id::text))>0)
 order by t.id limit 100
 ) page),'[]'::jsonb)) into result;
 return result;
end $$;
revoke all on function private.attendee_page(uuid,text,uuid) from public,anon;
grant execute on function private.attendee_page(uuid,text,uuid) to authenticated;
create function public.attendee_page(p_event uuid,p_search text default '',p_after uuid default null) returns jsonb language sql security invoker set search_path='' as $$select private.attendee_page(p_event,p_search,p_after)$$;
revoke all on function public.attendee_page(uuid,text,uuid) from public,anon;
grant execute on function public.attendee_page(uuid,text,uuid) to authenticated;
create function private.admit_ticket(p_event uuid,p_ticket uuid,p_barcode text,p_request uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare e public.events; t private.tickets; r public.registrations; c private.checkins;
begin
 select * into e from public.events where id=p_event for share;
 if auth.uid() is null or not exists(select 1 from public.organizers where id=e.organizer_id and owner_id=auth.uid()) then raise exception 'Event unavailable';end if;
 if p_request is null then raise exception 'Invalid request';end if;
 select * into t from private.tickets where id=p_ticket for update;
 if t.id is null or (p_barcode is not null and t.barcode<>p_barcode) then return jsonb_build_object('status','invalid');end if;
 select * into r from public.registrations where id=t.registration_id;
 if r.event_id<>p_event then return jsonb_build_object('status','wrong_event');end if;
 select * into c from private.checkins where ticket_id=t.id;
 -- An uncertain response reuses the original request, even if the event has since closed.
 if c.ticket_id is not null then return jsonb_build_object('status',case when c.request_id=p_request then 'admitted' else 'duplicate' end,'checkedInAt',c.admitted_at,'name',r.full_name);end if;
 if e.status<>'published' or e.ends_at<=now() then return jsonb_build_object('status','closed');end if;
 if r.status<>'confirmed' then return jsonb_build_object('status','inactive');end if;
 if exists(select 1 from private.checkins where request_id=p_request) then raise exception 'Request already used';end if;
 insert into private.checkins(ticket_id,event_id,operator_id,request_id) values(t.id,p_event,auth.uid(),p_request) returning * into c;
 return jsonb_build_object('status','admitted','checkedInAt',c.admitted_at,'name',r.full_name);
end $$;
revoke all on function private.admit_ticket(uuid,uuid,text,uuid) from public,anon;
grant execute on function private.admit_ticket(uuid,uuid,text,uuid) to authenticated;
create function public.admit_ticket(p_event uuid,p_ticket uuid,p_barcode text,p_request uuid) returns jsonb language sql security invoker set search_path='' as $$select private.admit_ticket(p_event,p_ticket,p_barcode,p_request)$$;
revoke all on function public.admit_ticket(uuid,uuid,text,uuid) from public,anon;
grant execute on function public.admit_ticket(uuid,uuid,text,uuid) to authenticated;
commit;
