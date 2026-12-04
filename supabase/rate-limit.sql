-- Guard against free-tier abuse once the app is reachable by strangers.
--
-- Run this in the Supabase SQL Editor after supabase/schema.sql. It is safe to
-- re-run. Both guards are triggers, so no client code has to change.
--
-- Limits are deliberately generous for normal meetups:
--   * 3 rooms per host per hour
--   * 500 rooms with expires_at in the future, across the whole project
--   * 20 active room memberships per user
--
-- To relax or tighten them, edit the three numbers below and re-run this file.

create or replace function public.guard_room_creation()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_created integer;
  v_active  integer;
begin
  select count(*)
    into v_created
    from public.rooms
   where host_id = new.host_id
     and created_at > now() - interval '1 hour';

  if v_created >= 3 then
    raise exception 'room_limit_reached';
  end if;

  select count(*)
    into v_active
    from public.rooms
   where expires_at > now();

  if v_active >= 500 then
    raise exception 'room_capacity_full';
  end if;

  return new;
end;
$$;

create or replace function public.guard_participant_join()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_joined integer;
begin
  select count(*)
    into v_joined
    from public.participants p
    join public.rooms r on r.id = p.room_id
   where p.user_id = new.user_id
     and r.expires_at > now();

  if v_joined >= 20 then
    raise exception 'membership_limit_reached';
  end if;

  return new;
end;
$$;

drop trigger if exists guard_room_creation on public.rooms;
create trigger guard_room_creation
  before insert on public.rooms
  for each row execute function public.guard_room_creation();

drop trigger if exists guard_participant_join on public.participants;
create trigger guard_participant_join
  before insert on public.participants
  for each row execute function public.guard_participant_join();

-- Clients reach these tables only through SECURITY DEFINER RPCs, so nobody
-- outside the database owner needs to call the guard functions directly.
revoke all on function public.guard_room_creation() from public;
revoke all on function public.guard_participant_join() from public;
