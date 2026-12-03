import SectionPreview from "../previews/SectionPreview.astro";

export default {
  title: "Secciones/Payer",
  component: SectionPreview,
  parameters: { layout: "fullscreen" },
  args: {
    section: "Payer",
    reference: "w2ypd",
    ticket: "L07",
    issue: 100,
    referenceAnchor: "pagador-y-ayuda",
  },
};

export const Default = {};
