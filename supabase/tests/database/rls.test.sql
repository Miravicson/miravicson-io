-- Access rules (RLS + grants), storage policies and triggers.
-- Run with: pnpm db:test   (supabase test db, against the local stack)
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- ---------------------------------------------------------------------------
-- Fixtures (as the table owner, bypassing RLS)
-- ---------------------------------------------------------------------------
-- Start from empty content tables so a seeded local database doesn't clash
-- with the fixtures. Everything runs in this transaction and is rolled back.
do $$
begin
  execute (
    select 'truncate ' || string_agg(format('public.%I', tablename), ', ') || ' cascade'
    from pg_tables where schemaname = 'public'
  );
end $$;


insert into public.profile (name, designation) values ('Test Owner', 'Engineer');
insert into public.profile_private (phone, address) values ('+000', 'Somewhere');

insert into public.organizations (id, name)
values ('00000000-0000-0000-0000-0000000000a1', 'Visible Co'),
       ('00000000-0000-0000-0000-0000000000a2', 'Hidden Co');

insert into public.experiences (id, organization_id, title, start_date, is_visible)
values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a1', 'Visible role', '2024-01-01', true),
       ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000a2', 'Hidden role', '2023-01-01', false);

insert into public.experience_highlights (experience_id, text_md)
values ('00000000-0000-0000-0000-0000000000b1', 'Visible highlight'),
       ('00000000-0000-0000-0000-0000000000b2', 'Hidden highlight');

insert into public.tags (id, slug, name, "group")
values ('00000000-0000-0000-0000-0000000000c1', 'backend', 'Backend', 'domain');

insert into public.posts (id, slug, title, body_md, status, published_at)
values
  ('00000000-0000-0000-0000-0000000000d1', 'draft-post', 'Draft', 'x', 'draft', null),
  ('00000000-0000-0000-0000-0000000000d2', 'published-post', 'Published', 'x', 'published', now() - interval '1 day'),
  ('00000000-0000-0000-0000-0000000000d3', 'future-post', 'Future', 'x', 'scheduled', now() + interval '1 day'),
  ('00000000-0000-0000-0000-0000000000d4', 'archived-post', 'Archived', 'x', 'archived', now() - interval '2 days');

insert into public.post_tags (post_id, tag_id)
values ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000c1'),
       ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000c1');

insert into public.post_revisions (post_id, title, body_md)
values ('00000000-0000-0000-0000-0000000000d2', 'Published', 'x');

insert into public.cv_variants (name) values ('Secret variant');

-- ---------------------------------------------------------------------------
-- Anonymous visitor
-- ---------------------------------------------------------------------------

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

select is((select count(*)::int from public.posts), 2,
  'anon sees published + archived posts only (no draft, no future scheduled)');
select is((select count(*)::int from public.posts where slug = 'future-post'), 0,
  'anon cannot see a scheduled post before its publish time');
select is((select count(*)::int from public.experiences), 1, 'anon sees visible roles only');
select is((select count(*)::int from public.experience_highlights), 1,
  'anon sees highlights of visible roles only');
select is((select count(*)::int from public.post_tags), 1, 'anon sees tags of public posts only');
select is((select count(*)::int from public.profile), 1, 'anon can read the profile');

select throws_ok($$ select * from public.profile_private $$, '42501', null,
  'anon cannot read private contact details');
select throws_ok($$ select * from public.cv_variants $$, '42501', null,
  'anon cannot read saved CV variants');
select throws_ok($$ select * from public.post_revisions $$, '42501', null,
  'anon cannot read post revisions');
select throws_ok($$ insert into public.tags (slug, name, "group") values ('x', 'X', 'topic') $$,
  '42501', null, 'anon cannot insert');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('media', 'anon.png') $$,
  '42501', null, 'anon cannot upload to the media bucket');

reset role;

-- ---------------------------------------------------------------------------
-- Signed-in user who is not an admin
-- ---------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"00000000-0000-0000-0000-00000000e001","role":"authenticated","app_metadata":{}}';

select is(public.is_admin(), false, 'a normal user is not an admin');
select is((select count(*)::int from public.posts), 2, 'a normal user sees only public posts');
select is((select count(*)::int from public.profile_private), 0,
  'a normal user cannot read private contact details');
