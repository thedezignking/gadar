begin;
-- Discovery reads the same public snapshot as event_page(), never the editor
-- tables. Only published, public events that have not yet ended are listed;
-- unlisted events remain reachable by direct link alone.
create function private.discover_events() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(item order by item->>'start'),'[]'::jsonb) from (
  select p.payload||jsonb_build_object('slug',p.slug,'publishedAt',p.published_at) as item
  from private.event_publications p
  join public.events e on e.id=p.event_id
  where e.status='published'
   and p.payload->>'visibility'='public'
   and (p.payload->>'end')::timestamptz>now()
  order by (p.payload->>'start')::timestamptz
  limit 500
 ) listed
$$;
revoke all on function private.discover_events() from public;
grant execute on function private.discover_events() to anon,authenticated;
create function public.discover_events() returns jsonb
language sql stable security invoker set search_path='' as $$ select private.discover_events() $$;
revoke all on function public.discover_events() from public;
grant execute on function public.discover_events() to anon,authenticated;
commit;
