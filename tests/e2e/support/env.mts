/**
 * Environment for the browser tests. They only ever run against the LOCAL
 * Supabase stack: the URL and keys come from .env.development.local (written
 * by `pnpm db:env`), and anything that isn't localhost stops the run.
 */
import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

// Run from the repo root (pnpm scripts do). No import.meta: Playwright loads
// these modules as CommonJS.
export const ROOT = `${process.cwd()}/`;
const ENV_FILE = `${ROOT}.env.development.local`;

if (!process.env.E2E_ENV_LOADED) {
  if (!existsSync(ENV_FILE)) {
    throw new Error(
      "tests/e2e: .env.development.local is missing. Start the local stack (pnpm db:start) and run pnpm db:env."
    );
  }
  // The file wins over the shell, so a production URL exported in the shell
  // can't leak in.
  for (const key of [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_SECRET_KEY",
  ]) {
    delete process.env[key];
  }
  process.loadEnvFile(ENV_FILE);
  process.env.E2E_ENV_LOADED = "1";
}

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SECRET = process.env.SUPABASE_SECRET_KEY ?? "";

const { hostname } = new URL(SUPABASE_URL || "http://invalid");
if (!["127.0.0.1", "localhost", "::1", "[::1]"].includes(hostname)) {
  throw new Error(
    `tests/e2e only run against the local Supabase stack, not ${hostname}.`
  );
}
if (!SECRET) throw new Error("tests/e2e: SUPABASE_SECRET_KEY is missing.");

export const PORT = Number(process.env.E2E_PORT ?? 3107);
export const BASE_URL = `http://localhost:${PORT}`;

/** Service-role client: bypasses RLS, for fixtures and checking stored rows. */
export const db = createClient(SUPABASE_URL, SECRET, {
  auth: { persistSession: false, autoRefreshToken: false },
});

/** Test accounts (local only). */
export const USERS = {
  admin: { email: "e2e-admin@example.test", password: "e2e-admin-pass-1" },
  // Signs out in the navigation test. Sign-out ends every session of the
  // user, so it can't share the main admin's saved login.
  logout: { email: "e2e-logout@example.test", password: "e2e-logout-pass-1" },
  plain: { email: "e2e-plain@example.test", password: "e2e-plain-pass-1" },
} as const;

export const ADMIN_STATE = `${ROOT}tests/e2e/.auth/admin.json`;
