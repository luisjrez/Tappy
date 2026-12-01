import SectionPreview from "../previews/SectionPreview.astro";

export default {
  title: "Secciones/Hero",
  component: SectionPreview,
  parameters: { layout: "fullscreen" },
  args: {
    section: "Hero",
    reference: "w7Vwm1",
    ticket: "L04",
    issue: 97,
    referenceAnchor: "header",
  },
};

export const Default = {};
