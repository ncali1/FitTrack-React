-- FitTrack cloud schema
-- Run this once in your Supabase project's SQL Editor (Dashboard → SQL Editor → New query).
-- Safe to re-run: uses "if not exists" / "or replace" throughout.

-- 1. Exercises -----------------------------------------------------------
create table if not exists public.exercises (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  target_sets int not null,
  target_reps int not null,
  target_muscle_groups text[] not null default '{}',
  created_at bigint not null,
  updated_at bigint not null
);

-- 2. Routines (multiple per user; weekly_assignments = { monday: [exerciseId, ...], ... }) ---
create table if not exists public.routines (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'My Routine',
  is_active boolean not null default false,
  weekly_assignments jsonb not null default '{}',
  created_at bigint not null,
  updated_at bigint not null
);

-- 3. Workout sessions (one row per user per day; exercises = performance log array) ---
create table if not exists public.workout_sessions (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date text not null,
  exercises jsonb not null default '[]',
  created_at bigint not null,
  updated_at bigint not null,
  unique (user_id, date)
);

-- 4. Body weight logs (one row per user per day, separate from workout data) ---
create table if not exists public.body_weight_logs (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date text not null,
  weight_kg double precision not null,
  created_at bigint not null,
  updated_at bigint not null,
  unique (user_id, date)
);

-- 5. Workout templates ("routines" in the app: a named, ordered list of exercise IDs) ---
create table if not exists public.workout_templates (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  exercise_ids jsonb not null default '[]',
  created_at bigint not null,
  updated_at bigint not null
);

-- 6. Cardio sessions (several per day allowed; distance stored in km) ---
create table if not exists public.cardio_sessions (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date text not null,
  type text not null,
  duration_seconds int not null,
  distance_km double precision,
  avg_heart_rate int,
  calories int,
  notes text,
  created_at bigint not null,
  updated_at bigint not null
);

-- 7. Tombstones: one row per deleted record, so a delete on one device reaches the others.
--    The record itself is removed from its own table; only its id and table name remain here.
create table if not exists public.deleted_records (
  user_id uuid not null references auth.users(id) on delete cascade,
  table_name text not null,
  record_id uuid not null,
  deleted_at bigint not null,
  primary key (user_id, table_name, record_id)
);

-- 8. Account resets: when "delete all my data" last ran for this user (Unix ms). Devices
--    drop queued changes and local records older than this, so a device that missed the
--    reset can't upload the deleted data again.
create table if not exists public.account_resets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  reset_at bigint not null
);

-- The marker only ever moves forward. If two devices reset at about the same time, the one
-- that finishes last may carry the earlier time; keeping the greater value stops it from
-- re-admitting data the later reset already discarded. Done in the database so it holds
-- even for writes that race.
create or replace function public.account_resets_keep_latest()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.reset_at := greatest(old.reset_at, new.reset_at);
  return new;
end;
$$;

drop trigger if exists account_resets_keep_latest on public.account_resets;
create trigger account_resets_keep_latest
  before update on public.account_resets
  for each row execute function public.account_resets_keep_latest();

-- Columns added after the first release. Re-running this file adds them to an existing project.
alter table public.exercises add column if not exists notes text;
alter table public.exercises add column if not exists rest_seconds int;
alter table public.exercises add column if not exists target_seconds int;
-- { monday: [templateId, ...], ... }
alter table public.routines add column if not exists weekly_templates jsonb not null default '{}';
alter table public.workout_sessions add column if not exists duration_seconds int;
-- Exercise IDs planned for that date when it overrides the weekly program; null otherwise.
alter table public.workout_sessions add column if not exists planned_exercise_ids jsonb;

create index if not exists exercises_user_id_idx on public.exercises (user_id);
create index if not exists routines_user_id_idx on public.routines (user_id);
create index if not exists workout_templates_user_id_idx on public.workout_templates (user_id);
create index if not exists workout_sessions_user_id_idx on public.workout_sessions (user_id);
create index if not exists workout_sessions_user_date_idx on public.workout_sessions (user_id, date);
create index if not exists cardio_sessions_user_date_idx on public.cardio_sessions (user_id, date);
create index if not exists body_weight_logs_user_id_idx on public.body_weight_logs (user_id);
create index if not exists body_weight_logs_user_date_idx on public.body_weight_logs (user_id, date);

-- Row-level security: every user can only ever see/write their own rows -----
alter table public.exercises enable row level security;
alter table public.routines enable row level security;
alter table public.workout_templates enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.body_weight_logs enable row level security;
alter table public.cardio_sessions enable row level security;
alter table public.deleted_records enable row level security;
alter table public.account_resets enable row level security;

drop policy if exists "exercises_owner" on public.exercises;
create policy "exercises_owner" on public.exercises
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "routines_owner" on public.routines;
create policy "routines_owner" on public.routines
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "workout_templates_owner" on public.workout_templates;
create policy "workout_templates_owner" on public.workout_templates
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "workout_sessions_owner" on public.workout_sessions;
create policy "workout_sessions_owner" on public.workout_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "cardio_sessions_owner" on public.cardio_sessions;
create policy "cardio_sessions_owner" on public.cardio_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "body_weight_logs_owner" on public.body_weight_logs;
create policy "body_weight_logs_owner" on public.body_weight_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "deleted_records_owner" on public.deleted_records;
create policy "deleted_records_owner" on public.deleted_records
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "account_resets_owner" on public.account_resets;
create policy "account_resets_owner" on public.account_resets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Last write wins, enforced here -------------------------------------------
-- Devices decide what to upload from a pull, so another device can save a newer version
-- between that pull and the upload. Without this, the older copy would overwrite it. An
-- update carrying an older updated_at keeps the existing row instead (returning OLD makes
-- the update a no-op). Doing it in a trigger makes the check atomic under the row lock,
-- and covers every upsert the app sends (#31).
create or replace function public.keep_newer_row()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.updated_at < old.updated_at then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists exercises_keep_newer on public.exercises;
create trigger exercises_keep_newer before update on public.exercises
  for each row execute function public.keep_newer_row();

drop trigger if exists routines_keep_newer on public.routines;
create trigger routines_keep_newer before update on public.routines
  for each row execute function public.keep_newer_row();

drop trigger if exists workout_templates_keep_newer on public.workout_templates;
create trigger workout_templates_keep_newer before update on public.workout_templates
  for each row execute function public.keep_newer_row();

drop trigger if exists workout_sessions_keep_newer on public.workout_sessions;
create trigger workout_sessions_keep_newer before update on public.workout_sessions
  for each row execute function public.keep_newer_row();

drop trigger if exists body_weight_logs_keep_newer on public.body_weight_logs;
create trigger body_weight_logs_keep_newer before update on public.body_weight_logs
  for each row execute function public.keep_newer_row();

drop trigger if exists cardio_sessions_keep_newer on public.cardio_sessions;
create trigger cardio_sessions_keep_newer before update on public.cardio_sessions
  for each row execute function public.keep_newer_row();

-- Make the API pick up new tables/columns immediately rather than on its next cache refresh.
notify pgrst, 'reload schema';
