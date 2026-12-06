-- CV data model: skills + tags, organisations, roles, highlights, projects,
-- other CV sections, lenses and saved variants. See CMS_PLAN.md "CV data model".

-- ---------------------------------------------------------------------------
-- Tags (shared by skills, lenses and blog posts) and skills
-- ---------------------------------------------------------------------------

create type public.tag_group as enum ('domain', 'category', 'topic');

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  "group" public.tag_group not null,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.tags is
  'Domains (frontend, backend, data...), categories (language, framework...) and blog topics.';

create trigger tags_set_updated_at
  before update on public.tags
  for each row execute function public.set_updated_at();

create type public.skill_kind as enum ('technical', 'non_technical');

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  kind public.skill_kind not null default 'technical',
  aliases text[] not null default '{}',
  icon text,
  description_md text,
  proficiency smallint check (proficiency between 1 and 5),
  show_in_tech_stack boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.skills.aliases is
  'Other names for the skill (e.g. Postgres, PSQL), used for job-description matching.';
comment on column public.skills.icon is
  'Icon reference: iconify:<set>:<name> or media:<uuid>.';

create trigger skills_set_updated_at
  before update on public.skills
  for each row execute function public.set_updated_at();

create table public.skill_tags (
  skill_id uuid not null references public.skills (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (skill_id, tag_id)
);

create index skill_tags_tag_id_idx on public.skill_tags (tag_id);

-- ---------------------------------------------------------------------------
-- Organisations, roles (experiences) and highlights
-- ---------------------------------------------------------------------------

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url text,
  logo_id uuid references public.media (id) on delete set null,
  industry text,
  location text,
  description_md text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger organizations_set_updated_at
  before update on public.organizations
  for each row execute function public.set_updated_at();

create type public.employment_type as enum (
  'full_time', 'part_time', 'contract', 'freelance', 'internship'
);
create type public.work_mode as enum ('remote', 'hybrid', 'onsite');

create table public.experiences (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  title text not null,
  employment_type public.employment_type not null default 'full_time',
  work_mode public.work_mode,
  location text,
  start_date date not null,
  end_date date,
  summary_md text,
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint experiences_dates check (end_date is null or end_date >= start_date)
);

comment on column public.experiences.end_date is 'Null means current role. Dates use month precision (day 1).';

create index experiences_organization_id_idx on public.experiences (organization_id);

create trigger experiences_set_updated_at
  before update on public.experiences
  for each row execute function public.set_updated_at();

create table public.experience_highlights (
  id uuid primary key default gen_random_uuid(),
  experience_id uuid not null references public.experiences (id) on delete cascade,
  text_md text not null,
  metric text,
  impact text,
  priority smallint not null default 3 check (priority between 1 and 5),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.experience_highlights is
  'One achievement or responsibility per row: the unit a CV variant selects.';
comment on column public.experience_highlights.impact is
  'cost | revenue | performance | scale | quality | team | ... (free text, kept short).';

create index experience_highlights_experience_id_idx
  on public.experience_highlights (experience_id);

create trigger experience_highlights_set_updated_at
  before update on public.experience_highlights
  for each row execute function public.set_updated_at();

create table public.experience_skills (
  experience_id uuid not null references public.experiences (id) on delete cascade,
  skill_id uuid not null references public.skills (id) on delete cascade,
  note text,
  primary key (experience_id, skill_id)
);

create index experience_skills_skill_id_idx on public.experience_skills (skill_id);

create table public.highlight_skills (
  highlight_id uuid not null references public.experience_highlights (id) on delete cascade,
  skill_id uuid not null references public.skills (id) on delete cascade,
  primary key (highlight_id, skill_id)
);

create index highlight_skills_skill_id_idx on public.highlight_skills (skill_id);

-- ---------------------------------------------------------------------------
-- Projects
-- ---------------------------------------------------------------------------

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  url text,
  repo_url text,
  image_id uuid references public.media (id) on delete set null,
  summary_md text,
  role text,
  start_date date,
  end_date date,
  is_featured boolean not null default false,
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_dates check (end_date is null or start_date is null or end_date >= start_date)
);

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

create table public.project_skills (
  project_id uuid not null references public.projects (id) on delete cascade,
  skill_id uuid not null references public.skills (id) on delete cascade,
  primary key (project_id, skill_id)
);

create index project_skills_skill_id_idx on public.project_skills (skill_id);

create table public.project_highlights (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  text_md text not null,
  metric text,
  priority smallint not null default 3 check (priority between 1 and 5),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index project_highlights_project_id_idx on public.project_highlights (project_id);

create trigger project_highlights_set_updated_at
  before update on public.project_highlights
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Other CV sections (names follow JSON Resume)
-- ---------------------------------------------------------------------------

create table public.education (
  id uuid primary key default gen_random_uuid(),
  institution text not null,
  url text,
  area text,
  study_type text,
  start_date date,
  end_date date,
  score text,
  courses text[] not null default '{}',
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger education_set_updated_at
  before update on public.education
  for each row execute function public.set_updated_at();

create table public.certifications (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  issuer text,
  issued_on date,
  url text,
  credential_id text,
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger certifications_set_updated_at
  before update on public.certifications
  for each row execute function public.set_updated_at();

create table public.awards (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  awarder text,
  awarded_on date,
  summary_md text,
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger awards_set_updated_at
  before update on public.awards
  for each row execute function public.set_updated_at();

create table public.languages (
  id uuid primary key default gen_random_uuid(),
  language text not null unique,
  fluency text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger languages_set_updated_at
  before update on public.languages
  for each row execute function public.set_updated_at();

create table public.volunteering (
  id uuid primary key default gen_random_uuid(),
  organization text not null,
  position text,
  url text,
  start_date date,
  end_date date,
  summary_md text,
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger volunteering_set_updated_at
  before update on public.volunteering
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Lenses (role-focused CV views) and saved variants
-- ---------------------------------------------------------------------------

create table public.cv_lenses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  headline text,
  summary_md text,
  is_default boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- At most one default lens.
create unique index cv_lenses_single_default on public.cv_lenses (is_default) where is_default;

create trigger cv_lenses_set_updated_at
  before update on public.cv_lenses
  for each row execute function public.set_updated_at();

create table public.cv_lens_weights (
  lens_id uuid not null references public.cv_lenses (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  weight numeric(3, 2) not null check (weight between 0 and 1),
  primary key (lens_id, tag_id)
);

-- Saved tailored CVs. Admin-only (holds job descriptions and drafts).
create table public.cv_variants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  lens_id uuid references public.cv_lenses (id) on delete set null,
  job_title text,
  company text,
  job_description text,
  requirements jsonb not null default '{}'::jsonb,
  selection jsonb not null default '{}'::jsonb,
  overrides jsonb not null default '{}'::jsonb,
  model text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.cv_variants.overrides is
  'Rephrased summary/bullets. Each entry must reference the source highlight id; never new facts.';

create trigger cv_variants_set_updated_at
  before update on public.cv_variants
  for each row execute function public.set_updated_at();
