import { expect, test } from "@playwright/test";

test("L08-TC02: CTA inicial y final conducen a explicación disponible", async ({
  page,
}) => {
  await page.goto("/");
  for (const selector of [".hero", "#conoce-tappy"]) {
    const link = page
      .locator(selector)
      .getByRole("link", { name: "Cómo funciona", exact: true });
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(/#como-funciona$/);
    await expect(page.locator("#como-funciona")).toBeInViewport();
  }
  for (const link of await page.locator('a[href^="#"], a[href^="/#"]').all()) {
    const href = await link.getAttribute("href");
    expect(href?.split("#")[1]).toBeTruthy();
    await expect(page.locator(`[id="${href?.split("#")[1]}"]`)).toHaveCount(1);
  }
  await expect(
    page.getByRole("link", {
      name: /Empieza gratis|Crear cuenta|Probar Tappy/,
    }),
  ).toHaveCount(0);
});

for (const [width, height] of [
  [320, 800],
  [360, 800],
  [768, 1024],
  [1440, 900],
]) {
  test(`L08-VC01: CTA visible a ${width}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const section = page.locator("#conoce-tappy");
    const cta = section.getByRole("link", { name: "Cómo funciona" });
    await cta.focus();
    await expect(cta).toBeFocused();
    await section.screenshot({
      path: testInfo.outputPath(`cta-final-${width}.png`),
    });
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#como-funciona$/);
  });
}
