import SectionPreview from "../previews/SectionPreview.astro";

export default {
  title: "Secciones/Faq",
  component: SectionPreview,
  parameters: { layout: "fullscreen" },
  args: {
    section: "Faq",
    reference: "Diseño nuevo: FAQ",
    ticket: "L07",
    issue: 100,
    referenceAnchor: "pagador-y-ayuda",
  },
};

export const Default = {};

export const Open = {
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const question = canvasElement.querySelector("summary");
    if (!(question instanceof HTMLElement))
      throw new Error("FAQ question missing");
    question.click();
  },
};
