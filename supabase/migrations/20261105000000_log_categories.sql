alter table public.lift_logs
  add column category text not null default 'weightlifting',
  add column activity_name text,
  add column duration_minutes integer,
  add column distance_km numeric(7,2),
  alter column exercise_id drop not null,
  alter column sets drop not null,
  alter column reps drop not null,
  alter column weight_kg drop not null;

alter table public.lift_logs
  add constraint lift_logs_category_check
    check (category in ('weightlifting', 'calisthenics', 'cardio', 'mobility')),
  add constraint lift_logs_activity_name_check
    check (activity_name is null or char_length(btrim(activity_name)) between 1 and 80),
  add constraint lift_logs_duration_minutes_check
    check (duration_minutes is null or duration_minutes between 1 and 1440),
  add constraint lift_logs_distance_km_check
    check (distance_km is null or distance_km > 0 and distance_km <= 1000),
  add constraint lift_logs_category_shape_check check (
    (category = 'weightlifting'
      and exercise_id is not null and sets is not null and reps is not null and weight_kg is not null
      and activity_name is null and duration_minutes is null and distance_km is null)
    or
    (category = 'calisthenics'
      and exercise_id is null and activity_name is not null and sets is not null and reps is not null
      and duration_minutes is null and distance_km is null)
    or
    (category = 'cardio'
      and exercise_id is null and activity_name is not null and duration_minutes is not null
      and sets is null and reps is null and weight_kg is null)
    or
    (category = 'mobility'
      and exercise_id is null and activity_name is not null and duration_minutes is not null
      and sets is null and reps is null and weight_kg is null and distance_km is null)
  );

create index lift_logs_user_category_date
  on public.lift_logs (user_id, category, performed_on desc);

alter table public.weekly_cards
  add column category text not null default 'weightlifting'
    check (category in ('weightlifting', 'calisthenics', 'cardio', 'mobility'));

drop function public.get_feed(timestamptz, int);

create function public.get_feed(p_before timestamptz default now(), p_limit int default 20)
returns table (
  post_id uuid, kind public.post_kind, caption text, visibility public.visibility, created_at timestamptz,
  author_id uuid, username text, display_name text, is_me boolean, kg_hidden boolean,
  category text, exercise_name text, sets smallint, reps smallint, weight_kg numeric, e1rm_kg numeric,
  duration_minutes integer, distance_km numeric, progress_pct numeric,
  bodyweight_kg numeric, bodyweight_change_pct numeric,
  checkin_photo_path text, checkin_date date, comment_count bigint)
language sql stable security definer set search_path = public as $$
  select p.id, p.kind, p.caption, p.visibility, p.created_at,
    pr.id, pr.username, pr.display_name, p.user_id = auth.uid(),
    (s.hide_absolute_kg and p.user_id <> auth.uid()),
    l.category, coalesce(e.name, l.activity_name), l.sets, l.reps,
    case when s.hide_absolute_kg and p.user_id <> auth.uid() then null else l.weight_kg end,
    case when s.hide_absolute_kg and p.user_id <> auth.uid() then null else l.e1rm_kg end,
    l.duration_minutes, l.distance_km,
    case when l.category = 'weightlifting'
      then round(100 * (l.e1rm_kg / nullif(fl.e1rm_kg, 0) - 1), 1) end,
    case when s.hide_absolute_kg and p.user_id <> auth.uid() then null else b.weight_kg end,
    case when b.id is not null then round(100 * (b.weight_kg / nullif(fb.weight_kg, 0) - 1), 1) end,
    c.photo_path, c.checkin_date,
    (select count(*) from public.comments cm where cm.post_id = p.id)
  from public.posts p
  join public.profiles pr on pr.id = p.user_id
  join public.profile_settings s on s.user_id = p.user_id
  left join public.lift_logs l on l.id = p.lift_log_id
  left join public.exercises e on e.id = l.exercise_id
  left join lateral (
    select l2.e1rm_kg from public.lift_logs l2
    where l2.user_id = l.user_id
      and l2.exercise_id = l.exercise_id
      and l2.category = 'weightlifting'
    order by l2.performed_on, l2.created_at limit 1
  ) fl on true
  left join public.body_logs b on b.id = p.body_log_id
  left join lateral (
    select b2.weight_kg from public.body_logs b2
    where b2.user_id = b.user_id order by b2.logged_on limit 1
  ) fb on true
  left join public.checkins c on c.id = p.checkin_id
  where auth.uid() is not null
    and p.created_at < p_before
    and (p.user_id = auth.uid() or (p.visibility = 'followers' and public.is_accepted_follower(auth.uid(), p.user_id)))
  order by p.created_at desc
  limit least(greatest(p_limit, 1), 50);
