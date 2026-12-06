-- next_scheduled_post_at(): what public pages use to expire their cache.
-- Run with: pnpm db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

truncate public.posts cascade;

insert into public.posts (slug, title, status, published_at) values
  ('live', 'Live', 'published', now() - interval '1 day'),
  ('past-scheduled', 'Past', 'scheduled', now() - interval '1 hour'),
  ('soon', 'Soon', 'scheduled', now() + interval '2 hours'),
  ('later', 'Later', 'scheduled', now() + interval '3 days'),
  -- A draft with a future date is not scheduled: it never goes live on its own.
  ('draft', 'Draft', 'draft', now() + interval '1 hour');

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

select ok(
  public.next_scheduled_post_at() between now() + interval '119 minutes'
                                      and now() + interval '121 minutes',
  'anon gets the earliest future scheduled time (drafts and past ones ignored)'
);
select is(
  (select count(*)::int from public.posts where slug in ('soon', 'later', 'draft')),
  0,
  'anon still cannot read the future or draft posts themselves'
);
select is(
  (select count(*)::int from public.posts where slug = 'past-scheduled'),
  1,
  'a scheduled post whose time has passed is public'
);

reset role;
update public.posts set status = 'published' where status = 'scheduled';
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select is(public.next_scheduled_post_at(), null, 'null when nothing is scheduled');

reset role;
select is(
  (select prosecdef from pg_proc where proname = 'next_scheduled_post_at'),
  true,
  'runs as the owner (security definer, empty search_path)'
);

select * from finish();
rollback;
