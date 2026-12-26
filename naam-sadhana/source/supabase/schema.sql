-- Run this once in the Supabase project's SQL editor.
-- Row-level security keeps each user's jaap private.
create table if not exists public.jaap_events(
  user_id uuid not null references auth.users(id) on delete cascade,
  id uuid not null,
  day date not null,
  naam text not null check (char_length(trim(naam)) between 1 and 100),
  delta smallint not null check(delta in (-1,1)),
  primary key(user_id,id)
);
create index if not exists jaap_events_user_date on public.jaap_events(user_id,day);
create table if not exists public.jaap_settings(
  user_id uuid primary key references auth.users(id) on delete cascade,
  naam text not null check (char_length(trim(naam)) between 1 and 100),
  goal integer not null check(goal between 1 and 100000)
);
alter table public.jaap_events enable row level security;
alter table public.jaap_settings enable row level security;
drop policy if exists own_jaap_events on public.jaap_events;
create policy own_jaap_events on public.jaap_events for all to authenticated using(auth.uid()=user_id) with check(auth.uid()=user_id);
drop policy if exists own_jaap_settings on public.jaap_settings;
create policy own_jaap_settings on public.jaap_settings for all to authenticated using(auth.uid()=user_id) with check(auth.uid()=user_id);
revoke all on public.jaap_events, public.jaap_settings from anon;
grant select,insert on public.jaap_events to authenticated;
grant select,insert,update on public.jaap_settings to authenticated;
create or replace function public.sync_naam_sadhana(p_events jsonb default '[]'::jsonb,p_settings jsonb default null)
returns jsonb
language plpgsql security invoker set search_path=public as $$
declare
  uid uuid := auth.uid();
  e jsonb;
  rows_json jsonb;
  preferences jsonb;
begin
  if uid is null then raise exception 'Sign in required'; end if;
  if jsonb_typeof(p_events) <> 'array' or jsonb_array_length(p_events)>100 then raise exception 'Invalid batch'; end if;
  for e in select value from jsonb_array_elements(p_events) loop
    insert into public.jaap_events(user_id,id,day,naam,delta)
    values(uid,(e->>'id')::uuid,(e->>'day')::date,trim(e->>'naam'),(e->>'delta')::smallint)
    on conflict(user_id,id) do nothing;
  end loop;
  if p_settings is not null and p_settings <> 'null'::jsonb then
    insert into public.jaap_settings(user_id,naam,goal)
    values(uid,trim(p_settings->>'naam'),(p_settings->>'goal')::integer)
    on conflict(user_id) do update set naam=excluded.naam,goal=excluded.goal;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('day',day,'naam',naam,'count',count) order by day desc),'[]'::jsonb) into rows_json
  from (select day,naam,sum(delta)::integer as count from public.jaap_events where user_id=uid group by day,naam having sum(delta)>0) t;
  select jsonb_build_object('naam',naam,'goal',goal) into preferences from public.jaap_settings where user_id=uid;
  return jsonb_build_object('rows',rows_json,'settings',preferences);
end $$;
revoke all on function public.sync_naam_sadhana(jsonb,jsonb) from public,anon;
grant execute on function public.sync_naam_sadhana(jsonb,jsonb) to authenticated;
