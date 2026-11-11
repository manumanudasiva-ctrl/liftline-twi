-- L14: standalone daily check-ins and explicit progress posts.
-- Existing check-ins, legacy posts, and nullable checkin_id links remain valid.

alter type public.post_kind add value if not exists 'milestone';
alter type public.post_kind add value if not exists 'goal';

alter table public.posts
  add column if not exists text text,
  add column if not exists photo_path text;

alter table public.posts drop constraint if exists posts_check;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.posts'::regclass
      and conname = 'posts_content_check'
  ) then
    alter table public.posts add constraint posts_content_check check (
      (
        kind::text = 'lift'
        and lift_log_id is not null
        and body_log_id is null
        and checkin_id is null
      )
      or (
        kind::text = 'bodyweight'
        and body_log_id is not null
        and lift_log_id is null
        and checkin_id is null
      )
      or (
        kind::text = 'checkin'
        and checkin_id is not null
        and lift_log_id is null
        and body_log_id is null
      )
      or (
        kind::text in ('pr', 'milestone', 'goal')
        and body_log_id is null
        and checkin_id is null
        and (
          lift_log_id is not null
          or nullif(btrim(text), '') is not null
          or photo_path is not null
          or nullif(btrim(caption), '') is not null
        )
      )
    );
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.posts'::regclass
      and conname = 'posts_text_length_check'
  ) then
    alter table public.posts add constraint posts_text_length_check
      check (text is null or char_length(text) <= 500);
  end if;
end $$;

create index if not exists posts_photo_path_idx
  on public.posts (photo_path) where photo_path is not null;

-- SELECT deliberately evaluates the row being checked. This keeps
-- INSERT ... RETURNING / insert().select() compatible.
drop policy if exists posts_select on public.posts;
create policy posts_select on public.posts for select to authenticated using (
  user_id = auth.uid()
  or visibility::text = 'public'
  or (
    visibility::text = 'followers'
    and public.is_accepted_follower(auth.uid(), user_id)
  )
);

drop policy if exists posts_insert on public.posts;
create policy posts_insert on public.posts for insert to authenticated with check (
  user_id = auth.uid()
  and (lift_log_id is null or exists (
    select 1 from public.lift_logs l
    where l.id = lift_log_id and l.user_id = auth.uid()
  ))
  and (body_log_id is null or exists (
    select 1 from public.body_logs b
    where b.id = body_log_id and b.user_id = auth.uid()
  ))
  and (checkin_id is null or exists (
    select 1 from public.checkins c
    where c.id = checkin_id and c.user_id = auth.uid()
  ))
  and (photo_path is null or photo_path like auth.uid()::text || '/%')
);

drop policy if exists posts_update on public.posts;
create policy posts_update on public.posts for update to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and (lift_log_id is null or exists (
      select 1 from public.lift_logs l
      where l.id = lift_log_id and l.user_id = auth.uid()
    ))
    and (body_log_id is null or exists (
      select 1 from public.body_logs b
      where b.id = body_log_id and b.user_id = auth.uid()
    ))
    and (checkin_id is null or exists (
      select 1 from public.checkins c
      where c.id = checkin_id and c.user_id = auth.uid()
    ))
    and (photo_path is null or photo_path like auth.uid()::text || '/%')
  );

drop policy if exists posts_delete on public.posts;
create policy posts_delete on public.posts for delete to authenticated
  using (user_id = auth.uid());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-photos', 'post-photos', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists post_photos_obj_insert on storage.objects;
create policy post_photos_obj_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'post-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists post_photos_obj_select on storage.objects;
create policy post_photos_obj_select on storage.objects for select to authenticated using (
  bucket_id = 'post-photos'
  and exists (
    select 1 from public.posts p
    where p.photo_path = storage.objects.name
      and public.can_view_post(p.id)
  )
);

drop policy if exists post_photos_obj_delete on storage.objects;
create policy post_photos_obj_delete on storage.objects for delete to authenticated using (
  bucket_id = 'post-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop function if exists public.get_feed(timestamptz, int);
drop function if exists public.get_feed(timestamptz, int, uuid);

create function public.get_feed(
  p_before timestamptz default now(),
  p_limit int default 20,
  p_post_id uuid default null
)
returns table (
  post_id uuid, kind public.post_kind, caption text, text text, photo_path text,
  visibility public.visibility, created_at timestamptz,
  author_id uuid, username text, display_name text, is_me boolean, kg_hidden boolean,
  category text, exercise_name text, sets smallint, reps smallint, weight_kg numeric, e1rm_kg numeric,
  duration_minutes integer, distance_km numeric, progress_pct numeric,
  bodyweight_kg numeric, bodyweight_change_pct numeric,
  checkin_photo_path text, checkin_date date, comment_count bigint)
language sql stable security definer set search_path = public as $$
  select p.id, p.kind, p.caption, p.text, p.photo_path, p.visibility, p.created_at,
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
    case when public.can_view_checkin(c.id) then c.photo_path end,
    c.checkin_date,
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
  left join public.checkins c on c.id = coalesce(p.checkin_id, l.checkin_id, b.checkin_id)
  where auth.uid() is not null
    and p.created_at < p_before
    and (
      (p_post_id is null and p.kind::text <> 'checkin')
      or p.id = p_post_id
    )
    and (
      p.user_id = auth.uid()
      or p.visibility::text = 'public'
      or (
        p.visibility::text = 'followers'
        and public.is_accepted_follower(auth.uid(), p.user_id)
      )
    )
  order by p.created_at desc
  limit least(greatest(p_limit, 1), 50);
$$;

create or replace function public.get_today_checkins()
returns table (
  checkin_id uuid, checkin_date date, photo_path text, visibility public.visibility,
  author_id uuid, username text, display_name text, avatar_url text, is_me boolean
)
language sql stable security definer set search_path = public as $$
  select c.id, c.checkin_date, c.photo_path, c.visibility,
    pr.id, pr.username, pr.display_name, pr.avatar_url, c.user_id = auth.uid() as is_me
  from public.checkins c
  join public.profiles pr on pr.id = c.user_id
  where auth.uid() is not null
    and c.checkin_date = (now() at time zone 'Europe/Madrid')::date
    and (
      c.user_id = auth.uid()
      or (
        public.is_accepted_follower(auth.uid(), c.user_id)
        and (
          c.visibility::text = 'public'
          or c.visibility::text = 'followers'
        )
      )
    )
  order by is_me desc, c.created_at desc;
$$;

create or replace function public.get_my_checkin_streak()
returns integer
language sql stable security definer set search_path = public as $$
  with ranked as (
    select c.checkin_date,
      row_number() over (order by c.checkin_date desc) - 1 as days_back
    from public.checkins c
    where c.user_id = auth.uid()
      and c.checkin_date <= (now() at time zone 'Europe/Madrid')::date
  )
  select count(*)::integer
  from ranked
  where checkin_date = (now() at time zone 'Europe/Madrid')::date - days_back::integer;
$$;

revoke execute on function public.get_feed(timestamptz, int, uuid),
  public.get_today_checkins(), public.get_my_checkin_streak() from public, anon;
grant execute on function public.get_feed(timestamptz, int, uuid),
  public.get_today_checkins(), public.get_my_checkin_streak() to authenticated;
