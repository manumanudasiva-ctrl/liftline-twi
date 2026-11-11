-- L11b: fix INSERT ... RETURNING on public.checkins.
-- checkins_select used can_view_checkin(id), which subqueries checkins by id.
-- Postgres applies SELECT policies as WITH CHECK on INSERT ... RETURNING, so the
-- new row was not visible to that subquery yet and the statement aborted with 42501.
-- This policy uses the row's own columns, matching can_view_checkin semantics:
-- owner, public (any authenticated user), or followers via is_accepted_follower(viewer, owner).
-- can_view_checkin itself is left unchanged for storage reads and get_feed.

drop policy if exists checkins_select on public.checkins;
create policy checkins_select on public.checkins for select to authenticated
  using (
    user_id = auth.uid()
    or visibility::text = 'public'
    or (visibility::text = 'followers' and public.is_accepted_follower(auth.uid(), user_id))
  );
