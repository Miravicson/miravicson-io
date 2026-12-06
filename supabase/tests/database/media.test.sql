-- Guards for the admin media library (lib/admin/media.ts, lib/storage/limits.ts).
-- Run with: pnpm db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

-- The in-use check in lib/admin/media.ts (collectUses) lists every column
-- that references public.media. A new one must be added there, then here.
select is(
  (select array_agg(format('%s.%s', c.conrelid::regclass, a.attname)
                    order by format('%s.%s', c.conrelid::regclass, a.attname))
   from pg_constraint c
   join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
   where c.contype = 'f' and c.confrelid = 'public.media'::regclass),
  array[
    'organizations.logo_id',
    'posts.cover_id',
    'posts.og_image_id',
    'profile.avatar_id',
    'profile.avatar_small_id',
    'profile.resume_id',
    'projects.cover_image_id',
    'projects.image_id',
    'series.cover_id'
  ],
  'every foreign key to media is covered by the admin in-use check'
);

-- lib/storage/limits.ts mirrors the bucket's rules for client-side checks.
select is(
  (select file_size_limit from storage.buckets where id = 'media'),
  20971520::bigint,
  'media bucket size limit matches MEDIA_MAX_BYTES (20 MiB)'
);
select is(
  (select array(select unnest(allowed_mime_types) order by 1)
   from storage.buckets where id = 'media'),
  array['application/pdf', 'image/avif', 'image/gif', 'image/jpeg',
        'image/png', 'image/svg+xml', 'image/webp'],
  'media bucket MIME types match MEDIA_MIME_TYPES'
);

select * from finish();
rollback;
