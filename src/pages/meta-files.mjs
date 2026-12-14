import { SITE_DOMAIN, SITE_TITLE, SITE_URL, SKILL_REPO_URL, TECHNIQUE_CATEGORIES } from '../config.mjs';
import { categoryUrl, escapeHtml, techniqueUrl } from '../html.mjs';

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

/**
 * Render AI-crawler-friendly llms.txt index following the llmstxt.org format.
 * @param {import('../catalogue.mjs').SiteData} siteData
 * @returns {string}
 */
export function renderLlmsTxt(siteData) {
  const totalTechniques = [...(siteData?.categories?.values() || [])].reduce(
    (sum, list) => sum + list.length,
    0
  );
  const categoryCount = TECHNIQUE_CATEGORIES.length;

  const categoryLines = TECHNIQUE_CATEGORIES.map((cat) => {
    const count = siteData?.categories?.get(cat.slug)?.length || 0;
    return `- [${cat.title} (${count})](${SITE_URL}${categoryUrl(cat.slug)}): ${cat.description}`;
  }).join('\n');

  return (
    `# ${SITE_TITLE}\n\n` +
    `> Editorial cinematography reference for AI video creators covering ${totalTechniques} techniques across ${categoryCount} categories, with copyable per-tool prompt rules for Kling, Flow (Omni / Veo), Runway, and General targets. Content licensed under CC BY 4.0; synced with cinema-skill (${SKILL_REPO_URL}).\n\n` +
    '## Core Sections\n\n' +
    `- [All Cinematography Techniques](${SITE_URL}/techniques/): Browse and filter all ${totalTechniques} techniques across ${categoryCount} categories.\n` +
    `- [Per-Tool AI Video Guides](${SITE_URL}/tools/): Prompt ordering, word limits, and negative-prompt rules across platforms.\n` +
    `- [Kling Prompt Guide](${SITE_URL}/tools/kling/): Subject-first prompt order, negative prompts, and camera control notes for Kling.\n` +
    `- [Flow / Veo Prompt Guide](${SITE_URL}/tools/flow/): Cinematography-first phrasing and ambient audio cue rules for Flow (Omni / Veo).\n` +
    `- [Runway Prompt Guide](${SITE_URL}/tools/runway/): Motion-first verbs and single-move camera separation for Runway.\n` +
    `- [Emotion Map](${SITE_URL}/emotions/): Translate emotional intent into shot sizes, camera angles, lighting, and colour.\n` +
    `- [Common AI Mistakes & Prompt Conflicts](${SITE_URL}/mistakes/): Known AI video failure modes and incompatible camera/light/weather pairs.\n` +
    `- [Multi-Shot Consistency & Style Bibles](${SITE_URL}/multi-shot/): Keep characters, lighting, and lenses consistent across cuts.\n` +
    `- [Cinematography Glossary](${SITE_URL}/glossary/): Alphabetical index of all techniques, emotions, and model failure modes.\n` +
    `- [/cinema CLI & Agent Skill](${SITE_URL}/skill/): Open-source skill repository and usage examples.\n` +
    `- [Machine-Readable Search Index](${SITE_URL}/search-index.json): JSON array of all catalogue entries with definitions and URLs.\n\n` +
    '## Technique Categories\n\n' +
    `${categoryLines}\n`
  );
}
