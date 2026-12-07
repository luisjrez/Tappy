import { expect, test } from "@playwright/test";

const sections = [
  "header",
  "hero",
  "problem",
  "howitworks",
  "benefits",
  "payer",
  "faq",
  "finalcta",
  "footer",
];

test("L14-TC01: catálogo publica las nueve secciones compartidas", async ({
  request,
}) => {
  const response = await request.get("/index.json");
  expect(response.ok()).toBe(true);
  const index = await response.json();
  for (const section of sections) {
    expect(index.entries[`secciones-${section}--default`]).toBeDefined();
  }
});

for (const section of sections) {
  test(`L14-TC01: ${section} muestra componente, referencia y estados responsive`, async ({
    page,
  }, testInfo) => {
    await page.goto(
      `/iframe.html?id=secciones-${section}--default&viewMode=story`,
    );
    await expect(
      page.getByRole("complementary", { name: "Referencia de implementación" }),
    ).toContainText("Estado: implementación en revisión");
    await expect(
      page.getByRole("link", { name: /Referencia Pen:/ }),
    ).toHaveAttribute("href", /LANDING_DESIGN_REFERENCES\.md#/);
    await expect(page.getByRole("link", { name: /L0[4-9] · #/ })).toBeVisible();
    const component = page.locator("[data-section-preview]");
    await expect(component).toBeVisible();
    for (const [width, height] of [
      [360, 800],
      [768, 1024],
      [1440, 900],
    ]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await component.screenshot({
        path: testInfo.outputPath(`${section}-${width}.png`),
      });
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await component.screenshot({
      path: testInfo.outputPath(`${section}-reduced-motion.png`),
    });
  });
}

for (const section of ["header", "hero", "finalcta"]) {
  test(`L14-TC01: ${section} activa destinos locales reales con teclado`, async ({
    page,
  }, testInfo) => {
    await page.goto(
      `/iframe.html?id=secciones-${section}--default&viewMode=story`,
    );
    const links = page.locator("[data-section-preview] a[href^='#']");
    await expect(links.first()).toBeVisible();
    const count = await links.count();
    expect(count).toBeGreaterThan(0);
    for (let index = 0; index < count; index++) {
      const link = links.nth(index);
      const href = await link.getAttribute("href");
      expect(href).not.toBe("#");
      await link.focus();
      await expect(link).toBeFocused();
      await link.screenshot({
        path: testInfo.outputPath(`${section}-link-${index}-focus.png`),
      });
      await page.keyboard.press("Enter");
      await expect(page.locator(href!)).toBeInViewport();
      await expect(page.locator(href!)).toBeFocused();
      await link.hover();
      await link.screenshot({
        path: testInfo.outputPath(`${section}-link-${index}-hover.png`),
      });
    }
  });
}

test("L14-TC01: FAQ tiene stories cerrada y abierta con interacción nativa", async ({
  page,
}, testInfo) => {
  await page.goto("/iframe.html?id=secciones-faq--default&viewMode=story");
  const first = page.locator("details").first();
  await expect(first).not.toHaveAttribute("open", "");
  await first.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(first).toHaveAttribute("open", "");
  await expect(first.locator("p")).toBeVisible();
  await page.keyboard.press("Space");
  await expect(first).not.toHaveAttribute("open", "");
  await page.goto("/iframe.html?id=secciones-faq--open&viewMode=story");
  await expect(first).toHaveAttribute("open", "");
  await expect(first.locator("p")).toBeVisible();
  await page
    .locator("[data-section-preview]")
    .screenshot({ path: testInfo.outputPath("faq-open.png") });
});
