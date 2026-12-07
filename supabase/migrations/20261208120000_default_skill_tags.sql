-- Phase 7: default skill tags (domains + categories) and tags for the
-- seeded skills, so CV lenses have something to weigh from the start.
--
-- The mapping lives in one function, so the same data reaches production
-- (called below) and a fresh local database (scripts/seed-from-data.mts calls
-- it after creating the skills). It is additive and safe to re-run:
--   * existing tags and links are never changed or removed (on conflict do
--     nothing), so edits made in /admin survive;
--   * skills or tags that don't exist are skipped (matched by slug);
--   * only domain/category tags are linked, never a blog topic that happens
--     to share a slug.

create or replace function public.apply_default_skill_tags()
returns integer
language plpgsql
set search_path = ''
as $$
declare
  added integer;
begin
  insert into public.tags (slug, name, "group", sort_order)
  values
    ('frontend', 'Frontend', 'domain', 0),
    ('backend', 'Backend', 'domain', 1),
    ('data', 'Data', 'domain', 2),
    ('devops', 'DevOps', 'domain', 3),
    ('cloud', 'Cloud', 'domain', 4),
    ('mobile', 'Mobile', 'domain', 5),
    ('ai-ml', 'AI / ML', 'domain', 6),
    ('testing', 'Testing', 'domain', 7),
    ('security', 'Security', 'domain', 8),
    ('language', 'Language', 'category', 0),
    ('framework', 'Framework', 'category', 1),
    ('database', 'Database', 'category', 2),
    ('tool', 'Tool', 'category', 3),
    ('practice', 'Practice', 'category', 4),
    ('leadership', 'Leadership', 'category', 5),
    ('communication', 'Communication', 'category', 6)
  on conflict (slug) do nothing;

  insert into public.skill_tags (skill_id, tag_id)
  select s.id, t.id
  from (
    values
      ('java', 'backend'), ('java', 'language'),
      ('aws', 'cloud'), ('aws', 'devops'), ('aws', 'tool'),
      ('antdesign', 'frontend'), ('antdesign', 'framework'),
      ('css3', 'frontend'), ('css3', 'language'),
      ('confluence', 'tool'), ('confluence', 'communication'),
      ('django', 'backend'), ('django', 'framework'),
      ('docker', 'devops'), ('docker', 'tool'),
      ('express', 'backend'), ('express', 'framework'),
      ('flask', 'backend'), ('flask', 'framework'),
      ('gatsby', 'frontend'), ('gatsby', 'framework'),
      ('git', 'devops'), ('git', 'tool'),
      ('github', 'devops'), ('github', 'tool'),
      ('google-cloud', 'cloud'), ('google-cloud', 'devops'), ('google-cloud', 'tool'),
      ('html5', 'frontend'), ('html5', 'language'),
      ('javascript', 'frontend'), ('javascript', 'backend'), ('javascript', 'language'),
      ('jest', 'testing'), ('jest', 'tool'),
      ('jira', 'tool'), ('jira', 'practice'),
      ('mocha', 'testing'), ('mocha', 'tool'),
      ('mongodb', 'backend'), ('mongodb', 'data'), ('mongodb', 'database'),
      ('mysql', 'backend'), ('mysql', 'data'), ('mysql', 'database'),
      ('nestjs', 'backend'), ('nestjs', 'framework'),
      ('nextjs', 'frontend'), ('nextjs', 'backend'), ('nextjs', 'framework'),
      ('nodejs', 'backend'), ('nodejs', 'tool'),
      ('postgresql', 'backend'), ('postgresql', 'data'), ('postgresql', 'database'),
      ('python', 'backend'), ('python', 'data'), ('python', 'ai-ml'), ('python', 'language'),
      ('react', 'frontend'), ('react', 'framework'),
      ('redis', 'backend'), ('redis', 'data'), ('redis', 'database'),
      ('redux', 'frontend'), ('redux', 'framework'),
      ('sass', 'frontend'), ('sass', 'language'),
      ('socket-io', 'backend'), ('socket-io', 'frontend'), ('socket-io', 'framework'),
      ('springboot', 'backend'), ('springboot', 'framework'),
      ('typescript', 'frontend'), ('typescript', 'backend'), ('typescript', 'language'),
      ('tailwindcss', 'frontend'), ('tailwindcss', 'framework'),
      ('styled-components', 'frontend'), ('styled-components', 'framework')
  ) as m (skill_slug, tag_slug)
  join public.skills s on s.slug = m.skill_slug
  join public.tags t on t.slug = m.tag_slug and t."group" in ('domain', 'category')
  on conflict do nothing;

  get diagnostics added = row_count;
  return added;
end;
$$;

comment on function public.apply_default_skill_tags() is
  'Adds the default domain/category tags and links the seeded skills to them. Additive and idempotent; returns the number of skill links added.';

-- Admin tooling only: the seed script calls it with the secret key.
revoke execute on function public.apply_default_skill_tags() from public, anon, authenticated;
grant execute on function public.apply_default_skill_tags() to service_role;

select public.apply_default_skill_tags();
