import SectionPreview from "../previews/SectionPreview.astro";

export default {
  title: "Secciones/FinalCta",
  component: SectionPreview,
  parameters: { layout: "fullscreen" },
  args: {
    section: "FinalCta",
    reference: "Fo93N",
    ticket: "L08",
    issue: 101,
    referenceAnchor: "cta-final",
  },
};

export const Default = {};
