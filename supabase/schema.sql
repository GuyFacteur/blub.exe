-- Repère — schéma initial Supabase
-- À exécuter dans SQL Editor sur un projet Supabase neuf.
-- La clé anon/publishable peut être présente côté navigateur : toutes les tables
-- sont protégées par RLS. Ne jamais utiliser la clé service_role dans le frontend.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  display_name text not null default 'Mon espace',
  role text not null default 'athlete' check (role in ('athlete', 'viewer')),
  created_at timestamptz not null default now()
);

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

create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 100),
  muscle_group text not null default 'Autre',
  category text not null default 'Polyarticulaire',
  equipment text not null default 'Poids du corps',
  created_at timestamptz not null default now()
);

create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'Séance',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  workout_id uuid not null references public.workouts(id) on delete cascade,
  exercise_id uuid references public.exercises(id) on delete set null,
  exercise_name text not null,
  note text not null default '',
  order_index integer not null default 0,
  created_at timestamptz not null default now(),
  unique (workout_id, order_index)
);

create table if not exists public.sets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  workout_exercise_id uuid not null references public.workout_exercises(id) on delete cascade,
  set_number integer not null check (set_number > 0),
  reps integer not null check (reps > 0),
  weight numeric(7, 2) not null default 0 check (weight >= 0),
  rpe numeric(3, 1) check (rpe is null or rpe between 1 and 10),
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique (workout_exercise_id, set_number)
);

revoke all on public.profiles, public.exercises, public.workouts, public.workout_exercises, public.sets, public.daily_logs from anon, public;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.exercises, public.workouts, public.workout_exercises, public.sets, public.daily_logs to authenticated;

create index if not exists workouts_owner_started_idx on public.workouts(owner_id, started_at desc);
create unique index if not exists exercises_owner_name_idx on public.exercises(owner_id, name);
create index if not exists workout_exercises_workout_idx on public.workout_exercises(workout_id, order_index);
create index if not exists sets_workout_exercise_idx on public.sets(workout_exercise_id, set_number);

-- Active la diffusion Realtime pour actualiser les autres appareils connectés.
do $$
begin
  alter publication supabase_realtime add table public.workouts;
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;
do $$
begin
  alter publication supabase_realtime add table public.exercises;
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;
do $$
begin
  alter publication supabase_realtime add table public.daily_logs;
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;

create or replace function public.bootstrap_profile()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, owner_id, display_name, role)
  values (new.id, new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), 'Mon espace'), 'athlete')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute procedure public.bootstrap_profile();

create or replace function public.is_profile_member(target_owner uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and owner_id = target_owner
  );
$$;

create or replace function public.is_profile_owner(target_owner uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and owner_id = target_owner and role = 'athlete'
  );
$$;

revoke all on function public.is_profile_member(uuid) from public;
revoke all on function public.is_profile_owner(uuid) from public;
grant execute on function public.is_profile_member(uuid) to authenticated;
grant execute on function public.is_profile_owner(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.exercises enable row level security;
alter table public.workouts enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.sets enable row level security;
alter table public.daily_logs enable row level security;

drop policy if exists "Members can read profiles" on public.profiles;
create policy "Members can read profiles" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or owner_id = (select auth.uid()));

drop policy if exists "Members can read exercises" on public.exercises;
create policy "Members can read exercises" on public.exercises
  for select to authenticated using (public.is_profile_member(owner_id));
drop policy if exists "Athlete manages exercises" on public.exercises;
create policy "Athlete manages exercises" on public.exercises
  for all to authenticated using (public.is_profile_owner(owner_id)) with check (public.is_profile_owner(owner_id));

drop policy if exists "Members can read workouts" on public.workouts;
create policy "Members can read workouts" on public.workouts
  for select to authenticated using (public.is_profile_member(owner_id));
drop policy if exists "Athlete manages workouts" on public.workouts;
create policy "Athlete manages workouts" on public.workouts
  for all to authenticated using (public.is_profile_owner(owner_id)) with check (public.is_profile_owner(owner_id));

drop policy if exists "Members can read workout exercises" on public.workout_exercises;
create policy "Members can read workout exercises" on public.workout_exercises
  for select to authenticated using (public.is_profile_member(owner_id));
