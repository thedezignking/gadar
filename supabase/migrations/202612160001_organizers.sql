-- Gadar B1. Run on a new Supabase project. No service role needed by the website.
begin;
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text check (length(trim(full_name)) between 1 and 160),
  created_at timestamptz not null default now()
);
create table public.organizers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles(id) on delete restrict,
  name text not null check(length(trim(name)) between 1 and 160),
  bio text, logo_path text, website text,
  unique (id,owner_id)
);
-- Only the actual owner can be a member in V1. Check-in helpers come later.
create table public.organizer_members (
  organizer_id uuid not null,
  user_id uuid not null,
  role text not null default 'owner' check(role='owner'),
  primary key (organizer_id,user_id),
  foreign key(organizer_id,user_id) references public.organizers(id,owner_id) on delete cascade
);
create index member_user on public.organizer_members(user_id);
create table public.categories (
  name text primary key
);
insert into public.categories values ('Music'),('Technology'),('Business'),('Arts & culture'),('Food & drink'),('Sports'),('Education'),('Faith'),('Community'),('Nightlife');
create table public.events (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.organizers(id),
  slug text unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text, description text, artwork_path text,
  category text references public.categories(name),
  format text check(format in ('online','in_person')),
  location text, starts_at timestamptz, ends_at timestamptz,
  timezone text not null default 'Africa/Lagos',
  visibility text not null default 'public' check(visibility in ('public','unlisted')),
  status text not null default 'draft' check(status in ('draft','published','postponed','cancelled','ended')),
  fee_payer text check(fee_payer in ('organizer','attendee')),
  featured boolean not null default false,
  created_at timestamptz default now() not null,
  check(ends_at > starts_at),
  check(status='draft' or (slug is not null and title is not null and category is not null and description is not null and artwork_path is not null and format is not null and starts_at is not null and ends_at is not null and location is not null))
);
create index events_owner on public.events(organizer_id);
create index events_discovery on public.events(category,starts_at) where status='published' and visibility='public';
create table public.ticket_types (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null check(length(trim(name))>0), description text,
  price_kobo bigint not null check(price_kobo>=0), currency text not null default 'NGN' check(currency='NGN'),
  quantity integer not null check(quantity>0),
  sales_start timestamptz, sales_end timestamptz, check(sales_start<sales_end)
);
create index ticket_event on public.ticket_types(event_id);

alter table public.profiles enable row level security;
alter table public.organizers enable row level security;
alter table public.organizer_members enable row level security;
alter table public.categories enable row level security;
alter table public.events enable row level security;
alter table public.ticket_types enable row level security;
revoke all on public.profiles, public.organizers, public.organizer_members, public.categories, public.events, public.ticket_types from public,anon,authenticated;
grant select on public.categories,public.events,public.ticket_types to anon,authenticated;
grant select,insert on public.profiles,public.organizers,public.organizer_members to authenticated;
grant update(full_name) on public.profiles to authenticated;
grant update(name,bio,logo_path,website) on public.organizers to authenticated;
grant delete on public.events to authenticated;
-- Publication and manual featuring are reserved until the B5/B6 validation path exists.
grant insert(organizer_id,slug,title,description,artwork_path,category,format,location,starts_at,ends_at,timezone,visibility,fee_payer),
update(slug,title,description,artwork_path,category,format,location,starts_at,ends_at,timezone,visibility,fee_payer) on public.events to authenticated;
grant insert,update,delete on public.ticket_types to authenticated;

create policy own_profile on public.profiles to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
create policy own_organizer on public.organizers to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
create policy own_membership on public.organizer_members to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy visible_categories on public.categories for select to anon,authenticated using(true);
create policy visible_events on public.events for select to anon,authenticated using(status='published' and visibility='public');
create policy own_events on public.events for select to authenticated using(organizer_id in (select id from public.organizers));
create policy new_draft on public.events for insert to authenticated with check(status='draft' and organizer_id in (select id from public.organizers));
create policy edit_draft on public.events for update to authenticated using(status='draft' and organizer_id in (select id from public.organizers)) with check(status='draft' and organizer_id in (select id from public.organizers));
create policy delete_draft on public.events for delete to authenticated using(status='draft' and organizer_id in (select id from public.organizers));
create policy visible_types on public.ticket_types for select to anon,authenticated using(event_id in (select id from public.events));
create policy draft_types on public.ticket_types to authenticated using(event_id in (select id from public.events where status='draft')) with check(event_id in (select id from public.events where status='draft'));

insert into storage.buckets(id,name,public,allowed_mime_types) values ('gadar-artwork','gadar-artwork',false,array['image/png','image/jpeg','image/webp']);
create policy gadar_private_art on storage.objects to authenticated
using(bucket_id='gadar-artwork' and (storage.foldername(name))[1]=(select auth.uid()::text))
with check(bucket_id='gadar-artwork' and (storage.foldername(name))[1]=(select auth.uid()::text));
commit;
