import SectionPreview from "../previews/SectionPreview.astro";

export default {
  title: "Secciones/Benefits",
  component: SectionPreview,
  parameters: { layout: "fullscreen" },
  args: {
    section: "Benefits",
    reference: "W72wy",
    ticket: "L06",
    issue: 99,
    referenceAnchor: "tus-cobros",
  },
};

export const Default = {};
