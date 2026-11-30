import ActionLink from "./previews/ActionLinkPreview.astro";

export default {
  title: "Fundamentos/ActionLink",
  component: ActionLink,
  parameters: {
    docs: {
      description: {
        component:
          "L13 #96 · Pen v8LGy / w7Vwm1 / Fo93N. Componente compartido con la landing. Estado: base en revisión.",
      },
    },
  },
  args: { href: "/#como-funciona", label: "Cómo funciona" },
};
export const Primary = {};
export const Secondary = { args: { variant: "secondary" } };
export const LongText = {
  args: { label: "Conoce cómo funciona Tappy para los cobros de tu negocio" },
};
