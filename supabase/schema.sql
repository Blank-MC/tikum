-- =============================================================================
-- Tikum — Titik Kumpul
-- Complete Supabase schema: tables, indexes, triggers, RLS, RPCs, Realtime.
-- Run this once in the Supabase SQL Editor (as the postgres role).
-- =============================================================================

create extension if not exists pgcrypto;

-- =============================================================================
-- 1. TABLES
-- =============================================================================

create table if not exists public.rooms (
  id                uuid primary key default gen_random_uuid(),
  code              varchar(6) not null unique
                      check (code ~ '^[A-Z0-9]{6}$'),
  title             text not null
                      check (char_length(btrim(title)) between 1 and 80),
  category          text not null default 'all'
                      check (category in ('cafe', 'restaurant', 'mall', 'park', 'all')),
  travel_mode       text not null default 'driving'
                      check (travel_mode in ('driving', 'bike', 'foot')),
  host_id           uuid not null default auth.uid()
                      references auth.users (id) on delete cascade,
  status            text not null default 'gathering'
                      check (status in ('gathering', 'voting', 'decided')),
  selected_venue_id uuid,
  expires_at        timestamptz not null default (now() + interval '24 hours'),
  created_at        timestamptz not null default now()
);

create table if not exists public.participants (
  id             uuid primary key default gen_random_uuid(),
  room_id        uuid not null references public.rooms (id) on delete cascade,
  user_id        uuid not null references auth.users (id) on delete cascade,
  display_name   text not null
                   check (char_length(btrim(display_name)) between 1 and 40),
  avatar_color   text not null default '#10B981'
                   check (avatar_color ~ '^#[0-9A-Fa-f]{6}$'),
  lat            double precision check (lat between -90 and 90),
  lng            double precision check (lng between -180 and 180),
  location_label text check (char_length(location_label) <= 60),
  is_ready       boolean not null default false,
  updated_at     timestamptz not null default now(),
  constraint participants_room_user_unique unique (room_id, user_id),
  constraint participants_ready_requires_location
    check (not is_ready or (lat is not null and lng is not null))
);

create table if not exists public.venue_candidates (
  id             uuid primary key default gen_random_uuid(),
  room_id        uuid not null references public.rooms (id) on delete cascade,
  osm_id         text not null,
  name           text not null check (char_length(btrim(name)) between 1 and 160),
  category       text not null
                   check (category in ('cafe', 'restaurant', 'mall', 'park', 'other')),
  address        text,
  lat            double precision not null check (lat between -90 and 90),
  lng            double precision not null check (lng between -180 and 180),
  fairness_score numeric(5, 2) not null default 0
                   check (fairness_score between 0 and 100),
  travel_times   jsonb not null default '{}'::jsonb
                   check (jsonb_typeof(travel_times) = 'object'),
  mean_duration  numeric(6, 2),
  std_dev        numeric(6, 2),
  rank           integer not null default 0,
  created_at     timestamptz not null default now(),
  constraint venue_candidates_room_osm_unique unique (room_id, osm_id)
);

create table if not exists public.votes (
  id             uuid primary key default gen_random_uuid(),
  room_id        uuid not null references public.rooms (id) on delete cascade,
  venue_id       uuid not null references public.venue_candidates (id) on delete cascade,
  participant_id uuid not null references public.participants (id) on delete cascade,
  created_at     timestamptz not null default now(),
  constraint votes_one_per_participant unique (room_id, participant_id)
);

-- Circular reference: rooms -> winning venue. Added after venue_candidates exists.
alter table public.rooms
  drop constraint if exists rooms_selected_venue_fk;
alter table public.rooms
  add constraint rooms_selected_venue_fk
  foreign key (selected_venue_id)
  references public.venue_candidates (id)
  on delete set null;

-- =============================================================================
-- 2. INDEXES
-- =============================================================================

create index if not exists rooms_expires_at_idx
  on public.rooms (expires_at);
create index if not exists rooms_host_id_idx
  on public.rooms (host_id);

create index if not exists participants_room_id_idx
  on public.participants (room_id);
create index if not exists participants_user_id_idx
  on public.participants (user_id);

create index if not exists venue_candidates_room_id_idx
  on public.venue_candidates (room_id);
