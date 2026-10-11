create extension if not exists pgcrypto;

-- ENUMS
create type public.visibility    as enum ('private','followers');
create type public.follow_status as enum ('pending','accepted');
create type public.comment_tag   as enum ('form_tip','encouragement','nutrition_idea');
create type public.post_kind     as enum ('lift','pr','bodyweight','checkin');
create type public.goal_type     as enum ('strength','hypertrophy','fat_loss','recomp','general');

-- TABLES
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null default '' check (char_length(display_name) <= 40),
  bio text not null default '' check (char_length(bio) <= 280),
  avatar_url text,
  onboarded boolean not null default false,
  created_at timestamptz not null default now()
);

-- owner-only; default_visibility = profile visibility to accepted followers AND default for new posts
create table public.profile_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  goal_type public.goal_type not null default 'general',
  goal_text text not null default '' check (char_length(goal_text) <= 200),
  target_bodyweight_kg numeric(5,1) check (target_bodyweight_kg between 30 and 300),
  target_date date,
  default_visibility public.visibility not null default 'private',
  hide_absolute_kg boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.exercises (
  id smallint primary key,
  slug text not null unique,
  name text not null,
  category text not null
);
insert into public.exercises (id, slug, name, category) values
 (1,'back_squat','Back Squat','legs'),
 (2,'bench_press','Bench Press','push'),
 (3,'deadlift','Deadlift','pull'),
 (4,'overhead_press','Overhead Press','push'),
 (5,'barbell_row','Barbell Row','pull'),
 (6,'romanian_deadlift','Romanian Deadlift','legs'),
 (7,'incline_db_press','Incline DB Press','push'),
 (8,'leg_press','Leg Press','legs');

create table public.lift_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  exercise_id smallint not null references public.exercises(id),
  performed_on date not null default current_date,
  sets smallint not null check (sets between 1 and 20),
  reps smallint not null check (reps between 1 and 50),
  weight_kg numeric(6,2) not null check (weight_kg >= 0 and weight_kg <= 600),
  e1rm_kg numeric(6,2) generated always as (round(weight_kg * (1 + reps / 30.0), 2)) stored,
  note text check (char_length(note) <= 280),
  created_at timestamptz not null default now()
);
create index lift_logs_user_ex_date on public.lift_logs (user_id, exercise_id, performed_on);

create table public.body_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  logged_on date not null default current_date,
  weight_kg numeric(5,2) not null check (weight_kg between 30 and 300),
  created_at timestamptz not null default now(),
  unique (user_id, logged_on)
);

create table public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  followee_id uuid not null references public.profiles(id) on delete cascade,
  status public.follow_status not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index follows_followee_status on public.follows (followee_id, status);

create table public.checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  checkin_date date not null default ((now() at time zone 'Europe/Madrid')::date),
  photo_path text not null,
  created_at timestamptz not null default now(),
  unique (user_id, checkin_date)
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  kind public.post_kind not null,
  lift_log_id uuid references public.lift_logs(id) on delete cascade,
  body_log_id uuid references public.body_logs(id) on delete cascade,
  checkin_id uuid references public.checkins(id) on delete cascade,
  caption text check (char_length(caption) <= 280),
  visibility public.visibility not null default 'private',
  created_at timestamptz not null default now(),
  check (
    (kind in ('lift','pr') and lift_log_id is not null and body_log_id is null and checkin_id is null) or
    (kind = 'bodyweight' and body_log_id is not null and lift_log_id is null and checkin_id is null) or
    (kind = 'checkin' and checkin_id is not null and lift_log_id is null and body_log_id is null)
  )
);
create index posts_user_created on public.posts (user_id, created_at desc);
create index posts_shared_created on public.posts (created_at desc) where visibility = 'followers';

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  tag public.comment_tag not null,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index comments_post_created on public.comments (post_id, created_at);

create table public.ai_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  feature text not null,
  provider text not null,
  model text not null,
  prompt text not null,
  input jsonb not null default '{}'::jsonb,
  output text,
  status text not null check (status in ('ok','error','fallback')),
  error text,
  latency_ms int,
  input_tokens int,
  output_tokens int,
  created_at timestamptz not null default now()
);
create index ai_runs_user_created on public.ai_runs (user_id, created_at desc);

