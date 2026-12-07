-- apply_default_skill_tags(): the default domains/categories and the seeded
-- skills' links (migration 20261208120000). Run with: pnpm db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

-- Start from a clean slate inside the transaction.
delete from public.skill_tags;
delete from public.tags where "group" in ('domain', 'category');
delete from public.skills;

insert into public.skills (slug, name) values
  ('postgresql', 'PostgreSQL'),
  ('react', 'React'),
  ('not-in-mapping', 'Something else');
-- A blog topic that shares a slug with a domain must never be linked.
delete from public.tags where slug = 'testing';
insert into public.tags (slug, name, "group") values ('testing', 'Testing', 'topic');
insert into public.skills (slug, name) values ('jest', 'Jest');

select is(public.apply_default_skill_tags(), 6,
  'links the mapped skills that exist (postgresql 3, react 2, jest 1)');
select is(
  (select count(*)::int from public.tags where "group" = 'domain'), 8,
  'adds the domains, skipping a slug already taken by a topic'
);
select is(
  (select count(*)::int from public.tags where "group" = 'category'), 7,
  'adds the 7 categories'
);
select is(
  (select array_agg(t.slug order by t.slug) from public.skill_tags st
     join public.skills s on s.id = st.skill_id
     join public.tags t on t.id = st.tag_id where s.slug = 'postgresql'),
  array['backend', 'data', 'database'],
  'postgresql → backend, data, database'
);
select is(
  (select count(*)::int from public.skill_tags st
     join public.tags t on t.id = st.tag_id where t."group" = 'topic'), 0,
  'never links a blog topic'
);

-- Edits survive a re-run: rename a tag and remove a link, then apply again.
update public.tags set name = 'Front end' where slug = 'frontend';
delete from public.skill_tags
  where skill_id = (select id from public.skills where slug = 'react')
    and tag_id = (select id from public.tags where slug = 'framework');
select is(public.apply_default_skill_tags(), 1,
  'a re-run only re-adds missing links');
select is((select name from public.tags where slug = 'frontend'), 'Front end',
  'a re-run keeps edited tag names');

set local role anon;
select throws_ok(
  'select public.apply_default_skill_tags()', '42501', null,
  'anon cannot run it'
);

select * from finish();
rollback;
