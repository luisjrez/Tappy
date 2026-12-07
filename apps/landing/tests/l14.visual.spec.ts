import { expect, test } from "@playwright/test";

for (const [width, height] of [
  [360, 800],
  [768, 1024],
  [1440, 900],
]) {
  test(`L14: página conserva referencia aprobada a ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    for (const img of await page.locator("img").all()) {
      await img.scrollIntoViewIfNeeded();
      await expect(img).toHaveJSProperty("complete", true);
      expect(
        await img.evaluate((el: HTMLImageElement) => el.naturalWidth),
      ).toBeGreaterThan(0);
    }
    await page.evaluate(() => scrollTo(0, 0));
    await expect(page).toHaveScreenshot(`landing-${width}.png`, {
      fullPage: true,
      animations: "disabled",
    });
  });
}
