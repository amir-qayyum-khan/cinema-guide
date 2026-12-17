import { SITE_DOMAIN, SITE_TITLE, SITE_URL, SKILL_REPO_URL, TECHNIQUE_CATEGORIES } from '../config.mjs';
import { categoryUrl, escapeHtml, techniqueUrl } from '../html.mjs';
import { buildToolPrompts } from '../prompt-formatter.mjs';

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
    `- [Movement in Cinematic Clips Field Guide](${SITE_URL}/movements/): Layer camera movement, subject blocking, environmental motion, and pacing with copyable recipes and tool controls.\n` +
    `- [Common AI Mistakes & Prompt Conflicts](${SITE_URL}/mistakes/): Known AI video failure modes and incompatible camera/light/weather pairs.\n` +
    `- [Multi-Shot Consistency & Style Bibles](${SITE_URL}/multi-shot/): Keep characters, lighting, and lenses consistent across cuts.\n` +
    `- [Cinematography Glossary](${SITE_URL}/glossary/): Alphabetical index of all techniques, emotions, and model failure modes.\n` +
    `- [/cinema CLI & Agent Skill](${SITE_URL}/skill/): Open-source skill repository and usage examples.\n` +
    `- [Full Markdown Reference](${SITE_URL}/llms-full.txt): Single-file Markdown compendium of all techniques, tool rules, emotions, and conflicts.\n` +
    `- [Full JSON Catalogue](${SITE_URL}/catalogue.json): Versioned JSON export of all categories, techniques, emotions, failures, conflicts, and tool specs.\n` +
    `- [Machine-Readable Search Index](${SITE_URL}/search-index.json): JSON array of all catalogue entries with definitions and URLs.\n` +
    `- Per-Technique Markdown Twins: Append \`index.md\` to any technique URL (\`${SITE_URL}/techniques/<category>/<id>/index.md\`).\n\n` +
    '## Technique Categories\n\n' +
    `${categoryLines}\n`
  );
}

/**
 * Serialize full versioned JSON catalogue export for /catalogue.json.
 * @param {import('../catalogue.mjs').SiteData} siteData
 * @returns {string}
 */
export function renderCatalogueJson(siteData) {
  const conflictsById = siteData.conflictsById || new Map();

  const categories = TECHNIQUE_CATEGORIES.map((cat) => {
    const entries = (siteData.categories?.get(cat.slug) || []).map((entry) => {
      const pathUrl = techniqueUrl(entry);
      const entryConflicts = (conflictsById.get(entry.id) || []).map((c) => ({
        other_id: c.a === entry.id ? c.b : c.a,
        reason: c.reason,
        fix: c.fix,
      }));
      return {
        id: entry.id,
        name: entry.name,
        category: entry.category,
        url: `${SITE_URL}${pathUrl}`,
        markdown_url: `${SITE_URL}${pathUrl}index.md`,
        definition: entry.definition,
        effect: entry.effect,
        when_to_use: entry.when_to_use,
        phrasing: entry.phrasing,
        example_prompt: entry.example_prompt,
        mistakes: entry.mistakes || [],
        tool_notes: entry.tool_notes || {},
        intensity: entry.intensity || [],
        conflicts: entryConflicts,
        sources: entry.sources || [],
      };
    });

    return {
      slug: cat.slug,
      title: cat.title,
      description: cat.description,
      url: `${SITE_URL}${categoryUrl(cat.slug)}`,
      count: entries.length,
      entries,
    };
  });

  const payload = {
    version: siteData.manifest?.catalogue_version || '0.1.0',
    synced_at: siteData.manifest?.synced_at || null,
    site_url: SITE_URL,
    license: 'CC BY 4.0',
    categories,
    emotions: siteData.emotions || [],
    failures: siteData.failures || [],
    conflicts: siteData.conflicts || [],
    tools: siteData.tools || {},
  };

  return `${JSON.stringify(payload, null, 2)}\n`;
}

/**
 * Render a clean Markdown twin for a single technique entry.
 * @param {import('../catalogue.mjs').CatalogueEntry} entry
 * @param {import('../catalogue.mjs').SiteData} siteData
 * @returns {string}
 */
