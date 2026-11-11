create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name text not null,
  weekdays smallint[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint plans_name_check check (char_length(btrim(name)) between 1 and 80),
  constraint plans_weekdays_check check (
    cardinality(weekdays) <= 7
    and weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]
  ),
  constraint plans_id_user_unique unique (id, user_id)
);

create table if not exists public.plan_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null,
  user_id uuid not null default auth.uid(),
  position integer not null default 0,
  category text not null,
  exercise_id smallint references public.exercises(id),
  activity_name text,
  target_sets smallint,
  target_reps smallint,
  target_weight_kg numeric(6,2),
  target_minutes integer,
  target_distance_km numeric(7,2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint plan_items_plan_owner_fk foreign key (plan_id, user_id)
    references public.plans(id, user_id) on delete cascade,
  constraint plan_items_id_user_unique unique (id, user_id),
  constraint plan_items_plan_position_unique unique (plan_id, position) deferrable initially deferred,
  constraint plan_items_position_check check (position >= 0),
  constraint plan_items_category_check check (category in ('weightlifting', 'calisthenics', 'cardio', 'mobility')),
  constraint plan_items_activity_name_check check (
    activity_name is null or char_length(btrim(activity_name)) between 1 and 80
  ),
  constraint plan_items_sets_check check (target_sets is null or target_sets between 1 and 20),
  constraint plan_items_reps_check check (target_reps is null or target_reps between 1 and 50),
  constraint plan_items_weight_check check (target_weight_kg is null or target_weight_kg between 0 and 600),
  constraint plan_items_minutes_check check (target_minutes is null or target_minutes between 1 and 1440),
  constraint plan_items_distance_check check (
    target_distance_km is null or target_distance_km > 0 and target_distance_km <= 1000
  ),
  constraint plan_items_target_pair_check check (
    (target_sets is null and target_reps is null)
    or (target_sets is not null and target_reps is not null)
  ),
  constraint plan_items_category_shape_check check (
    (category in ('weightlifting', 'calisthenics')
      and exercise_id is not null and activity_name is null
      and target_minutes is null and target_distance_km is null)
    or
    (category = 'cardio'
      and exercise_id is null and activity_name is not null
      and target_sets is null and target_reps is null and target_weight_kg is null)
    or
    (category = 'mobility'
      and exercise_id is null and activity_name is not null
      and target_sets is null and target_reps is null and target_weight_kg is null
      and target_distance_km is null)
  )
);

create table if not exists public.plan_item_checks (
  id uuid primary key default gen_random_uuid(),
  plan_item_id uuid not null,
  user_id uuid not null default auth.uid(),
  completed_on date not null default ((now() at time zone 'Europe/Madrid')::date),
  created_at timestamptz not null default now(),
  constraint plan_item_checks_item_owner_fk foreign key (plan_item_id, user_id)
    references public.plan_items(id, user_id) on delete cascade,
  constraint plan_item_checks_item_day_unique unique (plan_item_id, completed_on)
);

create index if not exists plans_user_created on public.plans (user_id, created_at);
create index if not exists plan_items_user on public.plan_items (user_id);
create index if not exists plan_item_checks_user_day on public.plan_item_checks (user_id, completed_on);

alter table public.plans enable row level security;
alter table public.plan_items enable row level security;
alter table public.plan_item_checks enable row level security;

drop policy if exists plans_select on public.plans;
drop policy if exists plans_insert on public.plans;
drop policy if exists plans_update on public.plans;
drop policy if exists plans_delete on public.plans;
create policy plans_select on public.plans for select to authenticated using (user_id = auth.uid());
create policy plans_insert on public.plans for insert to authenticated with check (user_id = auth.uid());
create policy plans_update on public.plans for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy plans_delete on public.plans for delete to authenticated using (user_id = auth.uid());

drop policy if exists plan_items_select on public.plan_items;
drop policy if exists plan_items_insert on public.plan_items;
drop policy if exists plan_items_update on public.plan_items;
drop policy if exists plan_items_delete on public.plan_items;
create policy plan_items_select on public.plan_items for select to authenticated using (
  user_id = auth.uid()
  and exists (select 1 from public.plans p where p.id = plan_id and p.user_id = auth.uid())
);
create policy plan_items_insert on public.plan_items for insert to authenticated with check (
  user_id = auth.uid()
  and exists (select 1 from public.plans p where p.id = plan_id and p.user_id = auth.uid())
);
create policy plan_items_update on public.plan_items for update to authenticated
  using (
    user_id = auth.uid()
    and exists (select 1 from public.plans p where p.id = plan_id and p.user_id = auth.uid())
  )
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.plans p where p.id = plan_id and p.user_id = auth.uid())
  );
