-- Row Level Security for every table in the public schema.
--
-- Model (CMS_PLAN.md "Security"):
--   * anon + authenticated: read published / visible content only.
--   * admin (public.is_admin()): full read/write on everything.
--   * profile_private, cv_variants, post_revisions: admin only.
-- `(select public.is_admin())` is wrapped in a sub-select so Postgres
-- evaluates it once per statement instead of once per row.

-- ---------------------------------------------------------------------------
-- Enable RLS + admin full access on every table
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'media', 'profile', 'profile_private', 'social_links',
    'tags', 'skills', 'skill_tags',
    'organizations', 'experiences', 'experience_highlights',
    'experience_skills', 'highlight_skills',
    'projects', 'project_skills', 'project_highlights',
    'education', 'certifications', 'awards', 'languages', 'volunteering',
    'cv_lenses', 'cv_lens_weights', 'cv_variants',
    'series', 'posts', 'post_tags', 'post_skills',
    'post_slug_redirects', 'post_revisions'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "admin full access" on public.%I '
      'for all to authenticated '
      'using ((select public.is_admin())) '
      'with check ((select public.is_admin()))',
      t
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Public read: whole tables
-- ---------------------------------------------------------------------------

create policy "public read" on public.media for select to anon, authenticated using (true);
create policy "public read" on public.profile for select to anon, authenticated using (true);
create policy "public read" on public.social_links for select to anon, authenticated using (true);
create policy "public read" on public.tags for select to anon, authenticated using (true);
create policy "public read" on public.skills for select to anon, authenticated using (true);
create policy "public read" on public.skill_tags for select to anon, authenticated using (true);
create policy "public read" on public.organizations for select to anon, authenticated using (true);
create policy "public read" on public.languages for select to anon, authenticated using (true);
create policy "public read" on public.cv_lenses for select to anon, authenticated using (true);
create policy "public read" on public.cv_lens_weights for select to anon, authenticated using (true);
create policy "public read" on public.series for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------------
-- Public read: visible rows only
-- ---------------------------------------------------------------------------

create policy "public read visible" on public.experiences
  for select to anon, authenticated using (is_visible);
create policy "public read visible" on public.projects
  for select to anon, authenticated using (is_visible);
create policy "public read visible" on public.education
  for select to anon, authenticated using (is_visible);
create policy "public read visible" on public.certifications
  for select to anon, authenticated using (is_visible);
create policy "public read visible" on public.awards
  for select to anon, authenticated using (is_visible);
create policy "public read visible" on public.volunteering
  for select to anon, authenticated using (is_visible);

-- Posts are public once published (or scheduled and due). Archived posts stay
-- reachable by URL; feeds filter them out in lib/content.
create policy "public read published" on public.posts
  for select to anon, authenticated
  using (status <> 'draft' and published_at <= now());

-- ---------------------------------------------------------------------------
-- Public read: child rows follow their parent's visibility.
-- The sub-select runs under the caller's RLS, so a hidden parent hides its
-- children too.
-- ---------------------------------------------------------------------------

create policy "public read via parent" on public.experience_highlights
  for select to anon, authenticated
  using (exists (select 1 from public.experiences e where e.id = experience_id));

create policy "public read via parent" on public.experience_skills
  for select to anon, authenticated
  using (exists (select 1 from public.experiences e where e.id = experience_id));

create policy "public read via parent" on public.highlight_skills
  for select to anon, authenticated
  using (exists (select 1 from public.experience_highlights h where h.id = highlight_id));

create policy "public read via parent" on public.project_skills
  for select to anon, authenticated
  using (exists (select 1 from public.projects p where p.id = project_id));

create policy "public read via parent" on public.project_highlights
  for select to anon, authenticated
  using (exists (select 1 from public.projects p where p.id = project_id));

create policy "public read via parent" on public.post_tags
  for select to anon, authenticated
  using (exists (select 1 from public.posts p where p.id = post_id));

create policy "public read via parent" on public.post_skills
  for select to anon, authenticated
  using (exists (select 1 from public.posts p where p.id = post_id));

create policy "public read via parent" on public.post_slug_redirects
  for select to anon, authenticated
  using (exists (select 1 from public.posts p where p.id = post_id));

-- profile_private, cv_variants, post_revisions: no public policy (admin only).

-- ---------------------------------------------------------------------------
-- Table privileges. RLS decides which rows; these decide which operations the
-- API roles may attempt at all. Explicit so behaviour does not depend on the
-- project's default privileges.
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
revoke all on public.profile_private, public.cv_variants, public.post_revisions from anon;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
