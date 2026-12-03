import { expect, test } from "vitest";
import { experimental_AstroContainer } from "astro/container";
import Problem from "../src/components/sections/Problem.astro";
import HowItWorks from "../src/components/sections/HowItWorks.astro";

test("L05: el HTML explica recepción validada sin ofrecer canales pendientes", async () => {
  const container = await experimental_AstroContainer.create();
  const problem = await container.renderToString(Problem);
  const steps = await container.renderToString(HowItWorks);
  expect(problem).toContain("comprobar la recepción antes de entregar");
  expect(steps).toContain("validar la evidencia de recepción");
  expect(steps).toContain("un QR no confirma el pago");
  expect(steps).not.toMatch(
    /NFC|Tap to Pay|Enviar al celular|Compartir enlace/,
  );
  expect(steps.match(/<figcaption/g)).toHaveLength(3);
});
