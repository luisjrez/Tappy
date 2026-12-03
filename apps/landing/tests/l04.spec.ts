import { expect, test } from "@playwright/test";

test("L04-TC01: propuesta para micronegocios y una sola cabecera principal", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByText("Cobros CoDi para micronegocios", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Cobra con claridad",
  );
  await expect(page.getByText("Empieza gratis", { exact: true })).toHaveCount(
    0,
  );
});

for (const width of [360, 768, 1440]) {
  test(`L04-VC01: hero inicial ${width}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: testInfo.outputPath(`hero-${width}.png`),
      fullPage: true,
    });
  });
}
