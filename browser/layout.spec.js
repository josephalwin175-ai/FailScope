import { test, expect } from "@playwright/test";
for (const [width, height] of [
  [1280, 720],
  [390, 844],
]) {
  test("editor and quick guide at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.locator(".service")).toHaveCount(6);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(450);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if (process.env.CAPTURE)
      await page.screenshot({
        path: ".local/" + width + ".png",
        fullPage: true,
      });
    const button = (name) => page.getByRole("button", { name, exact: true });
    await button("Quick guide").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await button("Focus mode").click();
    await expect(page.locator(".library")).toBeHidden();
    await button("Show panels").click();
    await button("Rename project").click();
    await page.getByLabel("Name", { exact: true }).fill("Interview demo");
    await button("Apply name").click();
    await expect(button("Interview demo")).toBeVisible();
    await page.keyboard.press("Control+z");
    await expect(page.locator(".project")).toHaveText("E-Commerce");
    await page.keyboard.press("Control+Shift+z");
    await expect(button("Interview demo")).toBeVisible();
    await button("New").click();
    await button("Cancel").click();
    await expect(button("Interview demo")).toBeVisible();
  });
}
