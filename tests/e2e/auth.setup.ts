import { test as setup } from "@playwright/test";
import { DEV, MEMBER, STATE, logIn } from "./helpers";

/*
 * Logs in once per run and saves the cookies, so specs that only need to *be*
 * signed in don't each pay for a bcrypt check and a full login round trip.
 * The specs that test logging in itself still do it by hand.
 */
setup("sign in the Admin Dev", async ({ page }) => {
  await logIn(page, DEV);
  await page.context().storageState({ path: STATE.dev });
});

setup("sign in a member", async ({ page }) => {
  await logIn(page, MEMBER);
  await page.context().storageState({ path: STATE.member });
});
