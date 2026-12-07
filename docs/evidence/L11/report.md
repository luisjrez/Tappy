# L11 — SEO y rendimiento en curso

Base visual8c2726f. Preview noindex/nofollow por defecto, robots bloquea y sitemap vacío. Producción requiere PUBLIC_DEPLOY_ENV=production y PUBLIC_INDEXING_ENABLED=true junto con PUBLIC_SITE_URL, un origen HTTPS público válido. No se inventó el dominio de producción ni se habilitó indexación todavía.

Metadatos title/description/OG locale e icono de marca; canonical/OG URL/imagen absoluta y sitemap solo al liberar. No se publican URL locales en metadata. RED: description ausente; GREEN: test preview pasa. Endpoints estáticos basados en https://docs.astro.build/en/guides/endpoints/.

Pendientes: validación producción contra dominio real, cobertura de configuración inválida y revisión final. Lighthouse móvil local se registra por separado; no representa métricas de usuarios reales.

Tres cargas limpias de build local servido4396, Lighthouse13.7.0, perfil mobile/simulate predeterminado, Chrome headless. Resultados en lighthouse-summary.json: Performance100/100/100; medianas LCP752.998ms y CLS0.03504. Comando: npx --yes --package=node@22.23.4 --package=npm@10.9.2 --package=lighthouse@13.7.0 -c 'lighthouse http://127.0.0.1:4396/ --chrome-flags="--headless" --only-categories=performance --output=json --output-path=/tmp/tappy-lighthouse/run-N.json --quiet'. Dominio real/CDN siguen sin medir.
