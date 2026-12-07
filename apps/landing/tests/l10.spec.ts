import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("L10-TC02: saltar navegación lleva el foco al contenido", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Saltar al contenido" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
});

test.describe("Auditoría axe", () => {
  test.use({ javaScriptEnabled: true });
  for (const width of [360, 768, 1440]) {
    test(`L10-TC03: auditoría accesible con movimiento reducido a ${width}`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({ width, height: width === 768 ? 1024 : 900 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      await testInfo.attach("axe", {
        body: JSON.stringify(result.violations, null, 2),
        contentType: "application/json",
      });
      expect(result.violations).toEqual([]);
    });
  }
});