select is((select count(*)::int from public.cv_variants), 0, 'a normal user cannot read CV variants');
select throws_ok($$ insert into public.tags (slug, name, "group") values ('x', 'X', 'topic') $$,
  '42501', null, 'a normal user cannot insert');
select results_eq(
  $$ with u as (update public.posts set title = 'hacked' returning 1) select count(*)::int from u $$,
  $$ values (0) $$,
  'a normal user cannot update posts');
select results_eq(
  $$ with d as (delete from public.profile returning 1) select count(*)::int from d $$,
  $$ values (0) $$,
  'a normal user cannot delete the profile');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('media', 'user.png') $$,
  '42501', null, 'a normal user cannot upload to the media bucket');

reset role;

-- A user cannot make themselves admin through user_metadata.
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"00000000-0000-0000-0000-00000000e002","role":"authenticated","user_metadata":{"role":"admin"}}';
select is(public.is_admin(), false, 'user_metadata.role = admin does not grant admin');
reset role;

-- ---------------------------------------------------------------------------
-- Admin
-- ---------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"00000000-0000-0000-0000-00000000e003","role":"authenticated","app_metadata":{"role":"admin"}}';

select is(public.is_admin(), true, 'app_metadata.role = admin is an admin');
select is((select count(*)::int from public.posts), 4, 'admin sees every post, including drafts');
select is((select count(*)::int from public.experiences), 2, 'admin sees hidden roles');
select is((select count(*)::int from public.profile_private), 1, 'admin can read private contact details');
select lives_ok($$ insert into public.tags (slug, name, "group") values ('frontend', 'Frontend', 'domain') $$,
  'admin can insert');
select lives_ok($$ update public.posts set title = 'Edited' where slug = 'draft-post' $$,
  'admin can update');
select lives_ok($$ insert into public.cv_variants (name) values ('Admin variant') $$,
  'admin can write CV variants');
select lives_ok($$ insert into storage.objects (bucket_id, name) values ('media', 'posts/test/admin.png') $$,
  'admin can upload to the media bucket');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('other-bucket', 'x.png') $$,
  null, null, 'admin policies only cover the media bucket');

reset role;

-- ---------------------------------------------------------------------------
-- Triggers and constraints (as owner)
-- ---------------------------------------------------------------------------

update public.posts set slug = 'published-post-renamed' where slug = 'published-post';
select is(
  (select post_id from public.post_slug_redirects where old_slug = 'published-post'),
  '00000000-0000-0000-0000-0000000000d2'::uuid,
  'renaming a slug records a redirect from the old slug');

update public.posts set slug = 'published-post' where slug = 'published-post-renamed';
select is((select count(*)::int from public.post_slug_redirects where old_slug = 'published-post'), 0,
  'reusing an old slug removes its redirect');

update public.posts set content_updated_at = '2020-01-01' where slug = 'archived-post';
update public.posts set is_featured = true where slug = 'archived-post';
select is((select content_updated_at from public.posts where slug = 'archived-post'),
  '2020-01-01'::timestamptz, 'metadata edits keep content_updated_at');
update public.posts set body_md = 'changed' where slug = 'archived-post';
select is((select content_updated_at from public.posts where slug = 'archived-post'), now(),
  'body edits move content_updated_at');

select throws_ok(
  $$ insert into public.posts (slug, title, status) values ('no-date', 'No date', 'published') $$,
  '23514', null, 'a published post needs published_at');
select throws_ok(
  $$ insert into public.tags (slug, name, "group") values ('Bad Slug', 'Bad', 'topic') $$,
  '23514', null, 'slugs must be lowercase kebab-case');
select throws_ok(
  $$ insert into public.profile (id, name) values (true, 'Second') $$,
  '23505', null, 'profile is a single row');

select ok(
  (select search @@ websearch_to_tsquery('english', 'edited') from public.posts where slug = 'draft-post'),
  'full-text search column indexes the title');

-- service_role (secret key, server scripts) must be able to write every table.
-- Local stacks grant this by default; newer hosted projects do not.
select is(
  (select count(*)::int from pg_class c
   join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r'
     and not has_table_privilege('service_role', c.oid, 'select, insert, update, delete')),
  0,
  'service_role can read and write every public table'
);

select * from finish();
rollback;
