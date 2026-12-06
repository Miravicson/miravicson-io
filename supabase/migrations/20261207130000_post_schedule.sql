-- Scheduled posts (Phase 4b).
--
-- Public pages cache post data indefinitely and are refreshed by the admin's
-- saves. A scheduled post becomes public when its time comes, with no save to
-- trigger a refresh, so the cached getters ask when the next scheduled post
-- goes live and expire their cache then.
--
-- Anonymous readers can't see future posts (RLS), so this runs as the owner
-- and returns only a timestamp: no title, slug or content.
create or replace function public.next_scheduled_post_at()
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select min(published_at)
  from public.posts
  where status = 'scheduled' and published_at > now();
$$;

comment on function public.next_scheduled_post_at() is
  'When the next scheduled post goes live (null if none). Public pages use it to expire their cache.';

revoke all on function public.next_scheduled_post_at() from public;
grant execute on function public.next_scheduled_post_at() to anon, authenticated, service_role;
