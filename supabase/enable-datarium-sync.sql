-- À exécuter une fois sur un projet BLUB.exe déjà créé avec schema.sql.
create table if not exists public.daily_logs (
  owner_id uuid not null references public.profiles(id) on delete cascade,
  log_date date not null,
  body_weight numeric(5, 1) check (body_weight is null or body_weight between 20 and 350),
  calories integer check (calories is null or calories between 0 and 20000),
  steps integer check (steps is null or steps between 0 and 100000),
  created_at timestamptz not null default now(),
  primary key (owner_id, log_date),
  check (body_weight is not null or calories is not null or steps is not null)
);

revoke all on public.daily_logs from anon, public;
grant select, insert, update, delete on public.daily_logs to authenticated;
alter table public.daily_logs enable row level security;

drop policy if exists "Members can read daily logs" on public.daily_logs;
create policy "Members can read daily logs" on public.daily_logs
  for select to authenticated using (public.is_profile_member(owner_id));
drop policy if exists "Athlete manages daily logs" on public.daily_logs;
create policy "Athlete manages daily logs" on public.daily_logs
  for all to authenticated using (public.is_profile_owner(owner_id)) with check (public.is_profile_owner(owner_id));

do $$
begin
  alter publication supabase_realtime add table public.daily_logs;
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;
