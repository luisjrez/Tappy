import SectionPreview from "../previews/SectionPreview.astro";

export default {
  title: "Secciones/Footer",
  component: SectionPreview,
  parameters: { layout: "fullscreen" },
  args: {
    section: "Footer",
    reference: "ezjQ3",
    ticket: "L09",
    issue: 102,
    referenceAnchor: "footer",
  },
};

export const Default = {};
