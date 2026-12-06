-- Simple Icons removed its Java logo, so the seeded ref no longer resolves.
-- Point it at the Boxicons Java logo; only rows still using the old ref change.
update public.skills
set icon = 'iconify:bxl:java'
where icon = 'iconify:simple-icons:java';