drop policy if exists "Athlete manages workout exercises" on public.workout_exercises;
create policy "Athlete manages workout exercises" on public.workout_exercises
  for all to authenticated using (public.is_profile_owner(owner_id)) with check (public.is_profile_owner(owner_id));

drop policy if exists "Members can read sets" on public.sets;
create policy "Members can read sets" on public.sets
  for select to authenticated using (public.is_profile_member(owner_id));
drop policy if exists "Athlete manages sets" on public.sets;
create policy "Athlete manages sets" on public.sets
  for all to authenticated using (public.is_profile_owner(owner_id)) with check (public.is_profile_owner(owner_id));

drop policy if exists "Members can read daily logs" on public.daily_logs;
create policy "Members can read daily logs" on public.daily_logs
  for select to authenticated using (public.is_profile_member(owner_id));
drop policy if exists "Athlete manages daily logs" on public.daily_logs;
create policy "Athlete manages daily logs" on public.daily_logs
  for all to authenticated using (public.is_profile_owner(owner_id)) with check (public.is_profile_owner(owner_id));

create or replace function public.save_workout(p_workout jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_workout_id uuid;
  workout_exercise_id uuid;
  exercise_item jsonb;
  set_item jsonb;
  changed_rows integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  v_workout_id := (p_workout->>'id')::uuid;
  if v_workout_id is null then
    raise exception 'Workout id is required';
  end if;

  insert into public.workouts (id, owner_id, title, started_at, ended_at, notes)
  values (
    v_workout_id,
    auth.uid(),
    coalesce(nullif(trim(p_workout->>'title'), ''), 'Séance'),
    coalesce((p_workout->>'started_at')::timestamptz, now()),
    (p_workout->>'ended_at')::timestamptz,
    coalesce(p_workout->>'notes', '')
  )
  on conflict (id) do update set
    title = excluded.title,
    started_at = excluded.started_at,
    ended_at = excluded.ended_at,
    notes = excluded.notes
  where public.workouts.owner_id = auth.uid();

  get diagnostics changed_rows = row_count;
  if changed_rows = 0 then
    raise exception 'Workout not found or access denied';
  end if;

  delete from public.workout_exercises where workout_id = v_workout_id;

  for exercise_item in
    select value from jsonb_array_elements(coalesce(p_workout->'exercises', '[]'::jsonb))
  loop
    workout_exercise_id := coalesce(nullif(exercise_item->>'id', '')::uuid, gen_random_uuid());
    insert into public.workout_exercises (id, owner_id, workout_id, exercise_id, exercise_name, note, order_index)
    values (
      workout_exercise_id,
      auth.uid(),
      v_workout_id,
      case
        when nullif(exercise_item->>'exercise_id', '') is not null
          and exists (
            select 1 from public.exercises
            where id = (exercise_item->>'exercise_id')::uuid and owner_id = auth.uid()
          )
        then (exercise_item->>'exercise_id')::uuid
        else null
      end,
      coalesce(nullif(exercise_item->>'exercise_name', ''), 'Exercice'),
      coalesce(exercise_item->>'note', ''),
      coalesce((exercise_item->>'order_index')::integer, 0)
    );

    for set_item in
      select value from jsonb_array_elements(coalesce(exercise_item->'sets', '[]'::jsonb))
    loop
      insert into public.sets (id, owner_id, workout_exercise_id, set_number, reps, weight, rpe, notes)
      values (
        coalesce(nullif(set_item->>'id', '')::uuid, gen_random_uuid()),
        auth.uid(),
        workout_exercise_id,
        coalesce((set_item->>'set_number')::integer, 1),
        coalesce((set_item->>'reps')::integer, 1),
        coalesce((set_item->>'weight')::numeric, 0),
        nullif(set_item->>'rpe', '')::numeric,
        coalesce(set_item->>'notes', '')
      );
    end loop;
  end loop;

  return v_workout_id;
end;
$$;

revoke all on function public.save_workout(jsonb) from public;
grant execute on function public.save_workout(jsonb) to authenticated;
