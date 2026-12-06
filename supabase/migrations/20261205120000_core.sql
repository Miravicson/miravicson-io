-- Core: helpers, media registry, profile.
-- Access rules (RLS) for every table live in 20261205120400_rls.sql.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- The single place that decides who is an admin. RLS policies call this, so
-- moving away from Supabase Auth means rewriting only this function.
-- `app_metadata` can only be changed with the service role, never by the user.
create or replace function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

comment on function public.is_admin() is
  'True when the current JWT has app_metadata.role = admin.';

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Media registry: every image and file the site uses.
-- Content refers to files only as `media:<id>`; `provider` + lib/storage turn
-- that into a URL, so files can move between providers without content edits.
-- ---------------------------------------------------------------------------

create type public.media_provider as enum ('supabase', 's3', 'external');

create table public.media (
  id uuid primary key default gen_random_uuid(),
  provider public.media_provider not null default 'supabase',
  bucket text,
  path text,
  external_url text,
  alt text not null default '',
  caption text,
  width integer check (width > 0),
  height integer check (height > 0),
  mime text,
  size_bytes bigint check (size_bytes >= 0),
  checksum text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint media_location check (
    (provider = 'external' and external_url is not null)
    or (provider <> 'external' and bucket is not null and path is not null)
  ),
  constraint media_object_unique unique (provider, bucket, path)
);

comment on table public.media is
  'Registry of every stored or external file. Referenced from content as media:<id>.';

create trigger media_set_updated_at
  before update on public.media
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Profile (single row) and admin-only contact details
-- ---------------------------------------------------------------------------

create table public.profile (
  id boolean primary key default true check (id),
  name text not null,
  designation text not null default '',
  headline text,
  email text,
  location text,
  github_username text,
  avatar_id uuid references public.media (id) on delete set null,
  avatar_small_id uuid references public.media (id) on delete set null,
  about_title text,
  about_md text not null default '',
  current_project text,
  current_project_url text,
  resume_id uuid references public.media (id) on delete set null,
  resume_url text,
  seo jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profile is 'Site owner profile. Exactly one row (id = true).';

create trigger profile_set_updated_at
  before update on public.profile
  for each row execute function public.set_updated_at();

-- Not publicly readable: used by the admin and, when chosen, the CV.
create table public.profile_private (
  id boolean primary key default true check (id),
  phone text,
  address text,
  updated_at timestamptz not null default now()
);

comment on table public.profile_private is 'Admin-only contact details. Exactly one row.';

create trigger profile_private_set_updated_at
  before update on public.profile_private
  for each row execute function public.set_updated_at();

create table public.social_links (
  id uuid primary key default gen_random_uuid(),
  network text not null,
  label text not null,
  url text not null,
  icon text,
  show_in_header boolean not null default true,
  show_in_footer boolean not null default true,
  show_on_cv boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint social_links_network_unique unique (network)
);

comment on column public.social_links.icon is
  'Icon reference: iconify:<set>:<name> or media:<uuid>.';

create trigger social_links_set_updated_at
  before update on public.social_links
  for each row execute function public.set_updated_at();
