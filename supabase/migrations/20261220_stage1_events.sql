-- ============================================================================
-- English B2 trainer — Stage 1
-- Event tables, strict RLS, indexes, tombstones for incremental sync.
-- Run once in Supabase SQL Editor. Safe to re-run.
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 0. Shared trigger function: always refresh updated_at on UPDATE.
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 1. Existing tables: tombstones and updated_at for incremental sync.
--    (updated_at already exists in the current schema; add if missing.)
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
  base_tables text[] := array['flashcards', 'notes', 'errors'];
begin
  foreach t in array base_tables loop
    execute format('alter table public.%I add column if not exists updated_at timestamptz', t);
    execute format('alter table public.%I add column if not exists deleted_at timestamptz', t);

    -- Backfill legacy rows before making the column useful for cursors.
    execute format(
      'update public.%I set updated_at = coalesce(updated_at, created_at, now()) where updated_at is null',
      t
    );
    execute format('alter table public.%I alter column updated_at set default now()', t);

    execute format(
      'drop trigger if exists %I on public.%I',
      'trg_' || t || '_updated_at', t
    );
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.touch_updated_at()',
      'trg_' || t || '_updated_at', t
    );

    -- Pull by updated_at + quick lookup of tombstones.
    execute format(
      'create index if not exists %I on public.%I (user_id, updated_at)',
      t || '_user_updated_idx', t
    );
    execute format(
      'create index if not exists %I on public.%I (user_id) where deleted_at is not null',
      t || '_user_deleted_idx', t
    );
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 2. Event tables. Same shape as the base tables (legacy_id + data),
--    plus event_ts for incremental cursor and deleted_at for tombstones.
-- ---------------------------------------------------------------------------
create table if not exists public.practice_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  legacy_id text not null,
  data jsonb not null default '{}'::jsonb,
  event_ts timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint practice_attempts_user_legacy_unique unique (user_id, legacy_id)
);

create table if not exists public.srs_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  legacy_id text not null,
  data jsonb not null default '{}'::jsonb,
  event_ts timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint srs_events_user_legacy_unique unique (user_id, legacy_id)
);

create table if not exists public.lab_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  legacy_id text not null,
  data jsonb not null default '{}'::jsonb,
  event_ts timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint lab_entries_user_legacy_unique unique (user_id, legacy_id)
);

-- Indexes: user isolation, incremental pull by created_at, local ordering by
-- event_ts, and the fields used for filters in the UI.
create index if not exists practice_attempts_user_created_idx
  on public.practice_attempts (user_id, created_at);
create index if not exists practice_attempts_user_event_ts_idx
  on public.practice_attempts (user_id, event_ts desc);
create index if not exists practice_attempts_user_topic_idx
  on public.practice_attempts (user_id, (data ->> 'topic'));
create index if not exists practice_attempts_user_category_idx
  on public.practice_attempts (user_id, (data ->> 'category'));

create index if not exists srs_events_user_created_idx
  on public.srs_events (user_id, created_at);
create index if not exists srs_events_user_event_ts_idx
  on public.srs_events (user_id, event_ts desc);
create index if not exists srs_events_user_card_idx
  on public.srs_events (user_id, (data ->> 'cardId'));
create index if not exists srs_events_user_day_idx
  on public.srs_events (user_id, (data ->> 'day'));

create index if not exists lab_entries_user_created_idx
  on public.lab_entries (user_id, created_at);
create index if not exists lab_entries_user_event_ts_idx
  on public.lab_entries (user_id, event_ts desc);
create index if not exists lab_entries_user_kind_idx
  on public.lab_entries (user_id, (data ->> 'kind'));

-- updated_at triggers for the new tables.
do $$
declare
  t text;
  event_tables text[] := array['practice_attempts', 'srs_events', 'lab_entries'];
begin
  foreach t in array event_tables loop
    execute format(
      'drop trigger if exists %I on public.%I',
      'trg_' || t || '_updated_at', t
    );
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.touch_updated_at()',
      'trg_' || t || '_updated_at', t
    );
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 3. RLS: every row belongs to auth.uid(); nobody can read or write
--    another user's rows. Policies are recreated to keep the script re-runnable.
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
  event_tables text[] := array['practice_attempts', 'srs_events', 'lab_entries'];
begin
  foreach t in array event_tables loop
    execute format('alter table public.%I enable row level security', t);

    execute format('drop policy if exists %I on public.%I', t || '_select_own', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using (user_id = auth.uid())',
      t || '_select_own', t
    );

    execute format('drop policy if exists %I on public.%I', t || '_insert_own', t);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (user_id = auth.uid())',
      t || '_insert_own', t
    );

    execute format('drop policy if exists %I on public.%I', t || '_update_own', t);
    execute format(
      'create policy %I on public.%I for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())',
      t || '_update_own', t
    );

    execute format('drop policy if exists %I on public.%I', t || '_delete_own', t);
    execute format(
      'create policy %I on public.%I for delete to authenticated using (user_id = auth.uid())',
      t || '_delete_own', t
    );
  end loop;
end $$;

-- Only signed-in users get table access; anon has no direct grants.
revoke all on table public.practice_attempts from anon;
revoke all on table public.srs_events from anon;
revoke all on table public.lab_entries from anon;

grant select, insert, update, delete on table public.practice_attempts to authenticated;
grant select, insert, update, delete on table public.srs_events to authenticated;
grant select, insert, update, delete on table public.lab_entries to authenticated;

commit;

-- ============================================================================
-- Verification (optional, run manually):
--   select tablename, rowsecurity from pg_tables
--    where schemaname = 'public'
--      and tablename in ('practice_attempts','srs_events','lab_entries',
--                        'flashcards','notes','errors');
--   select tablename, policyname, cmd from pg_policies
--    where schemaname = 'public'
--      and tablename in ('practice_attempts','srs_events','lab_entries');
-- ============================================================================
