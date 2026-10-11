# Reviewer notes (read first)

*Generated with `claude-opus-5-5` on Fri 9 Oct 2026, then reviewed by Grok Bot. The plan itself starts below the line. These notes override it where they conflict.*

**Verdict:** The plan is buildable and well scoped for the 15 Oct video. The full schema and RLS land on day 1, every layer has runnable tests, and each brief is self-contained. It is still tight: one layer per day leaves no slack, and Layer 0 must be finished **today (Fri 9 Oct)**.

## Fixes to apply when handing out briefs

1. **App AI key ≠ planning key.** The Anthropic key was used only to write this plan. In Layer 5 set `AI_PROVIDER=openai` and use the university OpenAI credits for `AI_API_KEY` / `AI_MODEL`, unless Manuel decides otherwise.
2. **Supabase key names.** New Supabase projects issue *publishable* and *secret* keys. Map publishable → `NEXT_PUBLIC_SUPABASE_ANON_KEY` and secret → `SUPABASE_SERVICE_ROLE_KEY`. Add this line to the L0 brief.
3. **Seeded post timestamps (L6).** The seed must set `posts.created_at` (and `comments.created_at`) to the log or check-in date. If it doesn't, all 8 weeks of posts show as "just now" and the feed looks fake. Add to L6 step e/f/g.
4. **Live PR on camera (storyboard #3).** Maya's seeded bench best e1RM must stay below the live entry (3×5 @ 70 → e1RM 81.7). Cap Maya's seeded bench at 3×5 @ 67.5, or log 72.5 live. Add to L6 step e.
5. **"Verified" wording.** `capture="environment"` doesn't stop people choosing a gallery photo, and the backup plan already relies on that. Label it **"Same-day check-in"**, or keep "Verified" but say "in-app, same day, one per day" in the video and AI/ethics doc. Don't overclaim in a graded ethics context.
6. **Date defaults.** `lift_logs.performed_on` and `body_logs.logged_on` default to `current_date` (UTC). The app always sends a Madrid date, so this is fine. Agents must not rely on the DB default.
7. **Backdated logs and PRs.** PR detection compares against the all-time max, not the max *before that date*. That's acceptable for the demo. Don't spend time on it.
8. **Next.js 15 pin** is intentional for stability with `@supabase/ssr`. Don't let an agent "upgrade" to 16 mid-week.

## Scope check vs brief
- **In, and present:** auth/profile/goals/privacy, lift and bodyweight logs with charts, follows/feed, 3-tag comments, daily photo check-in, friend PR comparison, AI weekly card with an `ai_runs` disclosure log, seed data, and PWA.
- **Out, and correctly absent:** planner, games, running/calisthenics, wearables, population averages.
- **Silently dropped from the original MVP:** the nutrition note log and the AI comment copilot. The storyboard calls the copilot "roadmap"; that's fine for 15 Oct, but say so in the video.

## Schedule realism (6 days)
| Day | Risk | Mitigation |
|---|---|---|
| Fri (L0) | Human setup (Supabase, Vercel, env vars, email-confirm off) blocks the agent | Do the setup *before* sending the L0 brief |
| Sat/Sun (L1–L2) | Weekend availability for review | One named reviewer per day |
| Tue (L4 + L5) | Two layers in one day | Run L4 and L5 in parallel; they don't depend on each other |
| Wed (L6) | Gym photos needed for seed | Team supplies 8 photos by Tue night |
| Thu | Record only | Re-seed before the final take |

If a gate slips more than half a day, apply the cut-lines at the bottom in order. **Never cut:** tagged comments, private-by-default plus hide-kg, charts and PR, same-day check-in, AI card plus log.

## Review loop (per layer)
1. Send the layer's coding brief verbatim (plus the fixes above that apply to it).
2. When it's done, run its acceptance tests on the Vercel URL, including the RLS negative tests.
3. Only then send the next layer.

---

# Lifter Progress Network: 6-Day Build Plan for the S6 Working-Demo Video

**Working name:** LiftLine (rename freely)
**Window:** Fri 9 Oct to Thu 15 Oct 2026
**Output:** a 3–4 min working-demo video

---

## 1. Overview

We build a mobile-first PWA in seven sequential layers (L0–L6). Each layer is merged, deployed to Vercel and checked by a reviewer before the next brief goes out.

The video has to prove four differentiators:

1. **Profile is the progress.** Strength and bodyweight charts plus PRs live on the profile.
2. **Structured feedback.** Every comment carries a tag: form tip, encouragement or nutrition idea.
3. **Privacy that respects the user.** Profiles are private by default, follows need approval, and absolute kg can be hidden.
4. **Anti-faking and AI.** A daily verified photo check-in, and an AI weekly card whose every call is logged for disclosure.

### Assumptions

- There is one Supabase project (EU region), used for both dev and demo, and one Vercel project linked to GitHub `main`.
- Login is email + password, with **email confirmation turned OFF** (avoids demo friction).
- Units are kg only.
  - Estimated 1RM uses Epley: `e1rm = weight × (1 + reps/30)`.
  - Timezone is `Europe/Madrid`.
- Lift log granularity is one row per exercise entry: `sets × reps @ weight`. There is no per-set JSON.
- `profile_settings.default_visibility` does double duty:
  - It sets the **profile visibility**, i.e. whether accepted followers can see your charts, goals and PRs.
  - It is the **default for new posts**.
- The "friend group" for PR comparison means **mutual accepted follows**.
- Hidden-kg users show:
  - % change vs their first log on feed and charts;
  - a ×bodyweight ratio plus % progress on the compare page.
- Privacy-sensitive reads by other users go through **`SECURITY DEFINER` RPCs that mask kg**. Raw `lift_logs` and `body_logs` are owner-only under RLS. Postgres RLS cannot hide columns, so this split is deliberate.
- AI is called through plain `fetch` (no SDK) against OpenAI or Anthropic, selected by an env var.
  - Every call is written to `ai_runs` via the service-role client.
  - If the provider fails, a deterministic fallback card is produced and logged.
- Next.js is pinned to **15.x**, so `middleware.ts` and the `@supabase/ssr` docs apply as written.
- The team consists of coding agents plus one human reviewer per layer. Humans own the Supabase, Vercel and AI-key setup.

### Calendar

| Day | Layer(s) | Reviewer gate by |
|---|---|---|
| **Fri 9 Oct** | L0: scaffold, full schema + RLS + storage, Vercel pipeline | 21:00 |
| **Sat 10 Oct** | L1: auth, onboarding, profile, goals, privacy settings, app shell | 20:00 |
| **Sun 11 Oct** | L2: lift + bodyweight logging, PR detection, charts | 20:00 |
| **Mon 12 Oct** | L3: follows (request/approve), feed, tagged comments | 20:00 |
| **Tue 13 Oct** | L4 (AM): photo check-in + PR comparison; L5 (PM): AI weekly card + AI log | L4 14:00 / L5 21:00 |
| **Wed 14 Oct** | L6: seed script, empty/loading states, PWA, demo script, full dry-run recording | 18:00 (dry-run video exists) |
| **Thu 15 Oct** | **Record and edit only.** No feature merges; hotfixes only on a branch. Submit. | — |

---

## Layer 0: Scaffold, Schema, RLS, Deploy Pipeline (Fri 9 Oct)

**Goal:** A deployed, empty Next.js app connected to Supabase, with the complete schema, RLS policies, storage bucket and RPCs for every later layer.

### Deliverables

**Repo layout**
```
package.json                         # scripts: dev, build, lint, typecheck, db:types, seed
.env.example
supabase/config.toml
supabase/migrations/20261009000000_init.sql   # FULL SQL below
supabase/tests/rls_smoke.sql
src/middleware.ts
src/lib/supabase/{client.ts,server.ts,admin.ts,middleware.ts}
src/lib/types/db.ts                  # generated
src/lib/env.ts                       # zod-validated env
src/app/layout.tsx, src/app/page.tsx # placeholder "LiftLine"
src/app/api/health/route.ts          # GET → {ok:true, db:true, exercises:n}
docs/README-dev.md
```

**Database (all in one migration)**
- Enums: `visibility`, `follow_status`, `comment_tag`, `post_kind`, `goal_type`
- Tables: `profiles`, `profile_settings`, `exercises` (seeded), `lift_logs`, `body_logs`, `follows`, `checkins`, `posts`, `comments`, `ai_runs`, `weekly_cards`
- Helpers: `is_accepted_follower`, `are_friends`, `can_view_post`, `can_view_progress`
- Trigger: `handle_new_user`
- RPCs: `get_feed`, `get_profile_summary`, `get_progress_series`, `get_pr_comparison`
- Storage: private bucket `checkins` plus its policies

**Env vars** (Vercel and `.env.local`): see the brief.

### Acceptance tests

```bash
npm ci && npm run lint && npx tsc --noEmit && npm run build
npx supabase db push            # applies cleanly; re-run says "up to date"
npm run db:types && git diff --exit-code src/lib/types/db.ts
curl -s https://<app>.vercel.app/api/health    # {"ok":true,"db":true,"exercises":8}
```

**Schema check** (SQL editor):
```sql
select tablename, rowsecurity from pg_tables where schemaname='public' order by 1;  -- all true
select count(*) from public.exercises;  -- 8
select id, public from storage.buckets where id='checkins';  -- public=false
```

**RLS negative test** (`supabase/tests/rls_smoke.sql`)
1. Create two users in Auth → Users. The trigger creates their profiles.
2. As user A (via SQL with `service_role`), insert a `lift_log` for A.
3. Run:
   ```sql
   begin; set local role authenticated;
   select set_config('request.jwt.claims', '{"sub":"<B_ID>","role":"authenticated"}', true);
   select count(*) from public.lift_logs;                -- expect 0
   select count(*) from public.profile_settings;         -- expect 1 (B's own)
   select count(*) from public.get_progress_series('<A_ID>'); -- expect 0
   rollback;
   ```

**Anonymous access test**
```bash
curl "$SUPABASE_URL/rest/v1/profiles?select=*" -H "apikey: $ANON"
```
Expect `[]`, or a permission error (profiles are readable only by the `authenticated` role).

### Dependencies (human setup)

1. Create the Supabase project in an EU region.
2. Auth → Providers → Email: **disable "Confirm email"**.
3. Set Site URL to the Vercel URL. Add `http://localhost:3000/**` and `https://<app>.vercel.app/**` as redirect URLs.
4. Create a Vercel project from the GitHub repo and add all env vars.
5. Run `npx supabase login && npx supabase link --project-ref <ref>`.
6. Pick the AI provider and get the key (needed by L5; set it now).

### Coding brief: Layer 0

~~~text
ROLE: You are a coding agent building Layer 0 of "LiftLine", a mobile-first PWA social network for lifters
(profile = progress; structured comments instead of likes). University demo, deadline in 6 days.

STACK (fixed): Next.js 15.x App Router + TypeScript (strict) + Tailwind CSS; deploy on Vercel;
Supabase (Auth, Postgres, Storage, RLS) via @supabase/supabase-js and @supabase/ssr; zod for validation.
Pin next@15. Use npm. src/ directory layout. No other UI framework (no shadcn needed; plain Tailwind).

WHAT EXISTS: an empty GitHub repo linked to Vercel; a Supabase project linked via `npx supabase link`.

BUILD:
1. `npx create-next-app@15 . --ts --tailwind --eslint --app --src-dir --import-alias "@/*"`.
2. package.json scripts:
   "dev","build","start","lint",
   "typecheck": "tsc --noEmit",
   "db:types": "supabase gen types typescript --linked --schema public > src/lib/types/db.ts",
   "seed": "tsx scripts/seed.ts" (script file created in a later layer; add tsx as devDependency now).
3. src/lib/env.ts: zod-parse env. Public: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY.
   Server-only (import "server-only"): SUPABASE_SERVICE_ROLE_KEY, AI_PROVIDER ("openai"|"anthropic"),
   AI_API_KEY, AI_MODEL, APP_TIMEZONE (default "Europe/Madrid"). Server vars may be optional at build time
   but must throw when accessed if missing.
4. .env.example listing all vars above plus SEED_PASSWORD.
5. Supabase clients:
   - src/lib/supabase/client.ts  -> createBrowserClient<Database>
   - src/lib/supabase/server.ts  -> createServerClient<Database> using `await cookies()` (Next 15)
   - src/lib/supabase/admin.ts   -> service-role client, `import "server-only"`, never imported by client code
   - src/lib/supabase/middleware.ts + src/middleware.ts -> standard @supabase/ssr session refresh
     (matcher excludes _next/static, _next/image, favicon, icons, manifest). No route protection yet.
6. supabase/migrations/20261009000000_init.sql containing EXACTLY the SQL below.
   Run `npx supabase db push`, then `npm run db:types`.
7. src/app/api/health/route.ts: GET, dynamic = "force-dynamic"; uses the admin client to count exercises;
   returns {ok:true, db:true, exercises:n}; on error returns 500 {ok:false, db:false}.
8. src/app/page.tsx: minimal mobile placeholder "LiftLine — progress, not likes".
9. supabase/tests/rls_smoke.sql: the RLS negative-test script (placeholders <A_ID>, <B_ID>) that:
   - inserts one lift_log for A as service role;
   - impersonates B via `set local role authenticated` and set_config('request.jwt.claims', ...);
   - asserts counts of 0 for A's lift_logs and get_progress_series(A);
   - wraps everything in begin/rollback.
10. docs/README-dev.md: setup steps, env vars, how to push migrations, how to run the RLS test.

SQL (apply verbatim):
```sql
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
```

CONSTRAINTS: never expose SUPABASE_SERVICE_ROLE_KEY or AI_API_KEY to client bundles. Don't modify the SQL
semantics; if something fails to apply, fix syntax minimally and document it in docs/README-dev.md.

DEFINITION OF DONE:
- npm run lint, npx tsc --noEmit, npm run build all pass.
- Migration applied; src/lib/types/db.ts generated and committed.
- Vercel deploy green; GET /api/health returns {"ok":true,"db":true,"exercises":8}.
- rls_smoke.sql documented and passes (counts 0).
~~~

---

## Layer 1: Auth, Onboarding, Profile, Goals, Privacy (Sat 10 Oct)

**Goal:** A user can sign up, set a username, goals and privacy (private by default, hide-kg option), and see their own profile inside a mobile app shell.

### Deliverables

**Routes**
- `/login`: sign in / sign up tabs
- `/auth/callback/route.ts`
- `/auth/signout/route.ts` (POST)
- `/onboarding`
- `/settings`
- `/u/[username]`: header only
- Placeholder pages: `/feed`, `/log`, `/checkin`, `/compare`, `/insights`

**Components and middleware**
- `src/components/AppShell.tsx` with a bottom nav: Feed · Log · Check-in · Compare · Me
- Middleware route protection plus the onboarding redirect

**Server actions**
- `src/app/(app)/settings/actions.ts`, shared by onboarding and settings

**Data**
- Uses `profiles`, `profile_settings` and the `get_profile_summary` RPC. No new tables.

### Acceptance tests

- `npm run lint && npx tsc --noEmit && npm run build` passes.
- **Sign-up flow:** sign up as `a@test.dev` → redirected to `/onboarding`.
  - Privacy defaults show **"Private"** and hide-kg **off**.
  - Save → lands on `/u/<username>` with goal shown.
- **Route protection:** visiting `/feed` while logged out redirects to `/login`.
- **Validation:** an invalid username (`AB!`) shows an inline error. A duplicate username shows "taken".
- **Persistence:** toggle hide-kg in `/settings`, then confirm in SQL: `select hide_absolute_kg from profile_settings where user_id='<A>'` → `true`.
- **RLS negative 1:** as B (impersonation SQL), `update profiles set bio='x' where id='<A>'` → 0 rows.
- **RLS negative 2:** as B, `select * from profile_settings where user_id='<A>'` → 0 rows.
- **Privacy masking:** B visits `/u/<A>`. Goal is not shown and the page reads "This profile is private" (`can_view_progress=false`).
- **Mobile layout:** at 390×844 viewport, there is no horizontal scroll.

### Dependencies

L0 merged. Email confirmation disabled in Supabase.

### Coding brief: Layer 1

~~~text
ROLE: Coding agent, Layer 1 of "LiftLine" (mobile-first PWA social network for lifters; profile = progress;
structured comments; private by default).

STACK: Next.js 15 App Router + TypeScript strict + Tailwind; Supabase via @supabase/ssr; zod. Deployed on Vercel.

ALREADY EXISTS (Layer 0):
- src/lib/supabase/{client.ts (browser), server.ts (server, async cookies), admin.ts (service role, server-only),
  middleware.ts}; src/middleware.ts refreshes session; src/lib/types/db.ts (generated Database type); src/lib/env.ts.
- DB tables:
  profiles(id, username unique ^[a-z0-9_]{3,20}$, display_name, bio, avatar_url, onboarded bool, created_at)
    -> readable by any authenticated user, updatable by owner;
  profile_settings(user_id, goal_type enum strength|hypertrophy|fat_loss|recomp|general, goal_text,
    target_bodyweight_kg, target_date, default_visibility enum private|followers (default private),
    hide_absolute_kg bool, updated_at) -> owner-only select/update.
- A trigger creates profiles + profile_settings on signup (username auto-generated, onboarded=false).
- RPC get_profile_summary(p_username text) returns id, username, display_name, bio, is_me, my_follow_status,
  their_follow_status, followers_count, following_count, can_view_progress, kg_hidden, goal_type, goal_text,
  target_date, checked_in_today (goal fields null unless viewer may see progress).

BUILD:
1. Route groups: src/app/(auth)/login/page.tsx; src/app/(app)/layout.tsx wraps pages in AppShell.
2. /login: email+password, tabs "Sign in" / "Create account" (signup captures display_name into user
   metadata `display_name`). Use the browser client; on success router.replace("/feed"). Show errors inline.
3. src/app/auth/callback/route.ts: exchangeCodeForSession then redirect to "/feed" (future-proof for magic link).
   src/app/auth/signout/route.ts: POST → signOut, redirect /login.
4. Middleware protection (extend src/lib/supabase/middleware.ts):
   - Public paths: /login, /auth/*, /api/health, /manifest.webmanifest, /icons/*.
   - No user → redirect /login.
   - User whose profiles.onboarded=false and path != /onboarding → redirect /onboarding.
   - "/" → /feed.
5. /onboarding (single page, 3 sections, one submit):
   (a) username (lowercased, validated), display name, bio;
   (b) goal_type select, goal_text (placeholder "e.g. Bench 100 kg by June"), optional target bodyweight kg,
       optional target date;
   (c) privacy:
       - radio "Private (only you)" [default] vs "Share with approved followers"
         → default_visibility. Helper text: "Followers you approve see your charts, PRs and shared posts."
       - toggle "Hide absolute kg from others" with helper "Others see % progress and ×bodyweight instead."
   Server action saveProfile(formData): zod-validate; update profiles (set onboarded=true) and profile_settings;
   map unique-violation (23505) to "Username taken". Redirect to /u/{username}.
6. /settings: same form prefilled (reuse a ProfileForm component), plus a Sign out button. Saves via the same action.
7. /u/[username]/page.tsx (server component): call get_profile_summary. Render avatar initials circle,
   display name, @username, bio, followers/following counts, goal chip (if visible), a badge "Kg hidden" if
   kg_hidden, and an "Edit profile" link if is_me. If not is_me and !can_view_progress, show a lock card
   "This profile is private". Leave a <section id="progress"> placeholder for charts (Layer 2).
   404 if the RPC returns no row.
8. AppShell: sticky bottom nav, 5 items (Feed /feed, Log /log, Check-in /checkin, Compare /compare,
   Me /u/{myUsername}); the active state is highlighted. Max content width 480px, centered.
   Create placeholder pages for /feed, /log, /checkin, /compare, /insights ("Coming soon").
9. Design: dark theme (zinc-950 bg, lime-400 accent), large tap targets (≥44px), system font.

CONSTRAINTS: server actions or server components for DB writes/reads where possible; never use the
service-role client in this layer. No new tables. Keep components in src/components/.

DEFINITION OF DONE: lint/typecheck/build pass; signup→onboarding→profile works on the Vercel URL on a phone;
privacy defaults private; logged-out access redirects; another user cannot read your settings or goals.
~~~

---

## Layer 2: Lift + Bodyweight Logging, PR Detection, Charts (Sun 11 Oct)

**Goal:** A user logs lifts and bodyweight in under 15 seconds, and their profile shows strength and bodyweight charts plus PRs, masked correctly for other viewers.

### Deliverables

**Pages and actions**
- `/log` with tabs Lift | Bodyweight, plus a recent history list with delete
- `src/app/(app)/log/actions.ts`:
  - `createLiftLog` creates a post of kind `pr` when the new e1RM beats the previous best for that exercise, otherwise kind `lift`.
  - `upsertBodyLog` writes the body log and its post.
  - `deleteLog`.

**Components** (Recharts, client-only)
- `StrengthChart.tsx`
- `BodyweightChart.tsx`
- `PRList.tsx`
- `ProgressSection.tsx`

**Data**
- Profile `#progress` section uses `get_progress_series`.
- Posts are always created; their visibility comes from a "Share with followers" toggle that defaults to `default_visibility`.

### Acceptance tests

- `npm run lint && npx tsc --noEmit && npm run build` passes.
- **PR detection:**
  1. Log Bench 3×5 @ 80 on 1 Oct, 3×5 @ 82.5 on 5 Oct, and 3×5 @ 82.5 on 9 Oct.
  2. The second entry shows a "New PR 🏆" toast.
  3. SQL `select kind from posts order by created_at` → `pr` for entry 2, `lift` for entry 3.
- **Bodyweight upsert:** logging 80.4 then 80.1 on the same day yields one row (upsert).
- **Charts:** `/u/<me>` shows the strength chart (exercise switcher, e1RM line) and the bodyweight line. The PR list shows Bench e1RM 96.3 kg.
- **Masking:** set hide-kg on A, make A follow-shared, and seed an accepted follow B→A via SQL.
  - As B: `select unit from get_progress_series('<A>')` → all `pct`.
  - On A's profile in B's browser, the y-axis shows "% vs first".
- **RLS negative:**
  - As C (no follow), `get_progress_series('<A>')` → 0 rows.
  - As C, `select * from lift_logs` → only C's rows.
- **Validation:** submitting reps=0 or weight=-5 shows a validation error and creates no row.

### Dependencies

L1. `npm i recharts`.

### Coding brief: Layer 2

~~~text
ROLE: Coding agent, Layer 2 of "LiftLine" (mobile-first PWA; lifters' social network where the profile is
the progress; private by default; optional "hide absolute kg").

STACK: Next.js 15 App Router + TS strict + Tailwind; Supabase (@supabase/ssr); zod; add `recharts`.

ALREADY EXISTS:
- Auth, middleware protection, onboarding, /settings, AppShell with bottom nav, /u/[username] header using
  RPC get_profile_summary (fields incl. id, is_me, can_view_progress, kg_hidden). Placeholder /log page.
  Supabase clients in src/lib/supabase/{client,server,admin}.ts; types in src/lib/types/db.ts.
- Tables:
  exercises(id smallint, slug, name, category): 8 rows.
  lift_logs(id, user_id default auth.uid(), exercise_id, performed_on date, sets 1-20, reps 1-50,
    weight_kg 0-600, e1rm_kg GENERATED = weight*(1+reps/30), note, created_at) -> owner-only RLS.
  body_logs(id, user_id, logged_on date, weight_kg 30-300, unique(user_id, logged_on)) -> owner-only.
  posts(id, user_id, kind enum lift|pr|bodyweight|checkin, lift_log_id, body_log_id, checkin_id, caption,
    visibility enum private|followers, created_at). The CHECK requires exactly the matching FK for the kind.
  profile_settings(default_visibility, hide_absolute_kg, ...) -> owner-only.
- RPC get_progress_series(p_user_id uuid) returns rows (series 'lift'|'bodyweight', exercise_id, exercise_name,
  day, value, unit 'kg'|'pct'). Lift value = best e1rm that day; 'pct' = % vs first entry, used when owner
  hides kg and viewer is not owner. Returns 0 rows if the viewer is not allowed.

BUILD:
1. /log page (src/app/(app)/log/page.tsx), tabs "Lift" | "Bodyweight" (query param ?tab=).
   Lift form fields:
   - exercise <select> (from exercises); remember the last used exercise in localStorage;
   - date (default today Europe/Madrid);
   - sets, reps, weight_kg (numeric inputs with inputMode="decimal", +/- 2.5 kg stepper buttons);
   - optional note, optional caption;
   - toggle "Share with followers" defaulting to (default_visibility === 'followers').
   Bodyweight form fields: date, weight_kg, caption, share toggle.
2. Server actions in src/app/(app)/log/actions.ts (zod-validated, using the server client = user's RLS):
   - createLiftLog:
     a. read previous max e1rm_kg for (user, exercise);
     b. insert lift_log (select back e1rm_kg);
     c. isPR = prev is not null && new > prev (the first-ever log is NOT a PR);
     d. insert post {kind: isPR?'pr':'lift', lift_log_id, caption, visibility};
     e. revalidatePath('/log', '/feed', '/u/[username]', 'page');
     f. return {ok, isPR, e1rm}.
   - upsertBodyLog: upsert on (user_id, logged_on); create a post kind 'bodyweight' only if none exists for
     that body_log_id.
   - deleteLiftLog(id) / deleteBodyLog(id): delete (posts cascade).
   Return typed {ok:false, error} on failure; show inline. On PR show the toast "New PR 🏆 e1RM {x} kg".
3. Below the forms: "Recent" list (last 15 lift + bodyweight logs merged by date) with a delete button (confirm).
4. Profile progress section (src/components/progress/ProgressSection.tsx, server component):
   - if summary.can_view_progress, call get_progress_series(summary.id) and pass data to client components:
     a. StrengthChart ("use client", Recharts LineChart, ResponsiveContainer height 220): exercise pill
        switcher limited to exercises with data; x = date (d MMM), y = value; y-axis label "e1RM kg" or
        "% vs first" from unit; dots on points; lime stroke.
     b. BodyweightChart: same, single series; if target_bodyweight_kg exists and is_me, draw a dashed
        ReferenceLine (owner only: read from own profile_settings).
     c. PRList: best value per exercise (max of series); show "kg" or "+x%"; trophy icon.
   - Empty state when no data: "No lifts yet — log your first set" with a link to /log (if is_me).
   - Else show the lock card from Layer 1.
5. All dates: compute "today" in Europe/Madrid (helper src/lib/dates.ts todayMadrid(): 'YYYY-MM-DD').

CONSTRAINTS: no service-role client. Charts must be client components (dynamic import with ssr:false is
fine). Never compute kg masking client-side; trust the RPC output. Mobile 390px width must look good.

DEFINITION OF DONE:
- lint/typecheck/build pass.
- Logging lift/bodyweight works on Vercel; PR detection marks posts.kind='pr' correctly.
- Charts render for self; a follower of a hide-kg user sees % units; a non-follower gets the lock card and the
  RPC returns 0 rows.
~~~

---

## Layer 3: Follows, Feed, Structured Comments (Mon 12 Oct)

**Goal:** Users request/approve follows, see accepted followees' shared progress posts in a feed, and leave comments that must carry one of three tags.

### Deliverables

**Pages**
- `/people`: search, incoming requests (approve/decline), following list
- `/feed`: uses `get_feed`, with "Load more" pagination via `p_before`
- `/p/[id]`: post detail, comments, tag filter, composer
- Follow button on `/u/[username]`

**Actions**
- `src/app/(app)/people/actions.ts`: `requestFollow`, `approveFollow`, `declineOrRemove`, `unfollow`
- `src/app/(app)/p/[id]/actions.ts`: `addComment`, `deleteComment`

**Components**
- `PostCard.tsx`, with variants for lift / pr / bodyweight (checkin placeholder until L4)
- `TagChip.tsx`
- `CommentComposer.tsx`, with a required segmented tag control

### Acceptance tests

- `npm run lint && npx tsc --noEmit && npm run build` passes.
- **Pending follow hides posts:**
  1. B searches A on `/people` and taps Follow. The button reads "Requested".
  2. B's `/feed` does **not** show A's posts.
- **Approval reveals only shared posts:**
  1. A approves on `/people`.
  2. B's feed shows A's posts with visibility `followers` only. A's private posts never appear.
- **Hidden kg in the feed:** with hide-kg on, A's cards for B show "3×5 · +8.2% e1RM" and no kg. A's own feed shows kg.
- **Tag required:** on `/p/<id>`, the send button is disabled with no tag selected.
  - Post a "Form tip"; the comment shows a colored chip.
  - The filter chip "Form tips" filters the list.
- **RLS negative 1:** as C (not a follower of A), run the impersonation SQL
  `insert into comments(post_id, author_id, tag, body) values ('<A_post>', '<C>', 'encouragement', 'hi')`.
  It fails with an RLS violation.
- **RLS negative 2:** as C, `select * from get_feed()` contains no rows from A.
- **No self-approval:** as B, `update follows set status='accepted' where follower_id='<B>' and followee_id='<A>'` → 0 rows.
- **Hidden private post:** visiting `/p/<A_private_post_id>` as B returns 404.

### Dependencies

L2.

### Coding brief: Layer 3

~~~text
ROLE: Coding agent, Layer 3 of "LiftLine" (mobile-first PWA; lifters' social network; profile = progress;
feedback is STRUCTURED: every comment has exactly one tag form_tip | encouragement | nutrition_idea).

STACK: Next.js 15 App Router + TS strict + Tailwind; Supabase (@supabase/ssr); zod.

ALREADY EXISTS:
- Auth/onboarding/settings; AppShell bottom nav (Feed, Log, Check-in, Compare, Me); /log creates lift_logs,
  body_logs and a post per log (kinds lift|pr|bodyweight; visibility private|followers);
  /u/[username] with header (RPC get_profile_summary: id, is_me, my_follow_status, their_follow_status,
  followers_count, following_count, can_view_progress, kg_hidden, goal...) and charts.
- Tables:
  follows(follower_id, followee_id, status pending|accepted, created_at, responded_at; PK pair).
    RLS: select if you are either side; insert only as follower with status 'pending';
    update only by followee, only columns status/responded_at, only to 'accepted';
    delete by either side (decline = delete).
  posts (see above): readable by owner, or by accepted followers if visibility='followers'.
  comments(id, post_id, author_id default auth.uid(), tag comment_tag NOT NULL, body 1-500, created_at).
    RLS: read/insert only if can_view_post(post_id); delete by author or post owner.
  profiles readable by all authenticated users.
- RPC get_feed(p_before timestamptz default now(), p_limit int default 20) returns post_id, kind, caption,
  visibility, created_at, author_id, username, display_name, is_me, kg_hidden, exercise_name, sets, reps,
  weight_kg (null if hidden), e1rm_kg (null if hidden), progress_pct, bodyweight_kg (null if hidden),
  bodyweight_change_pct, checkin_photo_path, checkin_date, comment_count. Includes own posts (any visibility)
  + accepted followees' 'followers' posts.

BUILD:
1. /people (src/app/(app)/people/page.tsx):
   - search box (GET ?q=) → profiles where username ilike or display_name ilike, limit 20, excluding self;
     each row has a FollowButton reflecting state (Follow / Requested / Following);
   - "Requests" section: follows where followee=me and status=pending → Approve / Decline;
   - "Following" and "Followers" lists (accepted) with Unfollow / Remove.
   Add a "People" icon link in the feed header (do not add a 6th nav item).
2. Server actions src/app/(app)/people/actions.ts:
   - requestFollow(targetId): insert {follower_id: me, followee_id: target}; ignore duplicate (23505);
   - approveFollow(followerId): update status='accepted', responded_at=now();
   - declineOrRemove(followerId): delete where follower=followerId and followee=me;
   - unfollow(targetId): delete where follower=me and followee=target.
   revalidatePath on /people, /feed, /u/[username].
3. FollowButton on /u/[username] (when !is_me), using my_follow_status. If their_follow_status='pending',
   also show "Approve request".
4. /feed:
   - server component calls get_feed(); renders a PostCard list;
   - "Load more" button (client) calls get_feed with p_before = last created_at;
   - empty state: "Your feed is quiet. Find training partners →" linking to /people.
5. PostCard (src/components/feed/PostCard.tsx), common header: initials avatar, display name → /u/username,
   relative time, a lock icon if visibility='private' (own posts only). Body by kind:
   - lift: "{exercise} · {sets}×{reps} @ {weight_kg} kg · e1RM {e1rm_kg}"; if kg_hidden:
     "{exercise} · {sets}×{reps} · {progress_pct>=0?'+':''}{progress_pct}% e1RM since start".
   - pr: same as lift with a lime "🏆 PR" banner.
   - bodyweight: "{bodyweight_kg} kg ({change}% since start)" or only the % if hidden.
   - checkin: placeholder "Gym check-in" (Layer 4 adds the photo).
   - caption below; footer: "💬 {comment_count} · Give feedback" → /p/{post_id}.
   There is NO like button anywhere (deliberate product decision).
6. /p/[id]: fetch post via get_feed-equivalent? Simpler: select from posts by id with the user client
   (RLS enforces visibility; 404 if not found), then re-use the card by calling get_feed and filtering is
   acceptable, OR add a small server helper that queries get_feed with p_limit=50 and finds the id.
   Recommended: the posts select (RLS) for existence + get_feed lookup for the masked fields.
   Comments list oldest→newest with TagChip:
   - form_tip = blue "🛠 Form tip";
   - encouragement = lime "💪 Encouragement";
   - nutrition_idea = amber "🥗 Nutrition idea".
   Filter pills (All / 3 tags) via ?tag=.
   CommentComposer (client):
   - required segmented control of 3 tags (none preselected), textarea (max 500, counter),
     submit disabled until tag + body;
   - per-tag placeholder hints ("Cue to try next session…", "What did they do well…",
     "One food/habit idea…").
   Server action addComment validates the tag via zod enum; deleteComment for author/post owner.
7. Use the user's server client only (RLS is the security boundary). No service role.

CONSTRAINTS: don't add likes/reactions. Don't change the DB schema. Mask kg ONLY via RPC fields
(never fetch lift_logs of other users — RLS forbids it anyway).

DEFINITION OF DONE:
- lint/typecheck/build pass.
- Request → approve → feed shows only 'followers' posts.
- Hidden-kg users render as %.
- Comments require a tag and display chips.
- A non-follower cannot see or comment on a post (404 page + RLS error in SQL).
~~~

---

## Layer 4: Daily Photo Check-in + Friend PR Comparison (Tue 13 Oct, AM)

**Goal:** Users post one in-app gym photo per day (shown with a "Verified check-in" badge), and compare PRs with mutual follows while respecting hide-kg.

### Deliverables

**Pages and actions**
- `/checkin` with camera capture, client-side resize, upload to bucket `checkins/{uid}/{date}-{rand}.jpg`, and a server action `createCheckin`
- `/compare`, which calls `get_pr_comparison`, groups by exercise, and has a metric toggle (×BW | progress % | kg)

**Components and libraries**
- `src/lib/storage.ts` `signCheckinUrls(paths[])`: batch `createSignedUrls`, 1 h expiry
- `PostCard` checkin variant: photo plus a "✓ Verified check-in · Tue 13 Oct" badge
- Profile: "Checked in today ✓" badge and a 14-day check-in dot strip

### Acceptance tests

- `npm run lint && npx tsc --noEmit && npm run build` passes.
- **Check-in flow (phone):**
  1. Open `/checkin`; the camera opens. Take a photo, submit.
  2. The card shows with the badge, the feed shows the photo, and the profile shows "Checked in today ✓".
- **One per day:** a second check-in the same day shows "Already checked in today". Only one row exists, and the orphaned upload is deleted (check the Storage UI).
- **Backdating blocked:** as user, `insert into checkins(user_id, checkin_date, photo_path) values ('<me>','2026-10-01','<me>/x.jpg')` → RLS violation.
- **Storage negative:** as C (non-follower), call `supabase.storage.from('checkins').createSignedUrl('<A_ID>/<file>', 60)` from the browser console. It returns an error.
  - Also run as C: `select count(*) from storage.objects where bucket_id='checkins'` → only C's own objects.
- **Compare:** A↔B mutual accepted, D follows A one-way.
  - A's `/compare` shows A and B per exercise; D is absent.
  - B has hide-kg on, so B's kg cell reads "hidden" and ×BW plus progress % show.
  - Empty state shows when there are no mutual follows.
- **Compare, privacy:** a friend with `default_visibility='private'` does not appear.

### Dependencies

L3. Bucket created in L0.

### Coding brief: Layer 4

~~~text
ROLE: Coding agent, Layer 4 of "LiftLine" (mobile-first PWA social network for lifters; private by default;
anti-faking via a daily in-app gym photo check-in; PR comparison among mutual friends only — NO public
leaderboards).

STACK: Next.js 15 App Router + TS strict + Tailwind; Supabase (@supabase/ssr, Storage); zod.

ALREADY EXISTS:
- Auth, profiles, settings (default_visibility private|followers, hide_absolute_kg),
  logging + charts, follows (request/approve), /feed via RPC get_feed, PostCard
  (src/components/feed/PostCard.tsx) with a placeholder for kind 'checkin', /p/[id] comments with tags.
- Tables:
  checkins(id, user_id default auth.uid(), checkin_date date default Madrid-today, photo_path text,
    created_at, unique(user_id, checkin_date)).
    RLS insert requires user_id=me AND checkin_date = Madrid today AND photo_path LIKE '{me}/%'.
    Select: owner, or accepted follower if a 'followers' post references it. Delete: owner.
  posts kind 'checkin' requires checkin_id.
- Storage bucket 'checkins' (private, 5 MB, jpeg/png/webp).
  Policies: insert/delete only under folder '{auth.uid()}/'; select own, or if an accepted-follower-visible
  checkin post references the object.
- get_feed returns checkin_photo_path and checkin_date for checkin posts.
- get_profile_summary returns checked_in_today (null if viewer can't see progress).
- RPC get_pr_comparison() returns rows (exercise_id, exercise_name, user_id, username, display_name, is_me,
  kg_hidden, best_e1rm_kg (null if hidden), bw_ratio (best e1rm / latest bodyweight), progress_pct (best vs
  first e1rm)) for me + mutual accepted follows whose default_visibility='followers'.

BUILD:
1. /checkin (src/app/(app)/checkin/page.tsx):
   - Server part: query my checkin for Madrid today; if it exists, show it (signed URL) with the badge and the
     text "See you tomorrow".
   - Otherwise a client component CheckinCapture:
     <input type="file" accept="image/*" capture="environment">; preview; resize in-browser via canvas to
     max 1280px long edge, JPEG quality 0.8; caption input; share toggle (default from default_visibility).
   - Upload with the browser client to `checkins/${uid}/${todayMadrid()}-${crypto.randomUUID().slice(0,8)}.jpg`.
   - Then call server action createCheckin({photoPath, caption, visibility}):
     a. insert checkins {photo_path} (let the DB default set the date);
     b. insert post {kind:'checkin', checkin_id, caption, visibility}.
   - If the checkin insert fails with 23505: remove the uploaded object (server client storage.remove) and
     return {error: "Already checked in today"}. For any other failure, also remove the object.
   - Copy under the button: "Photo must be taken today in-app. One per day. This is what makes your log
     believable."
2. src/lib/storage.ts: signCheckinUrls(paths: string[]) → Record<path, url> using the user's server client
   storage.from('checkins').createSignedUrls(paths, 3600). Unauthorized paths simply return no URL.
3. PostCard kind 'checkin':
   - square image (object-cover, rounded), signed URL passed in from the server page;
     /feed and /p/[id] batch-sign all checkin paths;
   - badge: lime pill "✓ Verified check-in · {EEE d MMM of checkin_date}";
   - small info tooltip "Captured in-app on this date, one per day";
   - if there is no URL (not permitted), render nothing for the image.
4. Profile (/u/[username]):
   - if checked_in_today → pill "Checked in today ✓" next to the name;
   - if can_view_progress: 14-day dot strip (filled dot = check-in) from
     `select checkin_date from checkins where user_id=… and checkin_date >= today-13`
     (RLS returns only allowed rows; for non-owners only shared check-ins show — acceptable);
   - show "{n}/14 days" next to the strip.
5. /compare (src/app/(app)/compare/page.tsx):
   - call get_pr_comparison(), group by exercise_id;
   - header copy: "Your circle — mutual follows only. Not a leaderboard.";
   - metric toggle (client, ?m=): "×Bodyweight" (default), "Progress %", "kg";
   - per exercise a card with rows sorted by the selected metric desc (nulls last):
     name ("You" highlighted for is_me), value; in kg mode a kg_hidden user shows "🔒 hidden";
     a missing bw_ratio shows "—";
   - simple horizontal bars normalized to the max in that card;
   - empty state if only my own rows: "Compare unlocks when you and a friend follow each other" + link /people.
6. Add the Check-in nav item's active state; no schema changes.

CONSTRAINTS: no AI on photos; no EXIF parsing needed; never make the bucket public; never use the
service-role client for user uploads. Keep the honest wording "Verified check-in" = in-app, same-day,
one per day.

DEFINITION OF DONE:
- lint/typecheck/build pass.
- Phone camera upload works on Vercel.
- The second same-day attempt is rejected cleanly with no orphan file.
- Non-followers cannot sign the URL.
- /compare shows only mutual friends with correct masking.
~~~

---

## Layer 5: AI Weekly Progress Card + AI Disclosure Log (Tue 13 Oct, PM)

**Goal:** A user generates an AI weekly card (5 bullets: wins, stall, suggestion) from the last 14 days of logs, behind an advisory disclaimer, with every call logged to `ai_runs`.

### Deliverables

**Library code**
- `src/lib/ai/provider.ts`: `callLLM()` for OpenAI or Anthropic via `fetch`
- `src/lib/ai/weekly-card.ts`:
  - `buildWeeklyStats`: deterministic
  - `buildPrompt`
  - `parseBullets`: zod
  - `fallbackBullets`
- `src/lib/ai/log.ts`: `logAiRun()` via the admin client

**API**
- `src/app/api/ai/weekly-card/route.ts` (POST) returns:
  - 401 with no session;
  - 422 when fewer than 3 logs in 14 days;
  - 429 after more than 5 runs per day.

**Pages and components**
- `/insights`: latest card, disclaimer gate (sets `acknowledged_at`), "Generate new" button
- `/ai-log`: the user's `ai_runs` list with expandable prompt/output
- Teaser card on own profile linking to `/insights`
- `docs/ai-disclosure.md`

### Acceptance tests

- `npm run lint && npx tsc --noEmit && npm run build` passes.
- **Unauthenticated call:** `curl -i -X POST https://<app>/api/ai/weekly-card` → `401`.
- **Insufficient data:** a user with fewer than 3 logs taps Generate → message "Log at least 3 sessions…" (422).
- **Happy path:**
  1. A user with seeded logs taps Generate.
  2. The card is blurred under "I understand this is advisory, not medical advice". Tap it → 5 bullets with win/stall/suggestion icons.
  3. Footer: "AI-generated by {model} · View AI log".
  4. SQL `select feature, status, model, left(prompt,80) from ai_runs order by created_at desc limit 1` → `weekly_card`, `ok`.
- **Fallback:** set `AI_API_KEY=bad` in a preview deploy and Generate. The card still shows with a "Basic summary (AI unavailable)" label. `ai_runs.status='fallback'` and `error` is set.
- **RLS negative:** as B, `select count(*) from ai_runs where user_id='<A>'` → 0. B cannot insert into `ai_runs` (no policy).
- **Rate limit:** the 6th Generate on the same day → 429 message.
- **No key leak:** `grep -r "$AI_API_KEY" .next/static` finds nothing. No `NEXT_PUBLIC_AI*` vars exist.

### Dependencies

L2 data (L4 optional, for check-in count). Env: `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`, `SUPABASE_SERVICE_ROLE_KEY` set in Vercel.

### Coding brief: Layer 5

~~~text
ROLE: Coding agent, Layer 5 of "LiftLine" (mobile-first PWA social network for lifters). Build the AI weekly
progress card. This is a university project: every AI call must be logged to ai_runs for AI disclosure.

STACK: Next.js 15 App Router + TS strict + Tailwind; Supabase (@supabase/ssr); zod. AI via plain fetch
(no SDK). Env (server-only, validated in src/lib/env.ts): AI_PROVIDER ('openai'|'anthropic'), AI_API_KEY,
AI_MODEL, SUPABASE_SERVICE_ROLE_KEY. Admin client: src/lib/supabase/admin.ts (server-only).

ALREADY EXISTS: auth, profiles, profile_settings(goal_type, goal_text, target_bodyweight_kg, target_date,...),
lift_logs(user_id, exercise_id, performed_on, sets, reps, weight_kg, e1rm_kg), body_logs(user_id, logged_on,
weight_kg), checkins(user_id, checkin_date), exercises(id,name). Pages /feed, /log, /u/[username],
/checkin, /compare, placeholder /insights.
- ai_runs(id, user_id, feature, provider, model, prompt, input jsonb, output, status 'ok'|'error'|'fallback',
  error, latency_ms, input_tokens, output_tokens, created_at). RLS: owner select; NO insert policy → write
  with the admin client.
- weekly_cards(id, user_id, period_start, period_end, bullets jsonb, ai_run_id, is_fallback,
  acknowledged_at, created_at). RLS: owner select; owner may update only acknowledged_at.
  Insert with the admin client.

BUILD:
1. src/lib/ai/provider.ts
   export async function callLLM({system, user, maxTokens=600}): Promise<{text, provider, model,
     latencyMs, inputTokens?, outputTokens?}>
   - openai: POST https://api.openai.com/v1/chat/completions
     {model, messages:[{role:'system',...},{role:'user',...}], max_tokens, temperature:0.4,
      response_format:{type:'json_object'}}; Authorization Bearer.
   - anthropic: POST https://api.anthropic.com/v1/messages
     headers x-api-key, anthropic-version: 2023-06-01; body {model, system, max_tokens,
     messages:[{role:'user',content:user}]}; text = content[0].text.
   - 20s AbortController timeout; throw on non-2xx with the status + truncated body.
2. src/lib/ai/weekly-card.ts
   - buildWeeklyStats(supabase, userId): using the USER's server client (RLS owner), period = last 14 days
     (Madrid). Compute deterministically:
     a. per exercise: sessions count, best e1rm in the last 7d vs the prior 7d, % change;
        stalled = ≥3 sessions in 14d and no new best in 14d vs before;
     b. bodyweight first/last in the period and delta kg; check-in days count;
     c. goal_type/goal_text/target; total sessions.
     Return a compact JSON object.
   - buildPrompt(stats):
     system = "You are a supportive strength-training assistant. Output ONLY JSON:
       {\"bullets\":[{\"kind\":\"win\"|\"stall\"|\"suggestion\",\"text\":string}]}. Exactly 5 bullets:
       2-3 wins, 1 stall (or 'no stall detected' framed positively), 1-2 suggestions. Each ≤ 25 words,
       reference concrete numbers from the data, no medical/injury diagnosis, no calorie or drug advice,
       no shaming. If the user hides nothing, kg is fine."
     user = "Data (last 14 days): " + JSON.stringify(stats).
   - parseBullets(text): zod {bullets: array(5) of {kind enum, text string max 200}}; strip code fences.
   - fallbackBullets(stats): 5 rule-based bullets from the same stats (e.g. "Bench e1RM +3.1% vs last week").
3. src/lib/ai/log.ts: logAiRun(row) → insert into ai_runs via the admin client, returns id.
   Always log: ok, error (with error text), or fallback.
4. src/app/api/ai/weekly-card/route.ts (POST, runtime nodejs, dynamic force-dynamic):
   a. user = server client getUser(); none → 401 {error:'unauthorized'};
   b. rate limit: count ai_runs for the user today (admin client) ≥ 5 → 429;
   c. stats; if total logs (lift+body) in 14d < 3 → 422 {error:'Log at least 3 sessions in the last 2 weeks'};
   d. try callLLM → parseBullets → status 'ok'; on any error use fallbackBullets → status 'fallback'
      with error text;
   e. log the ai_run (prompt = system + "\n---\n" + user, input = stats, output = raw text or fallback JSON);
   f. insert weekly_cards {user_id, period_start, period_end, bullets, ai_run_id, is_fallback};
   g. return {card}.
5. /insights page:
   - latest weekly_card (user client);
   - if none: explainer + "Generate my weekly card" button;
   - CardView (client):
     * if acknowledged_at null: bullets rendered with blur-sm + overlay checkbox/button
       "I understand this is advisory, not medical advice" → server action ackCard(id) updates acknowledged_at;
     * bullets with icons win 🏆, stall ⏸, suggestion 💡;
     * footer: "AI-generated by {model} on {date} · advisory only · View AI log" (link /ai-log);
     * if is_fallback: label "Basic summary (AI unavailable)";
   - "Generate new" button with a loading state (spinner, "Reading your last 14 days…").
6. /ai-log page: list of my ai_runs (feature, model, status, created_at, latency) with <details> showing
   prompt and output (pre, wrap). Header text: "Every AI call this app makes on your behalf."
7. Own profile (is_me): small teaser card "Your weekly card" with the first bullet (if acknowledged) → /insights.
8. docs/ai-disclosure.md: which provider/model, which features use AI (weekly card only), what data is
   sent (aggregated stats, no photos, no names), where it is logged, the disclaimer text.

CONSTRAINTS: AI is called only server-side; never import provider.ts or admin.ts in client components;
never send photos, emails, or other users' data to the AI. No new tables.

DEFINITION OF DONE:
- lint/typecheck/build pass.
- curl unauthenticated → 401.
- Generate produces 5 bullets behind the disclaimer gate; ai_runs gets a row for every attempt
  (ok/fallback).
- A bad key yields the fallback card, not a crash.
- Another user can't read your ai_runs.
~~~

---

## Layer 6: Demo-Video Polish (Wed 14 Oct)

**Goal:** Seeded, believable data, empty/loading states, an installable PWA, and a rehearsed storyboard, so Thursday is only recording.

### Deliverables

**Seed data**
- `scripts/seed.ts` (`npm run seed`):
  - Idempotent: deletes all `*@demo.liftline.test` users first.
  - Uses the admin API with `SEED_PASSWORD`.
  - Dates are relative to the run day.
- `scripts/seed-assets/checkin-{1..8}.jpg` (team supplies gym photos; no faces needed)

**UI polish**
- `loading.tsx` skeletons for `/feed`, `/u/[username]`, `/compare`, `/insights`
- `error.tsx` in `(app)`
- Empty states audited

**PWA**
- `src/app/manifest.ts`
- `public/icons/icon-192.png`, `icon-512.png`, `apple-touch-icon.png`
- Theme color and viewport metadata, `appleWebApp` metadata

**Docs**
- `docs/demo-script.md` (storyboard below)
- `docs/backup-plan.md`

### Seed cast

| User | Role in the video |
|---|---|
| **maya** | Protagonist; shares with followers; kg visible |
| **leo** | Mutual follow with maya; **hides kg** |
| **sofia** | Mutual; nutrition-tip giver |
| **dan** | Mutual; bench **stall** (fuels AI "stall" bullet) |
| **nora** | **Pending** request to maya (approve on camera) |
| **ghost** | Private; not followed (negative demo) |

**Data per user**
- 8 weeks of lift logs at 3×/week, with realistic progression and occasional PRs
- Bodyweight logged about 4×/week:
  - maya on a slow cut, −2.5 kg
  - leo on a bulk
- About 10 check-ins across users in the last 14 days, but **maya has none today**, so she checks in live on camera
- About 18 tagged comments across all three tags
- Posts with captions
- No pre-made weekly card for maya: it is generated live, with a recorded backup

### Acceptance tests

- `npm run seed` run twice → no errors and identical counts:
  ```sql
  select count(*) from profiles;  -- 6 demo users
  ```
- **Logins:** log in as maya. Feed has 20+ cards with mixed kinds, photos load, comments show chips.
- **Masking:** leo's cards show %. On `/compare`, maya sees leo, sofia and dan; leo's kg cell reads "hidden".
- **Negative demo:** log in as ghost. The feed shows only ghost's own posts. `/u/maya` shows the lock card.
- **PWA:**
  - Chrome DevTools → Application → Manifest shows no errors and lists the icons.
  - iOS Safari → Share → Add to Home Screen launches standalone, with no browser chrome.
- **Full storyboard:** runs on a phone in ≤ 4 min with no dead ends or spinners longer than 3 s (AI excluded).
- **Build gates:** `npm run lint && npx tsc --noEmit && npm run build` pass, and the production deploy is tagged `demo-v1` in git.

### Dependencies

L1–L5. `SEED_PASSWORD` set locally. Gym photos provided by the team.

### Coding brief: Layer 6

~~~text
ROLE: Coding agent, Layer 6 (final) of "LiftLine": prepare a convincing working-demo video. Do NOT add features.

STACK: Next.js 15 App Router + TS strict + Tailwind on Vercel; Supabase. tsx is a devDependency.
Env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SEED_PASSWORD (read via dotenv from .env.local in
the script).

ALREADY EXISTS (complete app):
- auth/onboarding/settings (profile_settings: goal_type, goal_text, target_bodyweight_kg, target_date,
  default_visibility private|followers, hide_absolute_kg);
- /log (lift_logs, body_logs + posts kinds lift|pr|bodyweight);
- profile charts; /people follows (pending/accepted); /feed (RPC get_feed);
- /p/[id] tagged comments (form_tip|encouragement|nutrition_idea);
- /checkin (checkins + bucket 'checkins' path '{uid}/{date}-{rand}.jpg', post kind checkin);
- /compare (get_pr_comparison); /insights AI weekly card (POST /api/ai/weekly-card; ai_runs, weekly_cards);
- /ai-log.
- A trigger on auth.users creates profiles + profile_settings. Exercise ids: 1 Back Squat, 2 Bench Press,
  3 Deadlift, 4 OHP, 5 Barbell Row, 6 RDL, 7 Incline DB Press, 8 Leg Press.

BUILD:
1. scripts/seed.ts (admin client; idempotent):
   a. list users (auth.admin.listUsers, paginate) and delete those with email ending @demo.liftline.test
      (cascades). Remove storage objects under their uid folders first.
   b. create users via auth.admin.createUser({email, password: SEED_PASSWORD, email_confirm: true,
      user_metadata:{display_name}}): maya, leo, sofia, dan, nora, ghost
      (@demo.liftline.test; usernames exactly those strings).
   c. update profiles (username, display_name, bio, onboarded=true) and profile_settings:
      - maya: fat_loss/recomp "Bench 80 kg by Dec while cutting to 62 kg", followers-visible, kg visible;
      - leo: hypertrophy, followers, hide_absolute_kg=true;
      - sofia: strength, followers;
      - dan: strength, followers;
      - nora: general, followers;
      - ghost: private.
   d. follows:
      - maya↔leo, maya↔sofia, maya↔dan, leo↔sofia: accepted both directions;
      - nora→maya pending;
      - ghost has none.
   e. lift logs, 8 weeks back from today, Mon/Wed/Fri, 3 exercises per session, rotating
      squat/bench/deadlift/OHP/row:
      - linear progression +1–2.5 kg every 1–2 weeks with occasional repeat weeks;
      - dan: bench flat for the last 3 weeks (stall);
      - realistic starting weights per user (maya bench 55 kg → ~70 kg; leo bench 90 → 102; etc.).
      Insert lift_logs. Create posts for ~40% of logs with visibility 'followers', kind 'pr' when e1rm
      beats the prior max (the first log is not a PR), short captions from a list
      ("Paused reps felt smooth", ...).
   f. body logs ~4/week: maya 66.0 → 63.5 trend with noise ±0.3; leo 78 → 80.5; others flat ±0.5.
      Post weekly bodyweight updates for maya.
   g. check-ins: upload scripts/seed-assets/checkin-*.jpg for each user on ~8 of the last 14 days, EXCLUDING
      today for maya (she checks in live in the video). Insert checkins with an explicit past checkin_date
      (admin bypasses RLS) + checkin posts 'followers'.
   h. comments: ~18 across maya's recent posts and others, all three tags, realistic text, e.g.
      - form_tip: "Try tucking elbows ~45° on bench — your bar path will thank you";
      - nutrition_idea: "Greek yogurt + oats pre-lift helped my cut";
      - encouragement: "3 weeks straight of PRs, consistency is paying off".
      Created_at spread over the last 10 days.
   i. print a summary table (counts per table) and the login emails.
   package.json: "seed": "tsx scripts/seed.ts".
2. Loading/empty/error:
   - loading.tsx skeletons (pulse blocks) for /feed, /u/[username], /compare, /insights;
   - src/app/(app)/error.tsx with a "Try again" button;
   - verify every list has a friendly empty state with a CTA (feed → /people, profile charts → /log,
     compare → /people, insights → generate).
3. PWA:
   - src/app/manifest.ts (name "LiftLine", short_name "LiftLine", start_url "/feed", display "standalone",
     background_color "#09090b", theme_color "#a3e635", icons 192/512 incl. maskable);
   - generate simple icons (lime barbell glyph on dark) as PNG files in public/icons/;
   - layout metadata: appleWebApp {capable:true, title, statusBarStyle:"black-translucent"},
     viewport themeColor, apple-touch-icon;
   - no service worker required.
4. Visual polish: consistent spacing, tap targets ≥44px, no layout shift on images (aspect-square), page
   titles, favicon. Hide any dev-only UI.
5. docs/demo-script.md: copy the storyboard below verbatim with logins.
   docs/backup-plan.md: copy the backup plan.

CONSTRAINTS: no schema changes; no new features; the seed never runs against an unexpected project —
print the Supabase URL and require the flag --yes to proceed.

DEFINITION OF DONE:
- `npm run seed -- --yes` twice is clean.
- The maya account looks alive (feed, charts with visible trends, PRs, comments with all 3 tags, check-in
  strip, compare with 3 friends).
- PWA manifest is valid.
- lint/typecheck/build pass.
- Production deploy tagged demo-v1.
~~~

### Demo storyboard (≈3:30, phone screen recording plus voice-over)

| # | Time | Screen (as maya unless noted) | Point made |
|---|---|---|---|
| 1 | 0:00–0:20 | Title card, then a 1-line problem quote from interviews | Need: no good way to track and share progress |
| 2 | 0:20–0:45 | Launch from the home-screen icon (PWA) → `/u/maya`: goal chip, strength chart (switch Bench → Squat), bodyweight trending to target, PR list | **Profile is the progress** |
| 3 | 0:45–1:05 | `/log`: Bench 3×5 @ 70 → "New PR 🏆" toast → profile chart updates | Fast logging, auto-PR |
| 4 | 1:05–1:25 | `/checkin`: camera → photo → "✓ Verified check-in · Thu 15 Oct" | Anti-faking (interview request) |
| 5 | 1:25–2:05 | `/feed`: leo's card shows **% not kg** → open dan's stalled bench post → add **Form tip** comment, show tag filter | **Structured feedback, no likes** |
| 6 | 2:05–2:25 | `/people`: approve nora's request; settings showing *Private by default* + hide-kg toggle | **Privacy by default** |
| 7 | 2:25–2:45 | `/compare`: ×BW ratios, leo's kg "hidden", "Not a leaderboard" header | Friend PR comparison (interview request) |
| 8 | 2:45–3:15 | `/insights`: Generate → disclaimer gate → 5 bullets (win / stall / suggestion) → `/ai-log` showing the logged prompt | AI with disclosure |
| 9 | 3:15–3:30 | Quick cut: ghost's account sees a locked maya profile. Close with roadmap (comment copilot, onboarding mapper) | Trust + next steps |

### Backup plan

1. **Wed evening dry-run:** record every segment separately, so any segment can be swapped on Thursday.
2. **AI fails on Thursday:** use the Wednesday-recorded segment 8. The fallback card still renders, and the video says so honestly.
3. **Vercel or Supabase incident:** run `npm run dev` locally against the same DB, recording a mobile viewport via Chrome DevTools device mode.
4. **Data gets messy during takes:** `npm run seed -- --yes` resets everything in under 1 min. Re-seed before the final take.
5. **Camera upload flaky on a device:** use `/checkin` with a gallery photo. The input allows it on most phones; keep the wording honest.

---

## Risks and Cut-Lines

### Top risks

| Risk | Mitigation |
|---|---|
| RLS/RPC bugs block a layer | The full schema plus `rls_smoke.sql` lands on day 1. Fixes are new migrations only, and types are regenerated after each. |
| A reviewer gate slips by a day | Tuesday holds two layers; L4 and L5 are independent of each other and can run in parallel with two agents. |
| Supabase cookie/session issues on Next 15 | Pin `next@15` and follow the official `@supabase/ssr` middleware pattern exactly in L0. |
| Phone camera/HEIC uploads | Canvas re-encode to JPEG in L4. Test on one iPhone and one Android on Tuesday. |
| Timezone off-by-one on check-ins | The DB owns the date (Madrid default plus RLS check). The client only formats it. |
| AI latency or failure mid-recording | Deterministic fallback, 20 s timeout, and a pre-recorded segment. |
| The demo looks like "Hevy with a feed" | Storyboard gives the most screen time to tags, hidden-kg, private-by-default and the AI log. |

### Cut-lines (drop in this order; the video stays convincing)

1. **PWA install polish:** keep the manifest, skip icon perfection, and launch from the browser.
2. **`/ai-log` page:** keep the `ai_runs` logging and show the table in the Supabase dashboard for 3 s instead.
3. **Compare metric toggle and bars:** show a single ×BW list per exercise.
4. **Profile 14-day check-in strip and "checked in today" pill:** the feed badge is enough.
5. **Follow-request UI on `/people`:** seed accepted follows and approve nora via SQL. The privacy settings screen still shows.
6. **Feed pagination and comment tag filter:** first page only; chips still show.
7. **Live AI call:** pre-generate maya's card the night before and show the gate plus bullets.

### Never cut

- Tagged comments
- Private-by-default and hide-kg masking
- Profile charts with PR detection
- Same-day check-in badge
- AI card with disclaimer, logged to `ai_runs`