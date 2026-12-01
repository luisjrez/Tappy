import SectionPreview from "../previews/SectionPreview.astro";

export default {
  title: "Secciones/Problem",
  component: SectionPreview,
  parameters: { layout: "fullscreen" },
  args: {
    section: "Problem",
    reference: "aboaM",
    ticket: "L05",
    issue: 98,
    referenceAnchor: "problema-y-pasos",
  },
};

export const Default = {};
