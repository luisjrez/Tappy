import SectionPreview from "../previews/SectionPreview.astro";

export default {
  title: "Secciones/HowItWorks",
  component: SectionPreview,
  parameters: { layout: "fullscreen" },
  args: {
    section: "HowItWorks",
    reference: "mBQBr",
    ticket: "L05",
    issue: 98,
    referenceAnchor: "problema-y-pasos",
  },
};

export const Default = {};
