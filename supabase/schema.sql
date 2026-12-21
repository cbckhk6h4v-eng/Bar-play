-- Spec coach team sync: database setup for Supabase.
-- Run once: Supabase dashboard > SQL Editor > New query > paste all of this > Run.
-- Safe to run again after an update: it only adds what is missing and replaces the functions.

create extension if not exists pgcrypto;

-- ---------- tables ----------

-- One row per bar. Staff join with staff_code, extra managers with manager_code.
create table if not exists public.venues (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'My bar',
  staff_code text not null unique,
  manager_code text not null unique,
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now()
);

-- Who belongs to which bar, and as what.
create table if not exists public.members (
  venue_id uuid not null references public.venues on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null check (role in ('manager', 'staff')),
  name text not null default '',
  joined_at timestamptz not null default now(),
  primary key (venue_id, user_id)
);
create index if not exists members_user_idx on public.members (user_id);

-- Every piece of shared app data is one JSON document at a path such as
-- 'menu/negroni', 'settings/main', 'scores/<user id>' or 'data/users/<user id>/book'.
create table if not exists public.docs (
  venue_id uuid not null references public.venues on delete cascade,
  path text not null check (path ~ '^[^/]+(/[^/]+)+$'),
  data jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid(),
  primary key (venue_id, path)
);

-- Who may read and write each top-level collection (the part of the path before the first '/').
--   team    : everyone on the team reads, managers write            (the default for unlisted collections)
--   manager : managers only
--   own     : '<collection>/<user id>...' is written by that person, read by them and by managers
-- 'data/users/<user id>/...' is always private to that person.
create table if not exists public.collection_rules (
  col text primary key,
  access text not null check (access in ('team', 'manager', 'own'))
);
insert into public.collection_rules (col, access) values
  ('prices', 'manager'),
  ('scores', 'own'),
  ('reads', 'own'),
  ('pours', 'own'),
  ('drills', 'own')
on conflict (col) do nothing;

-- ---------- helpers ----------

create or replace function public.my_role(v uuid) returns text
language sql stable security definer set search_path = public as $$
  select role from members where venue_id = v and user_id = auth.uid()
$$;

create or replace function public.can_access(v uuid, p text, writing boolean) returns boolean
language sql stable security definer set search_path = public as $$
  with r as (
    select my_role(v) as role,
           split_part(p, '/', 1) as top,
           split_part(p, '/', 2) as second,
           split_part(p, '/', 3) as third,
           coalesce((select access from collection_rules where col = split_part(p, '/', 1)), 'team') as access
  )
  select coalesce(case
    when role is null then false
    when top = 'data' then second = 'users' and third = auth.uid()::text
    when access = 'own' then second = auth.uid()::text or role = 'manager'
    when access = 'manager' then role = 'manager'
    else (not writing) or role = 'manager'
  end, false) from r
$$;

create or replace function public.gen_code() returns text
language sql volatile as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
  from generate_series(1, 6)
$$;

create or replace function public.touch_doc() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;
drop trigger if exists docs_touch on public.docs;
create trigger docs_touch before insert or update on public.docs
  for each row execute function public.touch_doc();

-- ---------- actions the apps call ----------

