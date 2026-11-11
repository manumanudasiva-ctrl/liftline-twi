alter type public.visibility add value if not exists 'public';

alter table public.checkins
  add column if not exists visibility public.visibility not null default 'private';

-- Keep photos that were already shared through a followers post visible to those followers.
update public.checkins c
set visibility = 'followers'
where c.visibility = 'private'
  and exists (
    select 1 from public.posts p
    where p.checkin_id = c.id and p.visibility = 'followers'
  );

alter table public.lift_logs
  add column if not exists checkin_id uuid references public.checkins(id) on delete set null;

alter table public.body_logs
  add column if not exists checkin_id uuid references public.checkins(id) on delete set null;

create index if not exists checkins_visibility_created
  on public.checkins (visibility, created_at desc);
create index if not exists lift_logs_checkin_id
  on public.lift_logs (checkin_id) where checkin_id is not null;
create index if not exists body_logs_checkin_id
  on public.body_logs (checkin_id) where checkin_id is not null;
create index if not exists posts_visibility_created
  on public.posts (visibility, created_at desc);

create or replace function public.can_view_checkin(p_checkin_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (
    select 1
    from public.checkins c
    where c.id = p_checkin_id
      and (
        c.user_id = auth.uid()
        or c.visibility::text = 'public'
        or (
          c.visibility::text = 'followers'
          and public.is_accepted_follower(auth.uid(), c.user_id)
        )
      )
  );
$$;

create or replace function public.can_view_post(p_post_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.posts p
    where p.id = p_post_id
      and auth.uid() is not null
      and (
        p.user_id = auth.uid()
        or p.visibility::text = 'public'
        or (
          p.visibility::text = 'followers'
          and public.is_accepted_follower(auth.uid(), p.user_id)
        )
      )
  );
$$;

revoke execute on function public.can_view_checkin(uuid),
  public.can_view_post(uuid) from public, anon;
grant execute on function public.can_view_checkin(uuid),
  public.can_view_post(uuid) to authenticated;

drop policy if exists posts_select on public.posts;
create policy posts_select on public.posts for select to authenticated using (
  user_id = auth.uid()
  or visibility::text = 'public'
  or (visibility::text = 'followers' and public.is_accepted_follower(auth.uid(), user_id))
);

drop policy if exists checkins_select on public.checkins;
create policy checkins_select on public.checkins for select to authenticated
  using (public.can_view_checkin(id));

drop policy if exists checkins_insert on public.checkins;
create policy checkins_insert on public.checkins for insert to authenticated with check (
  user_id = auth.uid()
  and checkin_date = (now() at time zone 'Europe/Madrid')::date
  and photo_path like auth.uid()::text || '/%'
);

drop policy if exists checkins_delete on public.checkins;
create policy checkins_delete on public.checkins for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists lift_insert on public.lift_logs;
create policy lift_insert on public.lift_logs for insert to authenticated with check (
  user_id = auth.uid()
  and (
    checkin_id is null
    or exists (
      select 1 from public.checkins c
      where c.id = checkin_id and c.user_id = auth.uid()
    )
  )
);

drop policy if exists lift_update on public.lift_logs;
create policy lift_update on public.lift_logs for update to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and (
      checkin_id is null
      or exists (
        select 1 from public.checkins c
        where c.id = checkin_id and c.user_id = auth.uid()
      )
    )
  );

drop policy if exists body_insert on public.body_logs;
create policy body_insert on public.body_logs for insert to authenticated with check (
  user_id = auth.uid()
  and (
    checkin_id is null
    or exists (
      select 1 from public.checkins c
      where c.id = checkin_id and c.user_id = auth.uid()
    )
  )
);

drop policy if exists body_update on public.body_logs;
create policy body_update on public.body_logs for update to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and (
      checkin_id is null
      or exists (
        select 1 from public.checkins c
        where c.id = checkin_id and c.user_id = auth.uid()
      )
    )
  );

drop policy if exists checkins_obj_insert on storage.objects;
create policy checkins_obj_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'checkins'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists checkins_obj_select on storage.objects;
create policy checkins_obj_select on storage.objects for select to authenticated using (
  bucket_id = 'checkins'
  and exists (
    select 1
    from public.checkins c
    where c.photo_path = storage.objects.name
      and public.can_view_checkin(c.id)
  )
);

drop policy if exists checkins_obj_delete on storage.objects;
create policy checkins_obj_delete on storage.objects for delete to authenticated using (
  bucket_id = 'checkins'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop function if exists public.get_feed(timestamptz, int);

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

create or replace function public.get_checkin_dates(p_user_id uuid, p_start date, p_end date)
returns table (checkin_date date)
language sql stable security definer set search_path = public as $$
  select c.checkin_date
  from public.checkins c
  where c.user_id = p_user_id
    and c.checkin_date between p_start and p_end
    and public.can_view_progress(p_user_id)
    and (c.visibility::text <> 'private' or c.user_id = auth.uid())
  order by c.checkin_date;
$$;

revoke execute on function public.get_feed(timestamptz, int),
  public.get_checkin_dates(uuid, date, date) from public, anon;
grant execute on function public.get_feed(timestamptz, int),
  public.get_checkin_dates(uuid, date, date) to authenticated;
