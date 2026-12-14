import { SITE_DOMAIN, SITE_URL } from '../config.mjs';
import { escapeHtml, techniqueUrl } from '../html.mjs';

/**
 * Render GitHub Pages CNAME file content.
 * @returns {string}
 */
export function renderCname() {
  return `${SITE_DOMAIN}\n`;
}

/**
 * Render empty .nojekyll marker for GitHub Pages.
 * @returns {string}
 */
export function renderNojekyll() {
  return '';
}

/**
 * Render robots.txt pointing crawlers to sitemap.xml.
 * @returns {string}
 */
export function renderRobotsTxt() {
  return `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`;
}

/**
 * Render XML sitemap for all generated public routes (excluding /404.html).
 * @param {string[]} routes
 * @param {string} lastmodIso
 * @returns {string}
 */
export function renderSitemapXml(routes, lastmodIso) {
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(String(lastmodIso || '')) ? lastmodIso : '2026-12-13';
  const uniqueRoutes = [...new Set(routes)].filter((route) => route && route !== '/404.html');

  const urlNodes = uniqueRoutes
    .map((route) => {
      const normalized = route.startsWith('/') ? route : `/${route}`;
      const loc = `${SITE_URL}${normalized}`;
      return (
        '  <url>\n' +
        `    <loc>${escapeHtml(loc)}</loc>\n` +
        `    <lastmod>${escapeHtml(safeDate)}</lastmod>\n` +
        '  </url>'
      );
    })
    .join('\n');

  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    `${urlNodes}\n` +
    '</urlset>\n'
  );
}

/**
 * Build compact static search index array from loaded SiteData.
 * @param {import('../catalogue.mjs').SiteData} siteData
 * @returns {Array<{ id: string, name: string, category: string, definition: string, url: string }>}
 */
export function buildSearchIndex(siteData) {
  return (siteData.allEntries || []).map((entry) => ({
    id: entry.id,
    name: entry.name,
    category: entry.category,
    definition: entry.definition,
    url: techniqueUrl(entry),
  }));
}

/**
 * Serialize compact search-index.json payload.
 * @param {import('../catalogue.mjs').SiteData} siteData
 * @returns {string}
 */
export function renderSearchIndexJson(siteData) {
  return `${JSON.stringify(buildSearchIndex(siteData), null, 2)}\n`;
}
