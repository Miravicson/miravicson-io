/**
 * Guard for scripts that write to Supabase (set-admin, seed, migrations of
 * content). The local stack is always allowed. Anything else counts as
 * production and needs BOTH:
 *   1. the `--production` flag, and
 *   2. confirming the project ref: typed at the prompt, or passed as
 *      CONFIRM_PROJECT_REF=<ref> for non-interactive runs.
 */
import { createInterface } from "node:readline/promises";

const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]", "::1"]);

export interface Target {
  url: string;
  isLocal: boolean;
  /** Supabase project ref (`<ref>.supabase.co`), or the hostname otherwise. */
  label: string;
}

export function describeTarget(url: string): Target {
  const { hostname } = new URL(url);
  const isLocal = LOCAL_HOSTS.has(hostname);
  const label = hostname.endsWith(".supabase.co")
    ? hostname.slice(0, -".supabase.co".length)
    : hostname;
  return { url, isLocal, label };
}

/**
 * Resolves when it is safe to write to `url`; exits the process otherwise.
 * `argv` is the script's arguments (checked for `--production`).
 */
export async function ensureWritableTarget(
  url: string,
  argv: string[],
  {
    confirmRef = process.env.CONFIRM_PROJECT_REF,
    interactive = process.stdin.isTTY,
  }: { confirmRef?: string; interactive?: boolean } = {}
): Promise<Target> {
  const target = describeTarget(url);
  if (target.isLocal) {
    console.log(`Target: local Supabase (${url})`);
    return target;
  }

  if (!argv.includes("--production")) {
    console.error(
      `Refusing to write to ${target.label} (${url}): it is not the local stack.\n` +
        "Re-run with --production if you really mean the live project."
    );
    process.exit(2);
  }

  let typed = confirmRef;
  if (!typed && interactive) {
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    typed = await rl.question(
      `You are about to write to PRODUCTION (${target.label}). Type the project ref to continue: `
    );
    rl.close();
  }

  if (typed?.trim() !== target.label) {
    console.error(
      `Confirmation did not match "${target.label}". Nothing was changed.`
    );
    process.exit(2);
  }

  console.log(`Target: PRODUCTION ${target.label} (confirmed)`);
  return target;
}