-- A manager with an email account makes a new bar and becomes its first manager.
create or replace function public.create_venue(venue_name text, member_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'Managers need an email sign-in to create a venue';
  end if;
  insert into venues (name, staff_code, manager_code, created_by)
    values (coalesce(nullif(trim(venue_name), ''), 'My bar'), gen_code(), gen_code(), auth.uid())
    returning id into v;
  insert into members (venue_id, user_id, role, name)
    values (v, auth.uid(), 'manager', coalesce(trim(member_name), ''));
  return v;
end $$;

-- Anyone signed in (staff sign in anonymously) joins a bar with an invite code.
create or replace function public.join_venue(code text, member_name text)
returns table (venue_id uuid, venue_name text, role text)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare ven venues; r text; c text := upper(regexp_replace(coalesce(code, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select * into ven from venues where staff_code = c or manager_code = c;
  if ven.id is null then raise exception 'That invite code is not right'; end if;
  r := case when ven.manager_code = c then 'manager' else 'staff' end;
  insert into members as m (venue_id, user_id, role, name)
    values (ven.id, auth.uid(), r, coalesce(trim(member_name), ''))
    on conflict (venue_id, user_id) do update
      set name = coalesce(nullif(excluded.name, ''), m.name),
          role = case when m.role = 'manager' then 'manager' else excluded.role end;
  return query select ven.id, ven.name, (select mm.role from members mm where mm.venue_id = ven.id and mm.user_id = auth.uid());
end $$;

-- Managers read the invite codes.
create or replace function public.venue_codes(v uuid)
returns table (staff_code text, manager_code text)
language sql stable security definer set search_path = public as $$
  select staff_code, manager_code from venues where id = v and my_role(v) = 'manager'
$$;

-- Managers replace the invite codes (old codes stop working; people already on the team stay).
create or replace function public.new_codes(v uuid)
returns table (staff_code text, manager_code text)
language plpgsql security definer set search_path = public as $$
begin
  if my_role(v) is distinct from 'manager' then raise exception 'Managers only'; end if;
  update venues set staff_code = gen_code(), manager_code = gen_code() where id = v;
  return query select ve.staff_code, ve.manager_code from venues ve where ve.id = v;
end $$;

-- ---------- row level security ----------

alter table public.venues enable row level security;
alter table public.members enable row level security;
alter table public.docs enable row level security;
alter table public.collection_rules enable row level security;

-- Invite codes are only readable through venue_codes().
revoke select on public.venues from anon, authenticated;
grant select (id, name, created_at) on public.venues to authenticated;
grant update (name) on public.venues to authenticated;

drop policy if exists venues_read on public.venues;
create policy venues_read on public.venues for select to authenticated
  using (my_role(id) is not null);
drop policy if exists venues_rename on public.venues;
create policy venues_rename on public.venues for update to authenticated
  using (my_role(id) = 'manager') with check (my_role(id) = 'manager');

drop policy if exists members_read on public.members;
create policy members_read on public.members for select to authenticated
  using (my_role(venue_id) is not null);
drop policy if exists members_manage on public.members;
create policy members_manage on public.members for update to authenticated
  using (my_role(venue_id) = 'manager') with check (my_role(venue_id) = 'manager');
drop policy if exists members_remove on public.members;
create policy members_remove on public.members for delete to authenticated
  using (my_role(venue_id) = 'manager' or user_id = auth.uid());

drop policy if exists rules_read on public.collection_rules;
create policy rules_read on public.collection_rules for select to authenticated using (true);

drop policy if exists docs_read on public.docs;
create policy docs_read on public.docs for select to authenticated
  using (can_access(venue_id, path, false));
drop policy if exists docs_insert on public.docs;
create policy docs_insert on public.docs for insert to authenticated
  with check (can_access(venue_id, path, true));
drop policy if exists docs_update on public.docs;
create policy docs_update on public.docs for update to authenticated
  using (can_access(venue_id, path, true)) with check (can_access(venue_id, path, true));
drop policy if exists docs_delete on public.docs;
create policy docs_delete on public.docs for delete to authenticated
  using (can_access(venue_id, path, true));

revoke all on public.venues, public.members, public.docs, public.collection_rules from anon;
grant select, update, delete on public.members to authenticated;
grant select, insert, update, delete on public.docs to authenticated;
grant select on public.collection_rules to authenticated;

revoke execute on function public.create_venue(text, text) from public, anon;
revoke execute on function public.join_venue(text, text) from public, anon;
revoke execute on function public.venue_codes(uuid) from public, anon;
revoke execute on function public.new_codes(uuid) from public, anon;
grant execute on function public.create_venue(text, text) to authenticated;
grant execute on function public.join_venue(text, text) to authenticated;
grant execute on function public.venue_codes(uuid) to authenticated;
grant execute on function public.new_codes(uuid) to authenticated;

-- ---------- live updates ----------

do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.members;
exception when duplicate_object then null; end $$;
