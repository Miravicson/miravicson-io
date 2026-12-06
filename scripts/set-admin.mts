/**
 * Grant (or revoke) the admin role for a Supabase Auth user.
 *
 * Sets `app_metadata.role = "admin"`, which is what `public.is_admin()` checks.
 * `app_metadata` can only be written with the secret key, never by the user.
 * If the user doesn't exist and ADMIN_PASSWORD is set, it is created
 * (email already confirmed).
 *
 * Usage (Node 24 runs TypeScript directly):
 *   SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/set-admin.mts you@example.com
 *   SUPABASE_URL=... SUPABASE_SECRET_KEY=... ADMIN_PASSWORD=... node scripts/set-admin.mts you@example.com
 *   ... node scripts/set-admin.mts you@example.com --revoke
 *
 * SUPABASE_URL falls back to NEXT_PUBLIC_SUPABASE_URL. Any URL other than the
 * local stack also needs --production plus the project ref confirmation
 * (see scripts/lib/target.mts).
 *
 * Local stack only: the email and password default to LOCAL_ADMIN_EMAIL and
 * LOCAL_ADMIN_PASSWORD (written to .env.development.local by `pnpm db:env`).
 * They are ignored for any other target, so a local password can never be
 * used to create a production account.
 */
import { createClient, type User } from "@supabase/supabase-js";
import { describeTarget, ensureWritableTarget } from "./lib/target.mts";

const args = process.argv.slice(2);
const revoke = args.includes("--revoke");
const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const isLocal = url ? describeTarget(url).isLocal : false;
const email =
  args.find((a) => !a.startsWith("--")) ??
  (isLocal ? process.env.LOCAL_ADMIN_EMAIL : undefined);
const password =
  process.env.ADMIN_PASSWORD ??
  (isLocal ? process.env.LOCAL_ADMIN_PASSWORD : undefined);

if (!email || !url || !secretKey) {
  console.error(
    "Usage: SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/set-admin.mts <email> [--revoke] [--production]"
  );
  process.exit(1);
}

await ensureWritableTarget(url, args);

const supabase = createClient(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function findUserByEmail(target: string): Promise<User | null> {
  const wanted = target.toLowerCase();
  for (let page = 1; ; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error) throw error;
    const match = data.users.find((u) => u.email?.toLowerCase() === wanted);
    if (match) return match;
    if (data.users.length < 200) return null;
  }
}

let user = await findUserByEmail(email);

if (!user) {
  if (revoke || !password) {
    console.error(
      `No user with email ${email}. Set ADMIN_PASSWORD to create one.`
    );
    process.exit(1);
  }
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;
  user = data.user;
  console.log(`Created user ${email}.`);
}

const appMetadata = { ...user.app_metadata };
if (revoke) delete appMetadata.role;
else appMetadata.role = "admin";

const { error } = await supabase.auth.admin.updateUserById(user.id, {
  app_metadata: appMetadata,
});
if (error) throw error;

console.log(
  revoke
    ? `Removed the admin role from ${email}.`
    : `${email} is now an admin. Sign out and in again to refresh the session.`
);
