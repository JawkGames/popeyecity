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
  await expect(page.locator("#actions button")).toHaveCount(6);
  await expect(page.getByRole("button", { name: "Grab" })).toHaveCount(0);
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

test("layered routes cover wide screens and are stable at rest", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1152, height: 540 });
  await page.goto("http://localhost:5198/tests/world.html");
  for (let i = 0; i < 10; i++) {
    await page.waitForFunction((level) => window.showWorld(level, 0), i);
    const stable = await page.evaluate((level) => {
      const world = document.querySelector("#world") as HTMLCanvasElement;
      const still = world.toDataURL();
      window.showWorld(level, 0);
      if (
        world.width !== 1152 ||
        world.height !== 540 ||
        world.toDataURL() !== still
      )
        return false;
      window.showWorld(level, 4200);
      if (world.toDataURL() === still) return false;
      window.showWorld(level, 0);
      return world.toDataURL() === still;
    }, i);
    expect(stable).toBe(true);
  }
});
declare global {
  interface Window {
    showWorld: (level: number, scroll: number) => boolean;
  }
}
