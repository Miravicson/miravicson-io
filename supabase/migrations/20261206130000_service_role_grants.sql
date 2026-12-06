-- The secret key (service_role) runs server-side scripts such as
-- `pnpm db:seed`. Newer Supabase projects no longer grant table privileges to
-- the Data API roles by default, so grant them explicitly, as the RLS
-- migration does for anon/authenticated. service_role bypasses RLS; it is
-- never exposed to the browser.
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Tables created by later migrations (run as postgres) get the same grants.
alter default privileges for role postgres in schema public
  grant select, insert, update, delete on tables to service_role;
alter default privileges for role postgres in schema public
  grant usage, select on sequences to service_role;
