-- Blog: series, posts, topics, skills links, slug redirects, revisions.
-- See CMS_PLAN.md "Blog data model".

create table public.series (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  description_md text,
  cover_id uuid references public.media (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger series_set_updated_at
  before update on public.series
  for each row execute function public.set_updated_at();

create type public.post_status as enum ('draft', 'scheduled', 'published', 'archived');

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  subtitle text,
  excerpt text,
  body_md text not null default '',
  cover_id uuid references public.media (id) on delete set null,
  cover_alt text,
  og_image_id uuid references public.media (id) on delete set null,
  status public.post_status not null default 'draft',
  published_at timestamptz,
  content_updated_at timestamptz,
  reading_time_min smallint check (reading_time_min >= 0),
  word_count integer check (word_count >= 0),
  is_featured boolean not null default false,
  featured_rank smallint,
  series_id uuid references public.series (id) on delete set null,
  series_order smallint,
  show_toc boolean not null default true,
  canonical_url text,
  seo_title text,
  seo_description text,
  noindex boolean not null default false,
  show_on_cv boolean not null default false,
  has_mermaid boolean not null default false,
  has_code boolean not null default false,
  search tsvector generated always as (
    setweight(to_tsvector('english'::regconfig, coalesce(title, '')), 'A')
    || setweight(
      to_tsvector('english'::regconfig, coalesce(subtitle, '') || ' ' || coalesce(excerpt, '')),
      'B'
    )
    || setweight(to_tsvector('english'::regconfig, coalesce(body_md, '')), 'C')
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Anything that is (or was) public needs a publish date.
  constraint posts_published_at_required check (status = 'draft' or published_at is not null),
  constraint posts_series_order check (series_id is null or series_order is not null)
);

comment on column public.posts.body_md is
  'Markdown + directives (CMS_PLAN.md Phase 4). Content is data, never compiled as code.';
comment on column public.posts.status is
  'scheduled = public once published_at <= now(). archived = out of feeds, still reachable by URL.';

create index posts_feed_idx on public.posts (status, published_at desc);
create index posts_series_idx on public.posts (series_id, series_order) where series_id is not null;
create index posts_search_idx on public.posts using gin (search);

create trigger posts_set_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

-- content_updated_at moves only when the title or body actually change.
create or replace function public.posts_track_content_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.content_updated_at = coalesce(new.content_updated_at, new.published_at, now());
  elsif new.body_md is distinct from old.body_md or new.title is distinct from old.title then
    new.content_updated_at = now();
  end if;
  return new;
end;
$$;

create trigger posts_track_content_update
  before insert or update on public.posts
  for each row execute function public.posts_track_content_update();

create table public.post_tags (
  post_id uuid not null references public.posts (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  sort_order integer not null default 0,
  primary key (post_id, tag_id)
);

create index post_tags_tag_id_idx on public.post_tags (tag_id);

create table public.post_skills (
  post_id uuid not null references public.posts (id) on delete cascade,
  skill_id uuid not null references public.skills (id) on delete cascade,
  primary key (post_id, skill_id)
);

create index post_skills_skill_id_idx on public.post_skills (skill_id);

-- Old slugs keep working: the page looks them up and permanently redirects.
create table public.post_slug_redirects (
  old_slug text primary key,
  post_id uuid not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index post_slug_redirects_post_id_idx on public.post_slug_redirects (post_id);

-- Runs as the caller. Only admins can change a slug, and admins can write
-- redirects, so no elevated rights are needed.
create or replace function public.posts_record_slug_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.slug is distinct from old.slug then
    insert into public.post_slug_redirects (old_slug, post_id)
    values (old.slug, new.id)
    on conflict (old_slug) do update set post_id = excluded.post_id;
    -- The new slug is live again, so it must not redirect anywhere.
    delete from public.post_slug_redirects where old_slug = new.slug;
  end if;
  return new;
end;
$$;

create trigger posts_record_slug_change
  after update of slug on public.posts
  for each row execute function public.posts_record_slug_change();

-- Admin-only history of title + body.
create table public.post_revisions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  title text not null,
  body_md text not null,
  note text,
  created_at timestamptz not null default now()
);

create index post_revisions_post_id_idx on public.post_revisions (post_id, created_at desc);
