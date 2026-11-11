create table if not exists public.rest_day_schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  weekdays smallint[] not null default '{}'::smallint[],
  effective_from date not null default ((now() at time zone 'Europe/Madrid')::date + 1),
  created_at timestamptz not null default now()
);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.rest_day_schedules'::regclass
      and conname = 'rest_day_schedules_weekdays_check'
  ) then
    alter table public.rest_day_schedules
      add constraint rest_day_schedules_weekdays_check check (
        cardinality(weekdays) <= 3
        and weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]
        and array_position(weekdays, null) is null
      );
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.rest_day_schedules'::regclass
      and conname = 'rest_day_schedules_user_effective_key'
  ) then
    alter table public.rest_day_schedules
      add constraint rest_day_schedules_user_effective_key unique (user_id, effective_from);
  end if;
end $$;

create index if not exists rest_day_schedules_lookup_idx
  on public.rest_day_schedules (user_id, effective_from desc) include (weekdays);

do $$
begin
  if not exists (
    select 1
    from pg_index i
    join pg_attribute first_column
      on first_column.attrelid = i.indrelid and first_column.attnum = i.indkey[0]
    join pg_attribute second_column
      on second_column.attrelid = i.indrelid and second_column.attnum = i.indkey[1]
    where i.indrelid = 'public.checkins'::regclass
      and i.indisvalid
      and first_column.attname = 'user_id'
      and second_column.attname = 'checkin_date'
  ) then
    create index checkins_user_checkin_date_idx on public.checkins (user_id, checkin_date);
  end if;
end $$;

alter table public.rest_day_schedules enable row level security;

revoke all on table public.rest_day_schedules from public, anon;
grant select, insert, update, delete on table public.rest_day_schedules to authenticated;

drop policy if exists rest_day_schedules_select on public.rest_day_schedules;
create policy rest_day_schedules_select on public.rest_day_schedules
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists rest_day_schedules_insert on public.rest_day_schedules;
create policy rest_day_schedules_insert on public.rest_day_schedules
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and effective_from = (now() at time zone 'Europe/Madrid')::date + 1
  );

drop policy if exists rest_day_schedules_update on public.rest_day_schedules;
create policy rest_day_schedules_update on public.rest_day_schedules
  for update to authenticated
  using (
    user_id = auth.uid()
    and effective_from = (now() at time zone 'Europe/Madrid')::date + 1
  )
  with check (
    user_id = auth.uid()
    and effective_from = (now() at time zone 'Europe/Madrid')::date + 1
  );

drop policy if exists rest_day_schedules_delete on public.rest_day_schedules;
create policy rest_day_schedules_delete on public.rest_day_schedules
  for delete to authenticated
  using (
    user_id = auth.uid()
    and effective_from >= (now() at time zone 'Europe/Madrid')::date + 1
  );

create or replace function public.get_checkin_streak(p_user_id uuid default null)
returns table (streak integer, frozen_days integer, today_state text)
language sql stable security definer set search_path = public as $$
  with ctx as (
    select coalesce(p_user_id, auth.uid()) as uid,
      (now() at time zone 'Europe/Madrid')::date as today
    where auth.uid() is not null
      and (
        p_user_id is null
        or p_user_id = auth.uid()
        or public.can_view_progress(p_user_id)
      )
  ),
  days as (
    select ctx.uid, ctx.today, generated.day::date as day
    from ctx
    cross join lateral generate_series(ctx.today - 399, ctx.today, interval '1 day') generated(day)
  ),
  classified as (
    select days.day, days.today, date_trunc('week', days.day)::date as week_start,
      case
        when exists (
          select 1 from public.checkins c
          where c.user_id = days.uid and c.checkin_date = days.day
            and (c.visibility::text <> 'private' or c.user_id = auth.uid())
        ) then 'done'
        when days.day = days.today then 'open'
        when extract(dow from days.day)::smallint = any(coalesce((
          select schedule.weekdays
          from public.rest_day_schedules schedule
          where schedule.user_id = days.uid and schedule.effective_from <= days.day
          order by schedule.effective_from desc
          limit 1
        ), '{}'::smallint[])) then 'rest'
        else 'miss'
      end as raw_state
    from days
  ),
  capped as (
    select day, today,
      case
        when raw_state = 'rest'
          and count(*) filter (where raw_state = 'rest') over (
            partition by week_start order by day rows between unbounded preceding and current row
          ) > 3 then 'miss'
        else raw_state
      end as state
    from classified
  ),
  last_miss as (
    select max(day) as day from capped where state = 'miss'
  ),
  run as (
    select capped.*
    from capped cross join last_miss
    where capped.day > coalesce(last_miss.day, '-infinity'::date)
  ),
  anchored as (
    select run.*
    from run
    where run.day >= (select min(day) from run where state = 'done')
  )
  select
    count(*) filter (where anchored.state = 'done')::integer as streak,
    count(*) filter (where anchored.state = 'rest')::integer as frozen_days,
    (select capped.state from capped where capped.day = ctx.today) as today_state
  from ctx
  left join anchored on true
  group by ctx.today;
