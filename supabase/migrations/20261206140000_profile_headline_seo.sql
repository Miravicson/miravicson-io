-- Data-only follow-up to Phase 2, so the hero heading and SEO keywords can be
-- read from the database. It only fills values that are still in their seeded
-- shape, so edits made in the dashboard are never overwritten. On a fresh
-- database (no profile row yet) it does nothing; `pnpm db:seed` writes the
-- same values.

-- Hero heading, one line per row of the big title.
update public.profile
set headline = E'Senior\nSoftware\nEngineer.'
where id and headline is null;

-- Keywords: the list the live site served from app/layout.tsx (the seeded
-- string came from an unused data.ts field).
update public.profile
set seo = jsonb_set(
  seo,
  '{keywords}',
  '["Victor Chiagozie Ughonu", "Miravicson", "Intel Student Ambassador, Nigeria", "Full-stack Software Engineer", "CTO Bloomers.ng"]'::jsonb
)
where id and jsonb_typeof(seo -> 'keywords') is distinct from 'array';
