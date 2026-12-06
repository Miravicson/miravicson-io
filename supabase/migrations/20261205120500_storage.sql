-- Storage: the public "media" bucket and who may write to it.
-- Files are readable by anyone through the public URL
-- (/storage/v1/object/public/media/<path>). Uploading, replacing, deleting
-- and listing require public.is_admin().
-- Folder convention: posts/<slug>/..., projects/..., profile/..., resume/...

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  20971520, -- 20 MiB; the Free plan caps uploads at 50 MB
  array[
    'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif',
    'image/svg+xml', 'application/pdf'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "media: admin read" on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));

create policy "media: admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (select public.is_admin()));

create policy "media: admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and (select public.is_admin()))
  with check (bucket_id = 'media' and (select public.is_admin()));

create policy "media: admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));
