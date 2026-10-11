-- Replace <A_ID> and <B_ID> with Auth user UUIDs before running.
-- Run this session with service_role privileges; the transaction is rolled back.
begin;

insert into public.lift_logs (user_id, exercise_id, performed_on, sets, reps, weight_kg)
values ('<A_ID>'::uuid, 1, (now() at time zone 'Europe/Madrid')::date, 3, 5, 60);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"<B_ID>","role":"authenticated"}',
  true
);

select count(*) as b_can_see_a_lifts
from public.lift_logs;

select count(*) as b_can_see_own_settings
from public.profile_settings;

select count(*) as b_can_see_a_progress
from public.get_progress_series('<A_ID>'::uuid);

-- Expected counts: 0, 1, 0.
rollback;
