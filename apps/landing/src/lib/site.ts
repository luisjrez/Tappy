const released =
  import.meta.env.PUBLIC_DEPLOY_ENV === "production" &&
  import.meta.env.PUBLIC_INDEXING_ENABLED === "true";
const configuredUrl = import.meta.env.PUBLIC_SITE_URL;
let canonical: string | undefined;
if (released) {
  if (!configuredUrl)
    throw new Error("PUBLIC_SITE_URL is required for indexing");
  const url = new URL(configuredUrl);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    !url.hostname.includes(".") ||
    /(^localhost$|\.localhost$|\.local$|^[\d.]+$|:)/.test(url.hostname)
  )
    throw new Error("PUBLIC_SITE_URL must be a public HTTPS origin");
  canonical = url.href;
}
export const site = {
  title: "Tappy — Cobra fácil. Sigue creciendo.",
  description:
    "Cobros claros para micronegocios. Conoce cómo Tappy busca ayudarte a solicitar pagos y comprobar su recepción en la cuenta bancaria de tu comercio.",
  canonical,
  indexable: released,
};
