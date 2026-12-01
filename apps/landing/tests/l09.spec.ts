import { expect, test } from "@playwright/test";

test("L09-TC01: footer permite volver al inicio y explica el límite bancario", async ({
  page,
}) => {
  await page.goto("/#ayuda");
  const footer = page.getByRole("contentinfo");
  await expect(footer).toContainText(
    "Tappy no es un banco. Tappy no custodia fondos.",
  );
  await expect(footer).toContainText(
    "El pago se autoriza desde una institución bancaria compatible.",
  );
  const home = footer.getByRole("link", { name: "Tappy, volver al inicio" });
  await home.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("L09-TC02: omite contacto y enlaces legales sin destinos inventados", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("contentinfo")).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: /contacto|hablar con nosotros|privacidad|términos/i,
    }),
  ).toHaveCount(0);
  await expect(
    page.locator(
      'a[href=""], a[href="#"], a[href^="mailto:"], a[href^="tel:"]',
    ),
  ).toHaveCount(0);
});

test("L09-TC03: navegar no captura datos ni carga terceros", async ({
  page,
  context,
}) => {
  const requests: { url: string; type: string }[] = [];
  page.on("request", (request) =>
    requests.push({ url: request.url(), type: request.resourceType() }),
  );
  await page.goto("/");
  await page.getByText("¿Tappy guarda mi dinero?", { exact: true }).click();
  await page.getByRole("contentinfo").getByRole("link").click();
  await page.waitForLoadState("networkidle");
  const origin = new URL(page.url()).origin;
  expect(
    requests.filter((request) => new URL(request.url).origin !== origin),
  ).toEqual([]);
  expect(
    requests.filter((request) =>
      ["xhr", "fetch", "websocket", "eventsource"].includes(request.type),
    ),
  ).toEqual([]);
  expect(await context.cookies()).toEqual([]);
  expect(
    await page.evaluate(() => ({
      local: localStorage.length,
      session: sessionStorage.length,
    })),
  ).toEqual({ local: 0, session: 0 });
  await expect(page.locator("form, input, textarea, select")).toHaveCount(0);
});

for (const [width, height] of [
  [320, 800],
  [360, 800],
  [768, 1024],
  [1440, 900],
]) {
  test(`L09-VC01: footer sin desbordes a ${width}`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    const footer = page.getByRole("contentinfo");
    await footer.scrollIntoViewIfNeeded();
    expect(
      await footer.evaluate(
        (element) => element.scrollWidth <= element.clientWidth,
      ),
    ).toBe(true);
    await footer.screenshot({
      path: testInfo.outputPath(`footer-${width}.png`),
    });
    await footer.getByRole("link").focus();
    await footer.screenshot({
      path: testInfo.outputPath(`footer-foco-${width}.png`),
    });
  });
}
