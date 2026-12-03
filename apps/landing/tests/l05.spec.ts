import { expect, test } from "@playwright/test";

test("L05-TC01: el recorrido distingue solicitar de recibir", async ({
  page,
}) => {
  await page.goto("/");
  const steps = page.locator("#como-funciona");
  await expect(steps.getByRole("heading", { level: 3 })).toHaveText([
    "Escribe el monto",
    "Genera la solicitud",
    "Comprueba el estado",
  ]);
  await expect(steps).toContainText("MXN");
  await expect(steps).toContainText("validar la evidencia de recepción");
  await expect(steps).toContainText("un QR no confirma el pago");
  await expect(page.locator("#problema")).toContainText(
    "comprobar la recepción antes de entregar",
  );
});

test("L05-TC02: canales sujetos a compatibilidad sin capacidades no confirmadas", async ({
  page,
}) => {
  await page.goto("/");
  const steps = page.locator("#como-funciona");
  await expect(steps).toContainText(
    "La disponibilidad depende del recorrido bancario compatible",
  );
  await expect(steps).not.toContainText(
    /NFC|Tap to Pay|Enviar al celular|Compartir enlace/,
  );
  await expect(steps.locator("figcaption")).toHaveText([
    "Ejemplo ilustrativo",
    "Ejemplo ilustrativo",
    "Ejemplo ilustrativo",
  ]);
});

for (const width of [320, 360, 768, 1440]) {
  test(`L05-TC03: lectura y reflow a ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: width === 768 ? 1024 : 900 });
    await page.goto("/");
    for (const id of ["problema", "como-funciona"]) {
      const section = page.locator(`#${id}`);
      await section.scrollIntoViewIfNeeded();
      await expect(section.getByRole("heading", { level: 2 })).toBeVisible();
      const entries = section.locator("ol > li");
      await expect(entries).toHaveCount(3);
      const boxes = await entries.evaluateAll((elements) =>
        elements.map((element) => {
          const box = element.getBoundingClientRect();
          return { left: box.left, right: box.right, top: box.top };
        }),
      );
      for (const box of boxes) {
        expect(box.left).toBeGreaterThanOrEqual(0);
        expect(box.right).toBeLessThanOrEqual(width);
      }
      if (width <= 768) {
        expect(boxes[1].top).toBeGreaterThan(boxes[0].top);
        expect(boxes[2].top).toBeGreaterThan(boxes[1].top);
      }
      await section.screenshot({
        path: testInfo.outputPath(`${id}-${width}.png`),
      });
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
}
