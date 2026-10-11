revoke execute on function public.handle_new_user() from public, anon, authenticated;

revoke execute on function public.is_accepted_follower(uuid, uuid),
  public.are_friends(uuid, uuid),
  public.can_view_post(uuid),
  public.can_view_progress(uuid)
from public, anon;

grant execute on function public.is_accepted_follower(uuid, uuid),
  public.are_friends(uuid, uuid),
  public.can_view_post(uuid),
  public.can_view_progress(uuid)
to authenticated;