$$;

revoke execute on function public.get_feed(timestamptz, int) from public, anon;
grant execute on function public.get_feed(timestamptz, int) to authenticated;

create or replace function public.get_progress_series(p_user_id uuid)
returns table (series text, exercise_id smallint, exercise_name text, day date, value numeric, unit text)
language sql stable security definer set search_path = public as $$
  with ok as (select public.can_view_progress(p_user_id) as allowed,
                     (select hide_absolute_kg from public.profile_settings where user_id = p_user_id)
                       and p_user_id <> auth.uid() as hidden),
  lifts as (select l.exercise_id, l.performed_on as day, max(l.e1rm_kg) as v
            from public.lift_logs l
            where l.user_id = p_user_id and l.category = 'weightlifting'
            group by 1, 2),
  lift_first as (select distinct on (exercise_id) exercise_id, v as first_v from lifts order by exercise_id, day),
  bw as (select b.logged_on as day, b.weight_kg as v from public.body_logs b where b.user_id = p_user_id),
  bw_first as (select v as first_v from bw order by day limit 1)
  select 'lift', li.exercise_id, e.name, li.day,
         case when ok.hidden then round(100 * (li.v / nullif(lf.first_v, 0) - 1), 1) else li.v end,
         case when ok.hidden then 'pct' else 'kg' end
  from lifts li join lift_first lf using (exercise_id) join public.exercises e on e.id = li.exercise_id, ok
  where ok.allowed
  union all
  select 'bodyweight', null::smallint, null, bw.day,
         case when ok.hidden then round(100 * (bw.v / nullif(bf.first_v, 0) - 1), 1) else bw.v end,
         case when ok.hidden then 'pct' else 'kg' end
  from bw cross join bw_first bf, ok
  where ok.allowed
  order by 1, 2, 4;
$$;

create or replace function public.get_pr_comparison()
returns table (exercise_id smallint, exercise_name text, user_id uuid, username text, display_name text,
  is_me boolean, kg_hidden boolean, best_e1rm_kg numeric, bw_ratio numeric, progress_pct numeric)
language sql stable security definer set search_path = public as $$
  with circle as (
    select auth.uid() as uid
    union
    select f.followee_id from public.follows f
    where f.follower_id = auth.uid() and f.status = 'accepted' and public.are_friends(auth.uid(), f.followee_id)
  ),
  visible as (
    select c.uid from circle c join public.profile_settings s on s.user_id = c.uid
    where c.uid = auth.uid() or s.default_visibility = 'followers'
  ),
  best as (
    select l.user_id, l.exercise_id, max(l.e1rm_kg) as best,
           (array_agg(l.e1rm_kg order by l.performed_on, l.created_at))[1] as first
    from public.lift_logs l join visible v on v.uid = l.user_id
    where l.category = 'weightlifting'
    group by 1, 2
  ),
  bw as (
    select distinct on (b.user_id) b.user_id, b.weight_kg
    from public.body_logs b join visible v on v.uid = b.user_id
    order by b.user_id, b.logged_on desc
  )
  select bt.exercise_id, e.name, bt.user_id, p.username, p.display_name,
    bt.user_id = auth.uid(),
    (s.hide_absolute_kg and bt.user_id <> auth.uid()),
    case when s.hide_absolute_kg and bt.user_id <> auth.uid() then null else bt.best end,
    round(bt.best / nullif(bw.weight_kg, 0), 2),
    round(100 * (bt.best / nullif(bt.first, 0) - 1), 1)
  from best bt
  join public.exercises e on e.id = bt.exercise_id
  join public.profiles p on p.id = bt.user_id
  join public.profile_settings s on s.user_id = bt.user_id
  left join bw on bw.user_id = bt.user_id
  where auth.uid() is not null
  order by bt.exercise_id, 9 desc nulls last;
$$;
