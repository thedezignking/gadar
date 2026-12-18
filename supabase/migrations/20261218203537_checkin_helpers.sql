begin;
create table private.checkin_helpers(
 id uuid primary key default gen_random_uuid(),event_id uuid not null references public.events(id),
 email_key text not null check(length(email_key)<=254 and email_key ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
 user_id uuid references auth.users(id),status text not null default 'pending' check(status in ('pending','accepted','revoked')),
 invited_at timestamptz not null default now(),expires_at timestamptz not null default now()+interval '7 days',accepted_at timestamptz,
 version integer not null default 1,attempts integer not null default 0,next_attempt timestamptz not null default now(),lease uuid,sent_at timestamptz,provider_id text,payload jsonb,
 unique(event_id,email_key)
);
create index checkin_helpers_user on private.checkin_helpers(user_id,event_id) where status='accepted';
alter table private.checkin_helpers enable row level security;
revoke all on private.checkin_helpers from public,anon,authenticated;
create function private.manage_helpers(p_event uuid,p_email text,p_revoke uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare e public.events; h private.checkin_helpers; address text:=lower(trim(p_email));
begin
 select * into e from public.events where id=p_event;
 if auth.uid() is null or not exists(select 1 from public.organizers where id=e.organizer_id and owner_id=auth.uid()) then raise exception 'Event unavailable';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_event::text,45));
 if p_revoke is not null then update private.checkin_helpers set status='revoked' where id=p_revoke and event_id=p_event;
 elsif p_email is not null then
 if e.status<>'published' or e.ends_at<=now() then raise exception 'Invite helpers for a current published event';end if;
 if address is null or length(address)>254 or address !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Invalid email';end if;
 if exists(select 1 from auth.users where id=auth.uid() and lower(email)=address) then raise exception 'You already own this event';end if;
 select * into h from private.checkin_helpers where event_id=p_event and email_key=address for update;
 if h.id is null then
 if (select count(*) from private.checkin_helpers where event_id=p_event)>=50 then raise exception 'Helper limit reached';end if;
 insert into private.checkin_helpers(event_id,email_key) values(p_event,address);
 elsif h.status='revoked' or (h.status='pending' and h.expires_at<=now()) or (h.status='pending' and h.invited_at<now()-interval '5 minutes') then
 update private.checkin_helpers set status='pending',user_id=null,invited_at=now(),expires_at=now()+interval '7 days',accepted_at=null,version=version+1,attempts=0,next_attempt=now(),lease=null,sent_at=null,provider_id=null,payload=null where id=h.id;
 end if;
 end if;
 return (select coalesce(jsonb_agg(jsonb_build_object('id',id,'email',email_key,'status',case when status='pending' and expires_at<=now() then 'expired' else status end,'expiresAt',expires_at,'sent',sent_at is not null) order by invited_at desc),'[]'::jsonb) from private.checkin_helpers where event_id=p_event);
end$$;
create function public.manage_helpers(p_event uuid,p_email text default null,p_revoke uuid default null) returns jsonb language sql security invoker set search_path='' as $$select private.manage_helpers(p_event,p_email,p_revoke)$$;
revoke all on function private.manage_helpers(uuid,text,uuid),public.manage_helpers(uuid,text,uuid) from public,anon;
grant execute on function private.manage_helpers(uuid,text,uuid),public.manage_helpers(uuid,text,uuid) to authenticated;

