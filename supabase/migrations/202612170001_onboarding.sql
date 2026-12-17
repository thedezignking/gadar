begin;
-- The caller's permissions and row policies apply throughout this transaction.
create function public.complete_onboarding(p_full_name text,p_name text,p_bio text default null,p_logo_path text default null)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  caller uuid := auth.uid();
  organizer uuid;
begin
  if caller is null then raise exception 'Sign in to continue'; end if;
  if length(trim(p_full_name)) not between 1 and 160 or p_full_name is null
    or length(trim(p_name)) not between 1 and 160 or p_name is null
    or length(coalesce(p_bio,'')) > 500 then
    raise exception 'Invalid organizer details';
  end if;
  if p_logo_path is not null and split_part(p_logo_path,'/',1) <> caller::text then
    raise exception 'Invalid artwork owner';
  end if;
  -- Serialize repeat submissions by this user, including submissions from another tab.
  perform pg_advisory_xact_lock(hashtextextended(caller::text,0));
  select id into organizer from public.organizers where owner_id=caller;
  if organizer is not null then
    insert into public.organizer_members(organizer_id,user_id) values(organizer,caller) on conflict do nothing;
    return organizer;
  end if;
  insert into public.profiles(id,full_name) values(caller,trim(p_full_name))
    on conflict(id) do update set full_name=excluded.full_name;
  insert into public.organizers(owner_id,name,bio,logo_path)
    values(caller,trim(p_name),nullif(trim(p_bio),''),p_logo_path) returning id into organizer;
  insert into public.organizer_members(organizer_id,user_id) values(organizer,caller);
  return organizer;
end;
$$;
revoke all on function public.complete_onboarding(text,text,text,text) from public,anon;
grant execute on function public.complete_onboarding(text,text,text,text) to authenticated;
commit;
