import type { Page } from "@playwright/test";

/**
 * From the contractor portal to the desktop, the way a player would: the
 * very first boot plays through to the login screen and the player signs
 * in; every later boot is skipped (BUILD_SPEC set piece 1).
 */
export async function passBoot(page: Page) {
  const boot = page.locator(".boot-sequence");
  await boot.waitFor();
  const skip = page.getByRole("button", {
    name: "Skip boot sequence",
    exact: true,
  });
  if (await skip.count()) await skip.click();
  else
    await page
      .getByRole("button", { name: "Enter Bramble OS →", exact: true })
      .click({ timeout: 20000 });
  await boot.waitFor({ state: "detached" });
}