create index if not exists venue_candidates_room_score_idx
  on public.venue_candidates (room_id, fairness_score desc);

create index if not exists votes_room_id_idx
  on public.votes (room_id);
create index if not exists votes_venue_id_idx
  on public.votes (venue_id);
create index if not exists votes_participant_id_idx
  on public.votes (participant_id);

-- =============================================================================
-- 3. HELPER FUNCTIONS
-- =============================================================================

create or replace function public.generate_room_code()
returns varchar(6)
language plpgsql
volatile
set search_path = public, pg_temp
as $$
declare
  v_chars  constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_result text := '';
  i        integer;
begin
  for i in 1..6 loop
    v_result := v_result ||
      substr(v_chars, (floor(random() * length(v_chars))::integer + 1), 1);
  end loop;
  return v_result::varchar(6);
end;
$$;

create or replace function public.is_room_member(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.participants p
    where p.room_id = p_room_id
      and p.user_id = auth.uid()
  );
$$;

create or replace function public.is_room_host(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.rooms r
    where r.id = p_room_id
      and r.host_id = auth.uid()
  );
$$;

create or replace function public.room_is_active(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.rooms r
    where r.id = p_room_id
      and r.expires_at > now()
  );
$$;

create or replace function public.room_is_voting(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.rooms r
    where r.id = p_room_id
      and r.status = 'voting'
      and r.expires_at > now()
  );
$$;

create or replace function public.owns_participant(p_participant_id uuid, p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.participants p
    where p.id = p_participant_id
      and p.room_id = p_room_id
      and p.user_id = auth.uid()
  );
$$;

create or replace function public.room_has_venue(p_room_id uuid, p_venue_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.venue_candidates v
    where v.id = p_venue_id
      and v.room_id = p_room_id
  );
$$;

-- =============================================================================
-- 4. TRIGGERS
-- =============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists participants_set_updated_at on public.participants;
create trigger participants_set_updated_at
  before update on public.participants
  for each row execute function public.set_updated_at();

create or replace function public.enforce_room_capacity()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- Re-joining an existing participant must still work when the room is full.
  if exists (
    select 1 from public.participants
    where room_id = new.room_id and user_id = new.user_id
  ) then
    return new;
  end if;

  if (select count(*) from public.participants where room_id = new.room_id) >= 25 then
    raise exception 'room_full';
  end if;

  return new;
end;
$$;

drop trigger if exists participants_enforce_capacity on public.participants;
create trigger participants_enforce_capacity
  before insert on public.participants
  for each row execute function public.enforce_room_capacity();

create or replace function public.protect_participant_identity()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.id <> old.id
     or new.room_id <> old.room_id
     or new.user_id <> old.user_id then
    raise exception 'participant_identity_immutable';
  end if;
  return new;
end;
$$;

drop trigger if exists participants_protect_identity on public.participants;
create trigger participants_protect_identity
  before update on public.participants
  for each row execute function public.protect_participant_identity();

create or replace function public.guard_room_update()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.code <> old.code then
    raise exception 'room_code_immutable';
  end if;

  if new.host_id <> old.host_id then
    raise exception 'room_host_immutable';
  end if;

  if new.selected_venue_id is not null and not exists (
    select 1
    from public.venue_candidates v
    where v.id = new.selected_venue_id
      and v.room_id = new.id
  ) then
    raise exception 'selected_venue_not_in_room';
  end if;

  if new.status = 'decided' and new.selected_venue_id is null then
    raise exception 'decided_room_requires_venue';
  end if;

  if old.status = 'decided'
     and (
       new.status <> 'decided'
       or new.selected_venue_id is distinct from old.selected_venue_id
     ) then
    raise exception 'room_already_decided';
  end if;

  return new;
end;
$$;

drop trigger if exists rooms_guard_update on public.rooms;
create trigger rooms_guard_update
  before update on public.rooms
  for each row execute function public.guard_room_update();

create or replace function public.guard_vote_consistency()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if not exists (
    select 1 from public.participants p
    where p.id = new.participant_id and p.room_id = new.room_id
  ) then
    raise exception 'vote_participant_room_mismatch';
  end if;

  if not exists (
    select 1 from public.venue_candidates v
    where v.id = new.venue_id and v.room_id = new.room_id
  ) then
    raise exception 'vote_venue_room_mismatch';
  end if;

  return new;
