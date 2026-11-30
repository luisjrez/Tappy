import Benefits from "./Benefits.astro";
export default {
  title: "Secciones/Beneficios",
  component: Benefits,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "L06 · #99 · Pen W72wy (NvxvB, r8djG). Referencia: docs/design/landing/2026-11-25/W72wy.png. Estado: implementación inicial pendiente de comparación integrada. Importes ficticios; comprobantes y avisos pendientes de disponibilidad.",
      },
    },
  },
};
export const Default = {};
export const Narrow = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
