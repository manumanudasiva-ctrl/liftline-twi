-- L13 warm-up check. New table only; existing rows are untouched.
-- Owner-only. Do not select this table from feeds or security-definer RPCs.
-- Apply this file before merging the app change. Safe to re-run.

create table if not exists public.wellness_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  checked_on date not null default ((now() at time zone 'Europe/Madrid')::date),
  feeling text not null,
  nothing_hurts boolean not null,
  areas jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, checked_on),
  constraint wellness_checks_feeling_valid check (feeling in ('great', 'ok', 'tired')),
  constraint wellness_checks_areas_shape check (
    case
      when jsonb_typeof(areas) <> 'array' then false
      when octet_length(areas::text) > 2000 then false
      when nothing_hurts then areas = '[]'::jsonb
      else jsonb_array_length(areas) between 1 and 8
    end
  )
);

alter table public.wellness_checks enable row level security;

drop policy if exists wellness_select on public.wellness_checks;
create policy wellness_select on public.wellness_checks
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists wellness_insert on public.wellness_checks;
create policy wellness_insert on public.wellness_checks
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and checked_on = (now() at time zone 'Europe/Madrid')::date
  );

drop policy if exists wellness_update on public.wellness_checks;
create policy wellness_update on public.wellness_checks
  for update to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and checked_on = (now() at time zone 'Europe/Madrid')::date
  );

drop policy if exists wellness_delete on public.wellness_checks;
create policy wellness_delete on public.wellness_checks
  for delete to authenticated
  using (user_id = auth.uid());

revoke all on table public.wellness_checks from public, anon;
grant select, insert, update, delete on table public.wellness_checks to authenticated;

comment on table public.wellness_checks is
  'Private warm-up check. One row per user per Madrid day. RLS is owner-only for select, insert, update, and delete. Not part of feeds or RPCs.';
