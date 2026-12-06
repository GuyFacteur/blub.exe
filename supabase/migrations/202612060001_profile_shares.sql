-- Explicit, read-only sharing between individual BLUB.exe profiles.
create table if not exists public.profile_shares (
  owner_id uuid not null references public.profiles(id) on delete cascade,
  reader_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (owner_id, reader_id),
  constraint profile_shares_no_self_share check (owner_id <> reader_id)
);

alter table public.profile_shares enable row level security;
revoke all on table public.profile_shares from anon, public, authenticated;
grant select on table public.profile_shares to authenticated;

drop policy if exists "Readers can view their profile shares" on public.profile_shares;
create policy "Readers can view their profile shares" on public.profile_shares
  for select to authenticated
  using (reader_id = (select auth.uid()));

create or replace function public.is_profile_member(target_owner uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    exists (
      select 1
      from public.profiles
      where id = (select auth.uid()) and owner_id = target_owner
    )
    or exists (
      select 1
      from public.profile_shares
      where owner_id = target_owner and reader_id = (select auth.uid())
    );
$$;

revoke all on function public.is_profile_member(uuid) from public;
grant execute on function public.is_profile_member(uuid) to authenticated;

drop policy if exists "Members can read profiles" on public.profiles;
create policy "Members can read profiles" on public.profiles
  for select to authenticated
  using (
    id = (select auth.uid())
    or owner_id = (select auth.uid())
    or public.is_profile_member(id)
  );

