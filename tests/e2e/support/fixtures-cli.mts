/** `node tests/e2e/support/fixtures-cli.mts seed|clean` (see fixtures.mts). */
import { clean, seed } from "./fixtures.mts";

const command = process.argv[2];
if (command === "seed") await seed();
else if (command === "clean") await clean();
else {
  console.error("Usage: node tests/e2e/support/fixtures-cli.mts seed|clean");
  process.exit(1);
}
console.log(`e2e fixtures: ${command} done`);
