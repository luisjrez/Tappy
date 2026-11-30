import Problem from "./Problem.astro";

export default {
  title: "Secciones/Problema",
  component: Problem,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "L05 · #98 · Pen aboaM · Referencia: docs/design/landing/2026-11-25/aboaM.png. Copy corregido: comprobar recepción antes de entregar. Estado: pendiente de verificación integrada.",
      },
    },
  },
};

export const Default = {};
export const Narrow = { globals: { viewport: { value: "mobile1" } } };
