import { SITE_URL, TECHNIQUE_CATEGORIES } from '../config.mjs';
import { escapeAttr, escapeHtml, techniqueUrl } from '../html.mjs';
import { renderPage } from '../layout.mjs';

function getGlossaryGroup(name) {
  const firstChar = String(name || '').trim().charAt(0).toUpperCase();
  if (/^[A-Z]$/.test(firstChar)) {
    return { key: firstChar, id: `letter-${firstChar}` };
  }
  return { key: '#', id: 'letter-num' };
}

/**
 * Render the alphabetical A–Z Glossary page (`/glossary/`).
 * @param {import('../catalogue.mjs').SiteData} siteData
 * @returns {string}
 */
export function renderGlossaryPage(siteData) {
  const categoryLabels = new Map(TECHNIQUE_CATEGORIES.map((c) => [c.slug, c.shortTitle]));
  categoryLabels.set('emotions', 'Emotion');
  categoryLabels.set('failures', 'Failure mode');

  const sortedEntries = [...(siteData.allEntries || [])].sort((a, b) =>
    a.name.localeCompare(b.name, 'en', { numeric: true, sensitivity: 'base' })
  );

  /** @type {Map<string, { id: string, key: string, entries: import('../catalogue.mjs').CatalogueEntry[] }>} */
  const groups = new Map();
  for (const entry of sortedEntries) {
    const group = getGlossaryGroup(entry.name);
    if (!groups.has(group.key)) {
      groups.set(group.key, { id: group.id, key: group.key, entries: [] });
    }
    groups.get(group.key).entries.push(entry);
  }

  const orderedGroups = [...groups.values()].sort((a, b) => {
    if (a.key === '#') return -1;
    if (b.key === '#') return 1;
    return a.key.localeCompare(b.key, 'en');
  });

  const jumpLinksHtml = orderedGroups
    .map((group) => `<a class="glossary-letter" href="#${escapeAttr(group.id)}">${escapeHtml(group.key)}</a>`)
    .join('');

  const groupsHtml = orderedGroups
    .map((group) => {
      const itemsHtml = group.entries
        .map((entry) => {
          const catLabel = categoryLabels.get(entry.category) || entry.category;
          const searchBlob = `${entry.name} ${entry.definition} ${catLabel} ${entry.phrasing}`.toLowerCase();
          return (
            `<li class="glossary-item" data-filter-item data-filter-text="${escapeAttr(searchBlob)}">` +
            `<a class="glossary-term" href="${escapeAttr(techniqueUrl(entry))}">${escapeHtml(entry.name)}</a>` +
            `<span class="badge badge-category">${escapeHtml(catLabel)}</span>` +
            `<p class="glossary-def">${escapeHtml(entry.definition)}</p>` +
            '</li>'
          );
        })
        .join('');

      return (
        `<section class="glossary-group" id="${escapeAttr(group.id)}" aria-labelledby="heading-${escapeAttr(group.id)}">` +
        `<h2 class="glossary-group-heading" id="heading-${escapeAttr(group.id)}">${escapeHtml(group.key)}</h2>` +
        `<ul class="glossary-list">${itemsHtml}</ul>` +
        '</section>'
      );
    })
    .join('');

  const bodyHtml =
    '<div class="container">' +
    '<header class="page-header">' +
    '<h1>Cinematography Glossary</h1>' +
    `<p class="page-lead">Alphabetical index of all ${sortedEntries.length} techniques, emotional tones, and model failure modes in the pinned catalogue.</p>` +
    '</header>' +
    '<div data-filter-root>' +
    '<div class="filter-bar">' +
    '<div class="filter-input-row">' +
    '<label class="sr-only" for="glossary-filter">Filter glossary terms</label>' +
    '<input id="glossary-filter" type="search" class="filter-input" data-filter-input placeholder="Filter glossary terms (e.g. anamorphic, dutch, rembrandt, rain)…">' +
    `<span class="filter-count" data-filter-count aria-live="polite">Showing ${sortedEntries.length} of ${sortedEntries.length} terms</span>` +
    '</div>' +
    '</div>' +
    `<nav class="glossary-jump" aria-label="Jump to letter">${jumpLinksHtml}</nav>` +
    groupsHtml +
    '<div class="empty-state" data-filter-empty hidden>' +
    '<p>No glossary terms match that search.</p>' +
    '<button type="button" class="btn btn-secondary" data-filter-clear>Clear filter</button>' +
    '</div>' +
    '</div>' +
    '</div>';

  const glossaryDescription = `Alphabetical reference of all ${sortedEntries.length} cinematography terms, emotional tones, and AI video failure modes.`;

  return renderPage({
    title: 'Glossary',
    description: glossaryDescription,
    canonicalPath: '/glossary/',
    activeNav: 'glossary',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'DefinedTermSet',
        name: 'Cinematography Glossary for AI Video Creators',
        description: glossaryDescription,
        url: `${SITE_URL}/glossary/`,
      },
    ],
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Glossary' },
    ],
    bodyHtml,
    siteData,
  });
}
