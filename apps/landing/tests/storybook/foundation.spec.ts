import { expect, test, type Locator } from "@playwright/test";

test("L13-TC01/03: catálogo contiene contenedor y referencias visibles", async ({
  page,
  request,
}) => {
  const response = await request.get("/index.json");
  expect(response.ok()).toBe(true);
  const index = await response.json();
  expect(index.entries["fundamentos-container--default"]).toBeDefined();
  await page.goto(
    "/iframe.html?id=fundamentos-actionlink--primary&viewMode=story",
  );
  await expect(
    page.getByRole("link", { name: "Cómo funciona", exact: true }),
  ).toBeVisible();
});

test("L13-TC02: página y story renderizan la misma apariencia del CTA", async ({
  browser,
}, testInfo) => {
  const page = await browser.newPage();
  const story = await browser.newPage();
  await page.goto("http://127.0.0.1:4395/");
  await story.goto(
    "/iframe.html?id=fundamentos-actionlink--primary&viewMode=story",
  );
  const landingCta = page
    .locator(".hero")
    .getByRole("link", { name: "Cómo funciona", exact: true });
  const storyCta = story.getByRole("link", {
    name: "Cómo funciona",
    exact: true,
  });
  const appearance = async (target: Locator) =>
    target.evaluate((link) => {
      const style = getComputedStyle(link);
      return {
        background: style.backgroundColor,
        color: style.color,
        font: style.fontFamily,
        radius: style.borderRadius,
        height: style.minHeight,
        label: link.textContent?.trim(),
      };
    });
  await page.evaluate(() => document.fonts.ready);
  await story.evaluate(() => document.fonts.ready);
  expect(await appearance(landingCta)).toEqual(await appearance(storyCta));
  for (const [name, target] of [
    ["landing", landingCta],
    ["storybook", storyCta],
  ] as const) {
    await target.screenshot({ path: testInfo.outputPath(`${name}-cta.png`) });
  }
  await page.close();
  await story.close();
});

for (const [width, height] of [
  [320, 800],
  [360, 800],
  [768, 1024],
  [1440, 900],
]) {
  test(`L13-TC03: variantes y foco por teclado a ${width}`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height });
    for (const variant of ["primary", "secondary", "long-text"]) {
      await page.goto(
        `/iframe.html?id=fundamentos-actionlink--${variant}&viewMode=story`,
      );
      const cta = page.locator("a.action-link");
      await expect(cta).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: testInfo.outputPath(`${variant}-${width}-normal.png`),
        fullPage: true,
      });
      await cta.hover();
      expect(await cta.evaluate((link) => getComputedStyle(link).filter)).toBe(
        "brightness(0.9)",
      );
      await page.screenshot({
        path: testInfo.outputPath(`${variant}-${width}-hover.png`),
        fullPage: true,
      });
      await page.mouse.move(0, 0);
      await page.keyboard.press("Tab");
      await expect(cta).toBeFocused();
      expect(
        await cta.evaluate((link) => getComputedStyle(link).outlineStyle),
      ).toBe("solid");
      await expect(
        page.getByRole("link", { name: /Referencia Pen/ }),
      ).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await page.screenshot({
        path: testInfo.outputPath(`${variant}-${width}-focus.png`),
        fullPage: true,
      });
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(
        new RegExp(`iframe\\.html.*#como-funciona$`),
      );
      await expect(
        page.getByRole("heading", { name: "Destino de ejemplo del enlace" }),
      ).toBeInViewport();
      await expect(page.locator("#como-funciona")).toBeFocused();
    }
  });
}

test("L13-VC01: ampliación CSS al 200% conserva CTA y destino operables", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(
    "/iframe.html?id=fundamentos-actionlink--long-text&viewMode=story",
  );
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => {
    document.documentElement.style.zoom = "2";
  });
  const cta = page.locator("a.action-link");
  await expect(cta).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.keyboard.press("Tab");
  await expect(cta).toBeFocused();
  await page.screenshot({
    path: testInfo.outputPath("long-text-css-zoom-200.png"),
    fullPage: true,
  });
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Destino de ejemplo del enlace" }),
  ).toBeInViewport();
});

test("L13-TC01: contenedor estático sin assets fallidos", async ({
  page,
}, testInfo) => {
  const failures: string[] = [];
  page.on("requestfailed", (request) => failures.push(request.url()));
  page.on("response", (response) => {
    if (response.status() >= 400) failures.push(response.url());
  });
  await page.goto(
    "/iframe.html?id=fundamentos-container--default&viewMode=story",
  );
  await expect(
    page.getByRole("heading", { name: "Contenido compartido" }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(failures).toEqual([]);
  await page.screenshot({
    path: testInfo.outputPath("container.png"),
    fullPage: true,
  });
});