$$;

create or replace function public.get_my_checkin_streak()
returns integer
language sql stable security definer set search_path = public as $$
  select result.streak from public.get_checkin_streak(auth.uid()) result;
$$;

create or replace function public.get_streak_week(p_user_id uuid default null)
returns table (day date, state text)
language sql stable security definer set search_path = public as $$
  with ctx as (
    select coalesce(p_user_id, auth.uid()) as uid,
      (now() at time zone 'Europe/Madrid')::date as today,
      date_trunc('week', (now() at time zone 'Europe/Madrid')::date)::date as week_start
    where auth.uid() is not null
      and (
        p_user_id is null
        or p_user_id = auth.uid()
        or public.can_view_progress(p_user_id)
      )
  ),
  days as (
    select ctx.uid, ctx.today, ctx.week_start, generated.day::date as day
    from ctx
    cross join lateral generate_series(ctx.week_start, ctx.week_start + 6, interval '1 day') generated(day)
  ),
  classified as (
    select days.day, days.week_start,
      case
        when exists (
          select 1 from public.checkins c
          where c.user_id = days.uid and c.checkin_date = days.day
            and (c.visibility::text <> 'private' or c.user_id = auth.uid())
        ) then 'done'
        when days.day > days.today then 'future'
        when days.day = days.today then 'open'
        when extract(dow from days.day)::smallint = any(coalesce((
          select schedule.weekdays
          from public.rest_day_schedules schedule
          where schedule.user_id = days.uid and schedule.effective_from <= days.day
          order by schedule.effective_from desc
          limit 1
        ), '{}'::smallint[])) then 'rest'
        else 'miss'
      end as raw_state
    from days
  )
  select classified.day,
    case
      when classified.raw_state = 'rest'
        and count(*) filter (where classified.raw_state = 'rest') over (
          partition by classified.week_start order by classified.day rows between unbounded preceding and current row
        ) > 3 then 'miss'
      else classified.raw_state
    end as state
  from classified
  order by classified.day;
$$;

-- Keep the three-argument L11 function intact; this additive overload includes rest-day state.
create or replace function public.get_checkin_dates(
  p_user_id uuid,
  p_start date,
  p_end date,
  p_include_rest boolean
)
returns table (checkin_date date, state text)
language sql stable security definer set search_path = public as $$
  with ctx as (
    select p_user_id as uid, (now() at time zone 'Europe/Madrid')::date as today
    where auth.uid() is not null
      and p_start <= p_end
      and public.can_view_progress(p_user_id)
  ),
  days as (
    select ctx.uid, ctx.today, generated.day::date as day
    from ctx
    cross join lateral generate_series(p_start, p_end, interval '1 day') generated(day)
  ),
  facts as (
    select days.day, days.today, date_trunc('week', days.day)::date as week_start,
      exists (
        select 1 from public.checkins c
        where c.user_id = days.uid and c.checkin_date = days.day
      ) as checked,
      exists (
        select 1 from public.checkins c
        where c.user_id = days.uid and c.checkin_date = days.day
          and (c.visibility::text <> 'private' or c.user_id = auth.uid())
      ) as visible_checked,
      extract(dow from days.day)::smallint = any(coalesce((
        select schedule.weekdays
        from public.rest_day_schedules schedule
        where schedule.user_id = days.uid and schedule.effective_from <= days.day
        order by schedule.effective_from desc
        limit 1
      ), '{}'::smallint[])) as planned_rest
    from days
  ),
  classified as (
    select facts.*,
      case
        when facts.checked then 'done'
        when facts.day >= facts.today then 'open'
        when facts.planned_rest then 'rest'
        else 'miss'
      end as raw_state
    from facts
  ),
  capped as (
    select classified.*,
      case
        when classified.raw_state = 'rest'
          and count(*) filter (where classified.raw_state = 'rest') over (
            partition by classified.week_start order by classified.day rows between unbounded preceding and current row
          ) > 3 then 'miss'
        else classified.raw_state
      end as capped_state
    from classified
  )
  select capped.day as checkin_date,
    case when capped.visible_checked then 'done' else capped.capped_state end as state
  from capped
  where capped.visible_checked or (p_include_rest and capped.capped_state = 'rest')
  order by capped.day;
$$;

revoke execute on function public.get_checkin_streak(uuid),
  public.get_my_checkin_streak(),
  public.get_streak_week(uuid),
  public.get_checkin_dates(uuid, date, date, boolean) from public, anon;
grant execute on function public.get_checkin_streak(uuid),
  public.get_my_checkin_streak(),
  public.get_streak_week(uuid),
  public.get_checkin_dates(uuid, date, date, boolean) to authenticated;