end;
$$;

drop trigger if exists votes_guard_consistency on public.votes;
create trigger votes_guard_consistency
  before insert or update on public.votes
  for each row execute function public.guard_vote_consistency();

-- =============================================================================
-- 5. RPCs (all multi-row writes are transactional and server-validated)
-- =============================================================================

create or replace function public.create_room(
  p_title        text,
  p_category     text,
  p_travel_mode  text,
  p_display_name text,
  p_avatar_color text
)
returns public.rooms
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid    uuid := auth.uid();
  v_room   public.rooms%rowtype;
  v_code   varchar(6);
  v_title  text;
  v_name   text;
  v_color  text;
  v_attempt integer;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  v_title := btrim(coalesce(p_title, ''));
  if char_length(v_title) < 1 or char_length(v_title) > 80 then
    raise exception 'invalid_title';
  end if;

  if p_category not in ('cafe', 'restaurant', 'mall', 'park', 'all') then
    raise exception 'invalid_category';
  end if;

  if p_travel_mode not in ('driving', 'bike', 'foot') then
    raise exception 'invalid_travel_mode';
  end if;

  v_name := btrim(coalesce(p_display_name, ''));
  if char_length(v_name) < 1 or char_length(v_name) > 40 then
    raise exception 'invalid_display_name';
  end if;

  v_color := upper(coalesce(p_avatar_color, '#10B981'));
  if v_color !~ '^#[0-9A-F]{6}$' then
    v_color := '#10B981';
  end if;

  for v_attempt in 1..20 loop
    v_code := public.generate_room_code();
    exit when not exists (select 1 from public.rooms where code = v_code);
  end loop;

  if exists (select 1 from public.rooms where code = v_code) then
    raise exception 'could_not_generate_code';
  end if;

  insert into public.rooms (code, title, category, travel_mode, host_id)
  values (v_code, v_title, p_category, p_travel_mode, v_uid)
  returning * into v_room;

  insert into public.participants (room_id, user_id, display_name, avatar_color)
  values (v_room.id, v_uid, v_name, v_color);

  return v_room;
end;
$$;

create or replace function public.join_room(
  p_code         text,
  p_display_name text,
  p_avatar_color text
)
returns public.rooms
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid      uuid := auth.uid();
  v_room     public.rooms%rowtype;
  v_code     text;
  v_name     text;
  v_color    text;
  v_is_member boolean;
  v_count    integer;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  v_code := upper(btrim(coalesce(p_code, '')));
  if v_code !~ '^[A-Z0-9]{6}$' then
    raise exception 'room_not_found';
  end if;

  select * into v_room
  from public.rooms
  where code = v_code
    and expires_at > now()
  for update;

  if not found then
    raise exception 'room_not_found';
  end if;

  v_name := btrim(coalesce(p_display_name, ''));
  if char_length(v_name) < 1 or char_length(v_name) > 40 then
    raise exception 'invalid_display_name';
  end if;

  v_color := upper(coalesce(p_avatar_color, '#10B981'));
  if v_color !~ '^#[0-9A-F]{6}$' then
    v_color := '#10B981';
  end if;

  select exists (
    select 1 from public.participants
    where room_id = v_room.id and user_id = v_uid
  ) into v_is_member;

  if not v_is_member then
    select count(*) into v_count
    from public.participants
    where room_id = v_room.id;

    if v_count >= 25 then
      raise exception 'room_full';
    end if;
  end if;

  insert into public.participants (room_id, user_id, display_name, avatar_color)
  values (v_room.id, v_uid, v_name, v_color)
  on conflict (room_id, user_id) do update
    set display_name = excluded.display_name,
        avatar_color = excluded.avatar_color;

  return v_room;
end;
$$;

