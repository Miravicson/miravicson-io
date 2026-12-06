-- Featured projects on the home page use a wider cover image than the card
-- on /projects. Additive and nullable: readers fall back to image_id.
alter table public.projects
  add column cover_image_id uuid references public.media (id) on delete set null;

create index projects_cover_image_id_idx on public.projects (cover_image_id);
