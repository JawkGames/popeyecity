import { test, expect } from "@playwright/test";
test("ten districts with normal stats", async ({ page }) => {
  await page.goto("http://localhost:5198/tests/campaign.html");
  await expect(page.locator("pre")).toContainText("PASS");
});
test("touch, pause, save and offline launch", async ({ page, context }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://localhost:4198");
  const tap = (name: string) =>
    page.getByRole("button", { name, exact: true }).tap();
  await tap("Start");
  if (await page.locator("#skip").isVisible())
    await page.locator("#skip").tap();
  await tap("Fight");
  await tap("Kick");
  await tap("Ⅱ");
  await expect(page.locator("h2")).toHaveText("Paused");
  await tap("Home");
  await tap("Options");
  await tap("Normal");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  await tap("Options");
  await expect(page.locator("nav button").first()).toHaveText("Hard");
  expect(errors).toEqual([]);
});
