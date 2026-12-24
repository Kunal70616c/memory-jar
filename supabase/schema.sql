-- =====================================================================
-- Memory Jar: database schema (Supabase / Postgres)
-- Run in Supabase: SQL Editor -> New query -> paste -> Run
-- Safe to run once on a fresh project.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. CONFIG: one row holding the jar's dates and timezone
--    (change these for testing, then reset before launch)
-- ---------------------------------------------------------------------
create table public.jar_config (
  id         boolean primary key default true check (id),   -- forces a single row
  start_date date        not null default date '2027-01-01', -- first day of week 1 (weeks run Fri to Thu)
  reveal_at  timestamptz not null default timestamptz '2027-12-31 20:00:00+05:30',
  tz         text        not null default 'Asia/Kolkata'     -- week boundaries use this timezone
);

insert into public.jar_config default values;

alter table public.jar_config enable row level security;

create policy "config readable by signed-in users"
  on public.jar_config for select to authenticated
  using (true);

-- ---------------------------------------------------------------------
-- 2. PROFILES: one row per user, created automatically on signup
-- ---------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url   text,
  created_at   timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "read own profile"
  on public.profiles for select to authenticated
  using (id = auth.uid());

create policy "update own profile"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Auto-create a profile when someone signs up (Google or email)
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 3. NOTES: one per user per week (1..52). Write-only until reveal.
-- ---------------------------------------------------------------------
create table public.notes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  week       smallint not null check (week between 1 and 52),
  content    text not null check (char_length(btrim(content)) between 1 and 500),
  created_at timestamptz not null default now(),
  unique (user_id, week)            -- the "once a week" rule, enforced by the database
);

-- ---------------------------------------------------------------------
-- 4. HELPER: which jar week is it right now? (0 = not started, 53+ = over)
-- ---------------------------------------------------------------------
create function public.current_jar_week()
returns int
language sql
stable
set search_path = ''
as $$
  select case
    when (now() at time zone c.tz)::date < c.start_date then 0
    else ((now() at time zone c.tz)::date - c.start_date) / 7 + 1
  end
  from public.jar_config c;
$$;

-- ---------------------------------------------------------------------
-- 5. TRIGGER: the server decides the week; the client can't choose it
-- ---------------------------------------------------------------------
create function public.enforce_note_rules()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  w int := public.current_jar_week();
  r timestamptz;
begin
  select reveal_at into r from public.jar_config;

  if now() >= r then raise exception 'The jar has been opened. No more notes.'; end if;
  if w < 1       then raise exception 'The jar is not open yet.';               end if;
  if w > 52      then raise exception 'The year is over.';                      end if;

  new.week       := w;
  new.user_id    := auth.uid();
  new.created_at := now();
  return new;
end;
$$;

create trigger notes_enforce
  before insert on public.notes
  for each row execute function public.enforce_note_rules();

-- ---------------------------------------------------------------------
-- 6. SECURITY: users can add notes, but cannot read them until reveal
-- ---------------------------------------------------------------------
alter table public.notes enable row level security;

create policy "add own note"
  on public.notes for insert to authenticated
  with check (user_id = auth.uid());

create policy "read own notes only after reveal"
  on public.notes for select to authenticated
  using (
    user_id = auth.uid()
    and now() >= (select reveal_at from public.jar_config)
  );

-- No update/delete policies = notes can never be edited or deleted by users.
-- Belt and braces: also remove the privileges outright.
revoke all on public.notes from anon;
revoke update, delete on public.notes from authenticated;

-- ---------------------------------------------------------------------
-- 7. SAFE STATUS FOR THE UI: counts and flags, never note text
-- ---------------------------------------------------------------------
create function public.jar_status()
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object(
    'current_week',    public.current_jar_week(),
    'notes_count',     (select count(*) from public.notes where user_id = auth.uid()),
    'wrote_this_week', exists (
                         select 1 from public.notes
                         where user_id = auth.uid()
                           and week = public.current_jar_week()
                       ),
    'revealed',        now() >= c.reveal_at,
    'reveal_at',       c.reveal_at
  )
  from public.jar_config c;
$$;

revoke execute on function public.jar_status() from public, anon;
grant  execute on function public.jar_status() to authenticated;
