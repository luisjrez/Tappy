import HowItWorks from "./HowItWorks.astro";

export default {
  title: "Secciones/ComoFunciona",
  component: HowItWorks,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "L05 · #98 · Pen mBQBr · Referencia: docs/design/landing/2026-11-25/mBQBr.png. Ilustraciones HTML, sin canales no confirmados ni solicitud equivalente a recepción. Estado: pendiente de verificación integrada.",
      },
    },
  },
};

export const Default = {};
export const Narrow = { globals: { viewport: { value: "mobile1" } } };