export function renderTechniqueMarkdown(entry, siteData) {
  const pathUrl = techniqueUrl(entry);
  const canonicalUrl = `${SITE_URL}${pathUrl}`;
  const categoryMeta = TECHNIQUE_CATEGORIES.find((c) => c.slug === entry.category);
  const categoryTitle = categoryMeta ? categoryMeta.title : entry.category;
  const prompts = buildToolPrompts(entry, siteData.tools, siteData.promptOverrides);
  const conflicts = siteData.conflictsById?.get(entry.id) || [];

  const lines = [
    `# ${entry.name}`,
    '',
    `- **Category:** ${categoryTitle} (\`${entry.category}\`)`,
    `- **ID:** \`${entry.id}\``,
    `- **Canonical URL:** ${canonicalUrl}`,
    '',
    '## Definition',
    '',
    entry.definition,
    '',
    '## Visual Effect',
    '',
    entry.effect,
    '',
    '## When to Use',
    '',
    entry.when_to_use,
    '',
    '## Prompt Phrasing',
    '',
    `\`${entry.phrasing}\``,
    '',
    '## Example Prompt',
    '',
    entry.example_prompt,
    '',
    '## Per-Tool Prompts',
    '',
  ];

  for (const p of prompts) {
    lines.push(`### ${p.label}`, '', p.prompt, '');
    if (p.negativePrompt) {
      lines.push(`- **Negative prompt:** ${p.negativePrompt}`, '');
    }
    if (p.note) {
      lines.push(`- **Note:** ${p.note}`, '');
    }
  }

  if (Array.isArray(entry.intensity) && entry.intensity.length > 0) {
    lines.push('## Intensity Levels', '');
    for (const lvl of entry.intensity) {
      lines.push(`- **${lvl.level}:** ${lvl.phrasing}`);
    }
    lines.push('');
  }

  lines.push('## Common Mistakes', '');
  if (Array.isArray(entry.mistakes) && entry.mistakes.length > 0) {
    for (const m of entry.mistakes) {
      lines.push(`- ${m}`);
    }
  } else {
    lines.push('- Keep phrasing specific and avoid stacking contradictory camera or lighting cues.');
  }
  lines.push('');

  if (conflicts.length > 0) {
    lines.push('## Conflicts', '');
    for (const c of conflicts) {
      const otherId = c.a === entry.id ? c.b : c.a;
      const otherEntry = siteData.byId?.get(otherId);
      const otherName = otherEntry ? otherEntry.name : otherId;
      lines.push(`- **Conflicts with ${otherName} (\`${otherId}\`):** ${c.reason} **Fix:** ${c.fix}`);
    }
    lines.push('');
  }

  if (Array.isArray(entry.sources) && entry.sources.length > 0) {
    lines.push('## Sources', '');
    for (const src of entry.sources) {
      lines.push(`- [${src.title}](${src.url}) (verified ${src.verified_on})`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

/**
 * Render single-file Markdown compendium for /llms-full.txt.
 * @param {import('../catalogue.mjs').SiteData} siteData
 * @returns {string}
 */
export function renderLlmsFullTxt(siteData) {
  const totalTechniques = [...(siteData?.categories?.values() || [])].reduce(
    (sum, list) => sum + list.length,
    0
  );

  const lines = [
    `# ${SITE_TITLE}`,
    '',
    `> Complete Markdown compendium of ${totalTechniques} cinematography techniques across ${TECHNIQUE_CATEGORIES.length} categories, per-tool AI video prompt rules, emotion mappings, and failure/conflict guides. Catalogue v${siteData.manifest?.catalogue_version || '0.1.0'} · CC BY 4.0 · ${SKILL_REPO_URL}`,
    '',
    `- Index: ${SITE_URL}/llms.txt`,
    `- Full JSON: ${SITE_URL}/catalogue.json`,
    `- Search Index: ${SITE_URL}/search-index.json`,
    '',
    '## Tool Guides',
    '',
  ];

  for (const key of ['kling', 'flow', 'runway', 'general']) {
    const spec = siteData.tools?.[key];
    if (!spec) continue;
    lines.push(`### ${key}`, '');
    lines.push(`- **Order:** ${(spec.order || []).join(' -> ')}`);
    lines.push(`- **Max words:** ${spec.max_words}`);
    lines.push(`- **Negative prompt:** ${spec.negative_prompt ? 'Supported' : 'Not supported'}`);
    for (const note of spec.notes || []) {
      lines.push(`- **Rule:** ${note}`);
    }
    lines.push('');
  }

  lines.push('## Techniques', '');
  for (const cat of TECHNIQUE_CATEGORIES) {
    const entries = siteData.categories?.get(cat.slug) || [];
    lines.push(`### ${cat.title} (${entries.length})`, '');
    lines.push(`${cat.description}`, '');
    for (const entry of entries) {
      const pathUrl = techniqueUrl(entry);
      lines.push(
        `#### ${entry.name} (\`${entry.id}\`)`,
        '',
        `- URL: ${SITE_URL}${pathUrl}`,
        `- Markdown: ${SITE_URL}${pathUrl}index.md`,
        `- Definition: ${entry.definition}`,
        `- Phrasing: \`${entry.phrasing}\``,
        `- Example prompt: ${entry.example_prompt}`,
        ''
      );
    }
  }

  lines.push('## Emotions', '');
  for (const emo of siteData.emotions || []) {
    lines.push(
      `### ${emo.name} (\`${emo.id}\`)`,
      '',
      `- Definition: ${emo.definition}`,
      `- Visual phrasing: \`${emo.phrasing}\``,
      `- Example prompt: ${emo.example_prompt}`,
      ''
    );
  }

  lines.push('## Common Mistakes & Conflicts', '');
  for (const fail of siteData.failures || []) {
    lines.push(
      `### ${fail.name} (\`${fail.id}\`)`,
      '',
      `- Problem: ${fail.definition}`,
      `- Safer phrasing: \`${fail.phrasing}\``,
      `- Example prompt: ${fail.example_prompt}`,
      ''
    );
  }

  if (Array.isArray(siteData.conflicts) && siteData.conflicts.length > 0) {
    lines.push('### Prompt Conflicts', '');
    for (const c of siteData.conflicts) {
      lines.push(`- \`${c.a}\` + \`${c.b}\`: ${c.reason} Fix: ${c.fix}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