create policy plan_items_delete on public.plan_items for delete to authenticated using (
  user_id = auth.uid()
  and exists (select 1 from public.plans p where p.id = plan_id and p.user_id = auth.uid())
);

drop policy if exists plan_item_checks_select on public.plan_item_checks;
drop policy if exists plan_item_checks_insert on public.plan_item_checks;
drop policy if exists plan_item_checks_update on public.plan_item_checks;
drop policy if exists plan_item_checks_delete on public.plan_item_checks;
create policy plan_item_checks_select on public.plan_item_checks for select to authenticated using (
  user_id = auth.uid()
  and exists (
    select 1 from public.plan_items i
    join public.plans p on p.id = i.plan_id and p.user_id = i.user_id
    where i.id = plan_item_id and i.user_id = auth.uid() and p.user_id = auth.uid()
  )
);
create policy plan_item_checks_insert on public.plan_item_checks for insert to authenticated with check (
  user_id = auth.uid()
  and completed_on = (now() at time zone 'Europe/Madrid')::date
  and exists (
    select 1 from public.plan_items i
    join public.plans p on p.id = i.plan_id and p.user_id = i.user_id
    where i.id = plan_item_id and i.user_id = auth.uid() and p.user_id = auth.uid()
  )
);
create policy plan_item_checks_update on public.plan_item_checks for update to authenticated
  using (
    user_id = auth.uid()
    and exists (
      select 1 from public.plan_items i
      join public.plans p on p.id = i.plan_id and p.user_id = i.user_id
      where i.id = plan_item_id and i.user_id = auth.uid() and p.user_id = auth.uid()
    )
  )
  with check (
    user_id = auth.uid()
    and completed_on = (now() at time zone 'Europe/Madrid')::date
    and exists (
      select 1 from public.plan_items i
      join public.plans p on p.id = i.plan_id and p.user_id = i.user_id
      where i.id = plan_item_id and i.user_id = auth.uid() and p.user_id = auth.uid()
    )
  );
create policy plan_item_checks_delete on public.plan_item_checks for delete to authenticated using (
  user_id = auth.uid()
  and exists (
    select 1 from public.plan_items i
    join public.plans p on p.id = i.plan_id and p.user_id = i.user_id
    where i.id = plan_item_id and i.user_id = auth.uid() and p.user_id = auth.uid()
  )
);

create or replace function public.reorder_plan_item(p_item_id uuid, p_direction integer)
returns void
language plpgsql
set search_path = public
as $$
declare
  current_item public.plan_items%rowtype;
  neighbor_item public.plan_items%rowtype;
begin
  if p_direction not in (-1, 1) then
    raise exception 'Direction must be -1 or 1';
  end if;

  select * into current_item
  from public.plan_items
  where id = p_item_id and user_id = auth.uid();

  if not found then
    raise exception 'Plan item not found';
  end if;

  if p_direction = -1 then
    select * into neighbor_item
    from public.plan_items
    where plan_id = current_item.plan_id and user_id = auth.uid()
      and (position, created_at, id) < (current_item.position, current_item.created_at, current_item.id)
    order by position desc, created_at desc, id desc
    limit 1;
  else
    select * into neighbor_item
    from public.plan_items
    where plan_id = current_item.plan_id and user_id = auth.uid()
      and (position, created_at, id) > (current_item.position, current_item.created_at, current_item.id)
    order by position, created_at, id
    limit 1;
  end if;

  if found then
    update public.plan_items
    set position = case
      when id = current_item.id then neighbor_item.position
      else current_item.position
    end,
    updated_at = now()
    where id in (current_item.id, neighbor_item.id) and user_id = auth.uid();
  end if;
end;
$$;

revoke execute on function public.reorder_plan_item(uuid, integer) from public, anon;
grant execute on function public.reorder_plan_item(uuid, integer) to authenticated;
