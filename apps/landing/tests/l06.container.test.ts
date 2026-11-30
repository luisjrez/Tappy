import { test, expect } from "vitest";
import { experimental_AstroContainer } from "astro/container";
import Benefits from "../src/components/sections/Benefits.astro";
test("L06: beneficios identifican ilustraciones y recepción confirmada", async () => {
  const container = await experimental_AstroContainer.create();
  const html = await container.renderToString(Benefits);
  expect(html).toContain("Ejemplos ilustrativos");
  expect(html).toContain("transferencias confirmadas");
});

test("L06: comprobantes y avisos no se ofrecen como capacidades disponibles", async () => {
  const container = await experimental_AstroContainer.create();
  const html = await container.renderToString(Benefits);
  expect(html).toContain(
    "Comprobantes: función diseñada, pendiente de disponibilidad.",
  );
  expect(html).toContain(
    "Avisos: función diseñada, pendiente de disponibilidad.",
  );
  expect(html).not.toContain("aunque tengas la app cerrada");
  expect(html).not.toContain("Compártelo en un toque");
});
