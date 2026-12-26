-- Private profile data, separate from jaap counts and authentication credentials.
create table public.jaap_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (
    char_length(btrim(display_name)) between 1 and 60
    and display_name !~ '[[:cntrl:]]'
  ),
  avatar_data text check (
    avatar_data is null or (
      octet_length(avatar_data) <= 49152
      and avatar_data ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$'
    )
  )
);
alter table public.jaap_profiles enable row level security;
revoke all on table public.jaap_profiles from public, anon, authenticated;
grant select, insert, update on table public.jaap_profiles to authenticated;
create policy select_own_jaap_profile on public.jaap_profiles for select to authenticated
using ((select auth.uid()) = user_id);
create policy insert_own_jaap_profile on public.jaap_profiles for insert to authenticated
with check ((select auth.uid()) = user_id);
create policy update_own_jaap_profile on public.jaap_profiles for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
