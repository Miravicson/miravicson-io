import { execFileSync } from "node:child_process";
import { ROOT } from "./env.mts";
import { clean } from "./fixtures.mts";

/** After the run: remove fixture rows, undo the build's next-env.d.ts edit. */
export default async function teardown() {
  await clean();
  try {
    execFileSync("git", ["checkout", "-q", "next-env.d.ts"], { cwd: ROOT });
  } catch {
    // Not a git checkout, or nothing to restore.
  }
}
