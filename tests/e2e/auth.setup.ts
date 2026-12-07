import { expect, test as setup } from "@playwright/test";
import { ADMIN_STATE, USERS } from "./support/env.mts";
import { ensureUser, login } from "./support/helpers";

setup("create the test users and sign the admin in", async ({ page }) => {
  await ensureUser(USERS.admin, { admin: true });
  await ensureUser(USERS.logout, { admin: true });
  await ensureUser(USERS.plain, { admin: false });

  await login(page, USERS.admin, "/admin");
  await expect(
    page.getByRole("heading", { level: 1, name: "Dashboard" })
  ).toBeVisible();
  await page.context().storageState({ path: ADMIN_STATE });
});