create table public.weekly_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  bullets jsonb not null,          -- [{ "kind": "win"|"stall"|"suggestion", "text": "..." }]
  ai_run_id uuid references public.ai_runs(id) on delete set null,
  is_fallback boolean not null default false,
  acknowledged_at timestamptz,
  created_at timestamptz not null default now()
);
create index weekly_cards_user_created on public.weekly_cards (user_id, created_at desc);

-- HELPERS
create or replace function public.is_accepted_follower(viewer uuid, owner uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.follows
                 where follower_id = viewer and followee_id = owner and status = 'accepted');
$$;

create or replace function public.are_friends(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_accepted_follower(a, b) and public.is_accepted_follower(b, a);
$$;

create or replace function public.can_view_post(p_post_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.posts p where p.id = p_post_id and
    (p.user_id = auth.uid() or (p.visibility = 'followers' and public.is_accepted_follower(auth.uid(), p.user_id))));
$$;

create or replace function public.can_view_progress(p_owner uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
    p_owner = auth.uid() or (
      public.is_accepted_follower(auth.uid(), p_owner) and
      exists (select 1 from public.profile_settings s
              where s.user_id = p_owner and s.default_visibility = 'followers')));
$$;

-- NEW USER TRIGGER
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare base text;
begin
  base := left(regexp_replace(lower(split_part(new.email, '@', 1)), '[^a-z0-9_]', '', 'g'), 14);
  if char_length(base) < 3 then base := 'lifter'; end if;
  insert into public.profiles (id, username, display_name)
  values (new.id, base || '_' || substr(md5(new.id::text), 1, 5),
          coalesce(new.raw_user_meta_data->>'display_name', base));
  insert into public.profile_settings (user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS
alter table public.profiles         enable row level security;
alter table public.profile_settings enable row level security;
alter table public.exercises        enable row level security;
alter table public.lift_logs        enable row level security;
alter table public.body_logs        enable row level security;
alter table public.follows          enable row level security;
alter table public.checkins         enable row level security;
alter table public.posts            enable row level security;
alter table public.comments         enable row level security;
alter table public.ai_runs          enable row level security;
alter table public.weekly_cards     enable row level security;

create policy profiles_select on public.profiles for select to authenticated using (true);
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy settings_select on public.profile_settings for select to authenticated using (user_id = auth.uid());
create policy settings_update on public.profile_settings for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy exercises_select on public.exercises for select to authenticated using (true);

create policy lift_select on public.lift_logs for select to authenticated using (user_id = auth.uid());
create policy lift_insert on public.lift_logs for insert to authenticated with check (user_id = auth.uid());
create policy lift_update on public.lift_logs for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy lift_delete on public.lift_logs for delete to authenticated using (user_id = auth.uid());

create policy body_select on public.body_logs for select to authenticated using (user_id = auth.uid());
create policy body_insert on public.body_logs for insert to authenticated with check (user_id = auth.uid());
create policy body_update on public.body_logs for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy body_delete on public.body_logs for delete to authenticated using (user_id = auth.uid());

create policy follows_select on public.follows for select to authenticated
  using (follower_id = auth.uid() or followee_id = auth.uid());
create policy follows_insert on public.follows for insert to authenticated
  with check (follower_id = auth.uid() and status = 'pending');
create policy follows_update on public.follows for update to authenticated
  using (followee_id = auth.uid()) with check (followee_id = auth.uid() and status = 'accepted');
create policy follows_delete on public.follows for delete to authenticated
  using (follower_id = auth.uid() or followee_id = auth.uid());
revoke update on public.follows from authenticated;
grant update (status, responded_at) on public.follows to authenticated;

create policy posts_select on public.posts for select to authenticated using (
  user_id = auth.uid() or (visibility = 'followers' and public.is_accepted_follower(auth.uid(), user_id)));
create policy posts_insert on public.posts for insert to authenticated with check (
  user_id = auth.uid()
  and (lift_log_id is null or exists (select 1 from public.lift_logs l where l.id = lift_log_id and l.user_id = auth.uid()))
  and (body_log_id is null or exists (select 1 from public.body_logs b where b.id = body_log_id and b.user_id = auth.uid()))
  and (checkin_id  is null or exists (select 1 from public.checkins  c where c.id = checkin_id  and c.user_id = auth.uid())));
create policy posts_update on public.posts for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy posts_delete on public.posts for delete to authenticated using (user_id = auth.uid());

create policy checkins_select on public.checkins for select to authenticated using (
  user_id = auth.uid() or exists (
    select 1 from public.posts p where p.checkin_id = checkins.id and p.visibility = 'followers'
      and public.is_accepted_follower(auth.uid(), p.user_id)));
create policy checkins_insert on public.checkins for insert to authenticated with check (
  user_id = auth.uid()
  and checkin_date = (now() at time zone 'Europe/Madrid')::date
  and photo_path like auth.uid()::text || '/%');
create policy checkins_delete on public.checkins for delete to authenticated using (user_id = auth.uid());

create policy comments_select on public.comments for select to authenticated using (public.can_view_post(post_id));
create policy comments_insert on public.comments for insert to authenticated
  with check (author_id = auth.uid() and public.can_view_post(post_id));
create policy comments_delete on public.comments for delete to authenticated using (
  author_id = auth.uid() or exists (select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid()));

create policy ai_runs_select on public.ai_runs for select to authenticated using (user_id = auth.uid());
-- no insert policy: only service role writes ai_runs

create policy weekly_cards_select on public.weekly_cards for select to authenticated using (user_id = auth.uid());
create policy weekly_cards_update on public.weekly_cards for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke update on public.weekly_cards from authenticated;
grant update (acknowledged_at) on public.weekly_cards to authenticated;

-- RPCs (privacy-masking read paths)
create or replace function public.get_feed(p_before timestamptz default now(), p_limit int default 20)
returns table (
  post_id uuid, kind public.post_kind, caption text, visibility public.visibility, created_at timestamptz,
  author_id uuid, username text, display_name text, is_me boolean, kg_hidden boolean,
  exercise_name text, sets smallint, reps smallint, weight_kg numeric, e1rm_kg numeric, progress_pct numeric,
  bodyweight_kg numeric, bodyweight_change_pct numeric,
  checkin_photo_path text, checkin_date date, comment_count bigint)
language sql stable security definer set search_path = public as $$
  select p.id, p.kind, p.caption, p.visibility, p.created_at,
    pr.id, pr.username, pr.display_name, p.user_id = auth.uid(),
    (s.hide_absolute_kg and p.user_id <> auth.uid()),
    e.name, l.sets, l.reps,
    case when s.hide_absolute_kg and p.user_id <> auth.uid() then null else l.weight_kg end,
    case when s.hide_absolute_kg and p.user_id <> auth.uid() then null else l.e1rm_kg end,
    case when l.id is not null then round(100 * (l.e1rm_kg / nullif(fl.e1rm_kg, 0) - 1), 1) end,
    case when s.hide_absolute_kg and p.user_id <> auth.uid() then null else b.weight_kg end,
    case when b.id is not null then round(100 * (b.weight_kg / nullif(fb.weight_kg, 0) - 1), 1) end,
    c.photo_path, c.checkin_date,
    (select count(*) from public.comments cm where cm.post_id = p.id)
  from public.posts p
  join public.profiles pr on pr.id = p.user_id
  join public.profile_settings s on s.user_id = p.user_id
  left join public.lift_logs l on l.id = p.lift_log_id
  left join public.exercises e on e.id = l.exercise_id
  left join lateral (select l2.e1rm_kg from public.lift_logs l2
                     where l2.user_id = l.user_id and l2.exercise_id = l.exercise_id
                     order by l2.performed_on, l2.created_at limit 1) fl on true
  left join public.body_logs b on b.id = p.body_log_id
  left join lateral (select b2.weight_kg from public.body_logs b2
                     where b2.user_id = b.user_id order by b2.logged_on limit 1) fb on true
  left join public.checkins c on c.id = p.checkin_id
  where auth.uid() is not null
    and p.created_at < p_before
    and (p.user_id = auth.uid() or (p.visibility = 'followers' and public.is_accepted_follower(auth.uid(), p.user_id)))
  order by p.created_at desc
  limit least(greatest(p_limit, 1), 50);
$$;

create or replace function public.get_profile_summary(p_username text)
returns table (
  id uuid, username text, display_name text, bio text, is_me boolean,
  my_follow_status public.follow_status, their_follow_status public.follow_status,
  followers_count bigint, following_count bigint,
  can_view_progress boolean, kg_hidden boolean,
  goal_type public.goal_type, goal_text text, target_date date, checked_in_today boolean)
language sql stable security definer set search_path = public as $$
  select pr.id, pr.username, pr.display_name, pr.bio, pr.id = auth.uid(),
    (select f.status from public.follows f where f.follower_id = auth.uid() and f.followee_id = pr.id),
    (select f.status from public.follows f where f.follower_id = pr.id and f.followee_id = auth.uid()),
    (select count(*) from public.follows f where f.followee_id = pr.id and f.status = 'accepted'),
    (select count(*) from public.follows f where f.follower_id = pr.id and f.status = 'accepted'),
    public.can_view_progress(pr.id),
    (s.hide_absolute_kg and pr.id <> auth.uid()),
    case when public.can_view_progress(pr.id) then s.goal_type end,
    case when public.can_view_progress(pr.id) then s.goal_text end,
    case when public.can_view_progress(pr.id) then s.target_date end,
    case when public.can_view_progress(pr.id) then exists (
      select 1 from public.checkins c where c.user_id = pr.id
        and c.checkin_date = (now() at time zone 'Europe/Madrid')::date) end
  from public.profiles pr join public.profile_settings s on s.user_id = pr.id
  where auth.uid() is not null and pr.username = lower(p_username);
$$;

-- series: 'lift' = best e1rm per day per exercise; 'bodyweight' = weight per day.
-- unit 'kg', or 'pct' (% vs first entry) when owner hides kg and viewer is not owner.
create or replace function public.get_progress_series(p_user_id uuid)
returns table (series text, exercise_id smallint, exercise_name text, day date, value numeric, unit text)
language sql stable security definer set search_path = public as $$
  with ok as (select public.can_view_progress(p_user_id) as allowed,
                     (select hide_absolute_kg from public.profile_settings where user_id = p_user_id)
                       and p_user_id <> auth.uid() as hidden),
  lifts as (select l.exercise_id, l.performed_on as day, max(l.e1rm_kg) as v
            from public.lift_logs l where l.user_id = p_user_id group by 1, 2),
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

-- PR comparison among self + mutual accepted follows whose profile is shared with followers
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
    from public.lift_logs l join visible v on v.uid = l.user_id group by 1, 2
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

revoke execute on function public.get_feed(timestamptz, int), public.get_profile_summary(text),
  public.get_progress_series(uuid), public.get_pr_comparison() from public, anon;
grant execute on function public.get_feed(timestamptz, int), public.get_profile_summary(text),
  public.get_progress_series(uuid), public.get_pr_comparison() to authenticated;

-- STORAGE: private bucket, path = {user_id}/{yyyy-mm-dd}-{rand}.jpg
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('checkins', 'checkins', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy checkins_obj_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'checkins' and (storage.foldername(name))[1] = auth.uid()::text);
create policy checkins_obj_select on storage.objects for select to authenticated using (
  bucket_id = 'checkins' and (
    (storage.foldername(storage.objects.name))[1] = auth.uid()::text
    or exists (select 1 from public.checkins c join public.posts p on p.checkin_id = c.id
               where c.photo_path = storage.objects.name and p.visibility = 'followers'
                 and public.is_accepted_follower(auth.uid(), c.user_id))));
create policy checkins_obj_delete on storage.objects for delete to authenticated
  using (bucket_id = 'checkins' and (storage.foldername(name))[1] = auth.uid()::text);