create or replace function public.publish_midpoint(
  p_room_id uuid,
  p_venues  jsonb
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_room    public.rooms%rowtype;
  v_count   integer;
begin
  select * into v_room
  from public.rooms
  where id = p_room_id
  for update;

  if not found then
    raise exception 'room_not_found';
  end if;

  if v_room.expires_at <= now() then
    raise exception 'room_expired';
  end if;

  if v_room.host_id <> auth.uid() then
    raise exception 'not_room_host';
  end if;

  if v_room.status = 'decided' then
    raise exception 'room_already_decided';
  end if;

  if p_venues is null or jsonb_typeof(p_venues) <> 'array' then
    raise exception 'invalid_venue_payload';
  end if;

  v_count := jsonb_array_length(p_venues);
  if v_count < 1 or v_count > 5 then
    raise exception 'invalid_venue_payload';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_venues) as item(value)
    where coalesce(btrim(item.value ->> 'name'), '') = ''
      or coalesce(btrim(item.value ->> 'osm_id'), '') = ''
      or (item.value ->> 'lat') is null
      or (item.value ->> 'lng') is null
      or (item.value ->> 'fairness_score') is null
  ) then
    raise exception 'invalid_venue_payload';
  end if;

  -- Clear the winner first so the venue rows can be safely replaced.
  update public.rooms
  set selected_venue_id = null
  where id = p_room_id;

  delete from public.votes where room_id = p_room_id;
  delete from public.venue_candidates where room_id = p_room_id;

  insert into public.venue_candidates (
    room_id,
    osm_id,
    name,
    category,
    address,
    lat,
    lng,
    fairness_score,
    travel_times,
    mean_duration,
    std_dev,
    rank
  )
  select
    p_room_id,
    btrim(item.value ->> 'osm_id'),
    btrim(item.value ->> 'name'),
    coalesce(nullif(item.value ->> 'category', ''), 'other'),
    nullif(btrim(coalesce(item.value ->> 'address', '')), ''),
    (item.value ->> 'lat')::double precision,
    (item.value ->> 'lng')::double precision,
    (item.value ->> 'fairness_score')::numeric,
    coalesce(item.value -> 'travel_times', '{}'::jsonb),
    nullif(item.value ->> 'mean_duration', '')::numeric,
    nullif(item.value ->> 'std_dev', '')::numeric,
    coalesce((item.value ->> 'rank')::integer, item.ordinality::integer)
  from jsonb_array_elements(p_venues) with ordinality as item(value, ordinality)
  order by item.ordinality;

  update public.rooms
  set status = 'voting'
  where id = p_room_id;
end;
$$;

create or replace function public.delete_expired_rooms(p_grace interval default interval '1 hour')
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_deleted integer;
begin
  delete from public.rooms
  where expires_at < now() - p_grace;

  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.generate_room_code() from public;
revoke all on function public.create_room(text, text, text, text, text) from public;
revoke all on function public.join_room(text, text, text) from public;
revoke all on function public.publish_midpoint(uuid, jsonb) from public;
revoke all on function public.delete_expired_rooms(interval) from public;

grant execute on function public.create_room(text, text, text, text, text) to authenticated;
grant execute on function public.join_room(text, text, text) to authenticated;
grant execute on function public.publish_midpoint(uuid, jsonb) to authenticated;
grant execute on function public.delete_expired_rooms(interval) to service_role;

revoke all on function public.is_room_member(uuid) from public;
revoke all on function public.is_room_host(uuid) from public;
revoke all on function public.room_is_active(uuid) from public;
revoke all on function public.room_is_voting(uuid) from public;
revoke all on function public.owns_participant(uuid, uuid) from public;
revoke all on function public.room_has_venue(uuid, uuid) from public;

grant execute on function public.is_room_member(uuid) to authenticated;
grant execute on function public.is_room_host(uuid) to authenticated;
grant execute on function public.room_is_active(uuid) to authenticated;
grant execute on function public.room_is_voting(uuid) to authenticated;
grant execute on function public.owns_participant(uuid, uuid) to authenticated;
grant execute on function public.room_has_venue(uuid, uuid) to authenticated;

-- =============================================================================
-- 6. ROW LEVEL SECURITY
-- =============================================================================

alter table public.rooms enable row level security;
alter table public.participants enable row level security;
alter table public.venue_candidates enable row level security;
alter table public.votes enable row level security;

-- rooms --------------------------------------------------------------------

drop policy if exists rooms_select_members on public.rooms;
create policy rooms_select_members
  on public.rooms
  for select
  to authenticated
  using (
    public.is_room_member(id)
    and public.room_is_active(id)
  );

