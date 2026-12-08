import { site } from "../lib/site";
export function GET() {
  return new Response(
    site.indexable
      ? `User-agent: *\nAllow: /\nSitemap: ${site.canonical}sitemap.xml\n`
      : "User-agent: *\nDisallow: /\n",
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
}