create function private.my_checkin_events(p_accept uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare address text;h private.checkin_helpers;
begin
 select lower(email) into address from auth.users where id=auth.uid() and email_confirmed_at is not null;
 if auth.uid() is null or address is null then raise exception 'Verify your email before accepting';end if;
 if p_accept is not null then
 select * into h from private.checkin_helpers where id=p_accept for update;
 if h.id is null or h.email_key<>address or h.status='revoked' or (h.status='pending' and h.expires_at<=now()) then raise exception 'Invitation unavailable';end if;
 if h.status='accepted' and h.user_id<>auth.uid() then raise exception 'Invitation unavailable';end if;
 update private.checkin_helpers set status='accepted',user_id=auth.uid(),accepted_at=coalesce(accepted_at,now()) where id=h.id;
 end if;
 return (select coalesce(jsonb_agg(jsonb_build_object('id',inv.id,'event',e.id,'title',e.title,'eventStatus',e.status,'status',inv.status,'expiresAt',inv.expires_at) order by inv.invited_at desc),'[]'::jsonb) from private.checkin_helpers inv join public.events e on e.id=inv.event_id
 where (inv.email_key=address and inv.status='pending' and inv.expires_at>now()) or (inv.user_id=auth.uid() and inv.status='accepted'));
end$$;
create function public.my_checkin_events(p_accept uuid default null) returns jsonb language sql security invoker set search_path='' as $$select private.my_checkin_events(p_accept)$$;
revoke all on function private.my_checkin_events(uuid),public.my_checkin_events(uuid) from public,anon;
grant execute on function private.my_checkin_events(uuid),public.my_checkin_events(uuid) to authenticated;

-- Hold the assignment row during lookup/admission. A completed revocation wins on the next operation.
create function private.lock_checkin_access(p_event uuid) returns void language plpgsql security definer set search_path='' as $$
declare h uuid;
begin
 if auth.uid() is null then raise exception 'Event unavailable';end if;
 if exists(select 1 from public.events e join public.organizers o on o.id=e.organizer_id where e.id=p_event and o.owner_id=auth.uid()) then return;end if;
 select id into h from private.checkin_helpers where event_id=p_event and user_id=auth.uid() and status='accepted' for share;
 if h is null then raise exception 'Event unavailable';end if;
end$$;
revoke all on function private.lock_checkin_access(uuid) from public,anon,authenticated;
create function private.door_attendees(p_event uuid,p_search text,p_after uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare e public.events;
begin
 perform private.lock_checkin_access(p_event);
 select * into e from public.events where id=p_event;
 if length(coalesce(p_search,''))>120 then raise exception 'Search too long';end if;
 return jsonb_build_object('title',e.title,'status',e.status,'attended',(select count(*) from private.checkins where event_id=p_event),
 'matched',(select count(*) from private.tickets t join public.registrations r on r.id=t.registration_id where r.event_id=p_event and length(trim(p_search))>=2 and position(lower(trim(p_search)) in lower(r.full_name||' '||r.email||' '||t.id::text))>0),
 'rows',coalesce((select jsonb_agg(item order by id) from(select t.id,jsonb_build_object('id',t.id,'name',r.full_name,'email',r.email,'ticket',tt.name,'ordinal',t.ordinal,'places',r.places,'status',r.status,'checkedInAt',c.admitted_at) as item
 from private.tickets t join public.registrations r on r.id=t.registration_id join public.ticket_types tt on tt.id=r.ticket_type_id left join private.checkins c on c.ticket_id=t.id
 where r.event_id=p_event and length(trim(p_search))>=2 and position(lower(trim(p_search)) in lower(r.full_name||' '||r.email||' '||t.id::text))>0 and(p_after is null or t.id>p_after) order by t.id limit 25) page),'[]'::jsonb));
end$$;
create function public.door_attendees(p_event uuid,p_search text default '',p_after uuid default null) returns jsonb language sql security invoker set search_path='' as $$select private.door_attendees(p_event,p_search,p_after)$$;
revoke all on function private.door_attendees(uuid,text,uuid),public.door_attendees(uuid,text,uuid) from public,anon;
grant execute on function private.door_attendees(uuid,text,uuid),public.door_attendees(uuid,text,uuid) to authenticated;
create or replace function private.admit_ticket(p_event uuid,p_ticket uuid,p_barcode text,p_request uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare e public.events; t private.tickets; r public.registrations; c private.checkins;
begin
 select * into e from public.events where id=p_event for share;
 perform private.lock_checkin_access(p_event);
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

create function public.claim_helper_mail() returns jsonb language plpgsql security definer set search_path='' as $$
declare h private.checkin_helpers;result jsonb;
begin
 select * into h from private.checkin_helpers where status='pending' and exists(select 1 from public.events e where e.id=event_id and e.status='published' and e.ends_at>now()) and expires_at>now() and sent_at is null and attempts<8 and next_attempt<=now() order by invited_at for update skip locked limit 1;
 if h.id is null then return null;end if;
 update private.checkin_helpers set attempts=attempts+1,next_attempt=now()+interval '5 minutes',lease=gen_random_uuid() where id=h.id returning * into h;
 if h.payload is null then
 result:=jsonb_build_object('id',h.id,'version',h.version,'email',h.email_key,'title',(select title from public.events where id=h.event_id));
 update private.checkin_helpers set payload=result where id=h.id;
 else result:=h.payload;end if;
 return result||jsonb_build_object('lease',h.lease);
end$$;
create function public.finish_helper_mail(p_id uuid,p_version integer,p_lease uuid,p_provider text) returns void language sql security definer set search_path='' as $$
 update private.checkin_helpers set sent_at=case when p_provider is not null then now() end,provider_id=p_provider where id=p_id and version=p_version and lease=p_lease and status='pending' and sent_at is null
$$;
revoke all on function public.claim_helper_mail(),public.finish_helper_mail(uuid,integer,uuid,text) from public,anon,authenticated;
grant execute on function public.claim_helper_mail(),public.finish_helper_mail(uuid,integer,uuid,text) to service_role;
commit;
