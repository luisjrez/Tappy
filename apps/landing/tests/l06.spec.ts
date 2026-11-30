import { expect, test } from "@playwright/test";

test("L06: beneficios son ilustrativos y distinguen disponibilidad", async ({
  page,
}) => {
  await page.goto("/");
  const section = page.locator("#tus-cobros");
  await expect(section.getByRole("heading", { level: 2 })).toContainText(
    "seguimiento de tus cobros",
  );
  await expect(section).toContainText("transferencias confirmadas");
  await expect(section).toContainText("pendiente de disponibilidad");
  await expect(section).toContainText("Ejemplos ilustrativos");
});

for (const width of [320, 360, 768, 1440]) {
  test(`L06: beneficios sin desbordes a ${width}`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    const section = page.locator("#tus-cobros");
    await expect(section).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await section.screenshot({
      path: testInfo.outputPath(`beneficios-${width}.png`),
    });
    if (width === 1440)
      await page.screenshot({
        path: testInfo.outputPath("pagina-integrada-1440.png"),
        fullPage: true,
      });
  });
}