drop policy if exists rooms_update_host on public.rooms;
create policy rooms_update_host
  on public.rooms
  for update
  to authenticated
  using (host_id = auth.uid() and public.room_is_active(id))
  with check (host_id = auth.uid() and public.room_is_active(id));

drop policy if exists rooms_delete_host on public.rooms;
create policy rooms_delete_host
  on public.rooms
  for delete
  to authenticated
  using (host_id = auth.uid());

-- Inserts happen exclusively through public.create_room().

-- participants -------------------------------------------------------------

drop policy if exists participants_select_members on public.participants;
create policy participants_select_members
  on public.participants
  for select
  to authenticated
  using (
    public.is_room_member(room_id)
    and public.room_is_active(room_id)
  );

drop policy if exists participants_update_self on public.participants;
create policy participants_update_self
  on public.participants
  for update
  to authenticated
  using (user_id = auth.uid() and public.room_is_active(room_id))
  with check (user_id = auth.uid() and public.room_is_active(room_id));

drop policy if exists participants_delete_self_or_host on public.participants;
create policy participants_delete_self_or_host
  on public.participants
  for delete
  to authenticated
  using (
    (user_id = auth.uid() or public.is_room_host(room_id))
    and public.room_is_active(room_id)
  );

-- Inserts happen exclusively through create_room()/join_room().

-- venue_candidates ---------------------------------------------------------

drop policy if exists venue_candidates_select_members on public.venue_candidates;
create policy venue_candidates_select_members
  on public.venue_candidates
  for select
  to authenticated
  using (
    public.is_room_member(room_id)
    and public.room_is_active(room_id)
  );

-- Writes happen exclusively through publish_midpoint().

-- votes --------------------------------------------------------------------

drop policy if exists votes_select_members on public.votes;
create policy votes_select_members
  on public.votes
  for select
  to authenticated
  using (
    public.is_room_member(room_id)
    and public.room_is_active(room_id)
  );

drop policy if exists votes_insert_own on public.votes;
create policy votes_insert_own
  on public.votes
  for insert
  to authenticated
  with check (
    public.room_is_voting(room_id)
    and public.owns_participant(participant_id, room_id)
    and public.room_has_venue(room_id, venue_id)
  );

drop policy if exists votes_update_own on public.votes;
create policy votes_update_own
  on public.votes
  for update
  to authenticated
  using (
    public.room_is_voting(room_id)
    and public.owns_participant(participant_id, room_id)
  )
  with check (
    public.room_is_voting(room_id)
    and public.owns_participant(participant_id, room_id)
    and public.room_has_venue(room_id, venue_id)
  );

drop policy if exists votes_delete_own on public.votes;
create policy votes_delete_own
  on public.votes
  for delete
  to authenticated
  using (
    public.room_is_voting(room_id)
    and public.owns_participant(participant_id, room_id)
  );

-- =============================================================================
-- 7. TABLE GRANTS
-- RLS is the real gate; grants mirror what the app is allowed to attempt.
-- =============================================================================

grant select on public.rooms to authenticated;
grant update, delete on public.rooms to authenticated;

grant select, update, delete on public.participants to authenticated;

grant select on public.venue_candidates to authenticated;

grant select, insert, update, delete on public.votes to authenticated;

grant all on public.rooms to service_role;
grant all on public.participants to service_role;
grant all on public.venue_candidates to service_role;
grant all on public.votes to service_role;

-- =============================================================================
-- 8. REALTIME
-- =============================================================================

alter table public.rooms replica identity full;
alter table public.participants replica identity full;
alter table public.venue_candidates replica identity full;
alter table public.votes replica identity full;

do $$
declare
  v_table text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach v_table in array array['rooms', 'participants', 'venue_candidates', 'votes']
    loop
      if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = v_table
      ) then
        execute format('alter publication supabase_realtime add table public.%I', v_table);
      end if;
    end loop;
  end if;
end;
$$;

-- =============================================================================
-- 9. OPTIONAL MAINTENANCE
-- Enable pg_cron in Supabase, then run supabase/cleanup-cron.sql to purge
-- expired rooms (and their locations) every hour.
-- =============================================================================
-- select cron.schedule(
--   'tikum-cleanup-expired-rooms',
--   '17 * * * *',
--   $$select public.delete_expired_rooms();$$
-- );
