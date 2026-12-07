import { expect, test } from "@playwright/test";

test("L07-TC03: pagador autoriza con su banco sin registro Tappy", async ({
  page,
}) => {
  await page.goto("/");
  const section = page.locator("#para-tu-cliente");
  await expect(section).toContainText("banco compatible");
  await expect(section).toContainText("sin registrarse en Tappy");
  await expect(section.locator("input, form")).toHaveCount(0);
});

test("L07-TC02: FAQ abre y cierra por teclado sin perder foco", async ({
  page,
}) => {
  await page.goto("/#ayuda");
  const question = page.getByText("¿Tappy guarda mi dinero?", { exact: true });
  await question.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByText(
      "No. El dinero llega a la cuenta bancaria receptora del comercio; Tappy no es una billetera.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(question).toBeFocused();
  await page.keyboard.press("Space");
  await expect(question.locator("..")).not.toHaveAttribute("open", "");
});

for (const [width, height] of [
  [320, 800],
  [360, 800],
  [768, 1024],
  [1440, 900],
]) {
  test(`L07-VC01: pagador y FAQ a ${width}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page
      .locator("#para-tu-cliente")
      .screenshot({ path: testInfo.outputPath(`pagador-${width}.png`) });
    await page
      .locator("#ayuda")
      .screenshot({ path: testInfo.outputPath(`faq-cerrada-${width}.png`) });
    await page.getByText("¿Tappy guarda mi dinero?", { exact: true }).click();
    await page
      .locator("#ayuda")
      .screenshot({ path: testInfo.outputPath(`faq-abierta-${width}.png`) });
  });
}
