import { SITE_URL, TECHNIQUE_CATEGORIES } from '../config.mjs';
import { categoryUrl, escapeAttr, escapeHtml, techniqueUrl } from '../html.mjs';
import { renderPage } from '../layout.mjs';

function renderTechniqueCard(entry, categoryTitle, siteData, { showCategoryBadge = false, headingTag = 'h3' } = {}) {
  const mediaItem = siteData.mediaByEntryId?.get(entry.id)?.[0] || null;
  const conflictsCount = siteData.conflictsById?.get(entry.id)?.length || 0;
  const searchBlob = `${entry.name} ${entry.definition} ${entry.phrasing} ${categoryTitle}`.toLowerCase();

  const thumbHtml = mediaItem
    ? `<img class="card-thumb" src="${escapeAttr(mediaItem.file)}" alt="${escapeAttr(mediaItem.alt)}" width="${escapeAttr(mediaItem.width)}" height="${escapeAttr(mediaItem.height)}" loading="lazy">`
    : '';

  const badges = [];
  if (showCategoryBadge) {
    badges.push(`<span class="badge badge-category">${escapeHtml(categoryTitle)}</span>`);
  }
  if (Array.isArray(entry.intensity) && entry.intensity.length > 0) {
    badges.push(`<span class="badge badge-verified">${entry.intensity.length} intensity levels</span>`);
  }
  if (conflictsCount > 0) {
    badges.push(
      `<span class="badge badge-conflict">${conflictsCount} ${conflictsCount === 1 ? 'conflict' : 'conflicts'}</span>`
    );
  }

  const metaStrip = badges.length > 0 ? `<div class="card-header">${badges.join('')}</div>` : '';

  return (
    `<a class="technique-card" href="${escapeAttr(techniqueUrl(entry))}" data-filter-item data-filter-category="${escapeAttr(entry.category)}" data-filter-text="${escapeAttr(searchBlob)}">` +
    thumbHtml +
    metaStrip +
    `<${headingTag} class="technique-card-title">${escapeHtml(entry.name)}</${headingTag}>` +
    `<p class="technique-card-desc">${escapeHtml(entry.definition)}</p>` +
    `<code class="technique-card-phrase">${escapeHtml(entry.phrasing)}</code>` +
    '</a>'
  );
}

/**
 * Render the master technique index page (`/techniques/`).
 * @param {import('../catalogue.mjs').SiteData} siteData
 * @returns {string}
 */
export function renderTechniquesMasterIndex(siteData) {
  const categoryBySlug = new Map(TECHNIQUE_CATEGORIES.map((cat) => [cat.slug, cat]));

  const allTechniques = [];
  for (const cat of TECHNIQUE_CATEGORIES) {
    const entries = siteData.categories.get(cat.slug) || [];
    for (const entry of entries) {
      allTechniques.push(entry);
    }
  }

  const categoryJumpCards = TECHNIQUE_CATEGORIES.map((cat) => {
    const count = siteData.categories.get(cat.slug)?.length || 0;
    return (
      `<a class="category-card" href="${escapeAttr(categoryUrl(cat.slug))}">` +
      '<div class="card-header">' +
      `<span class="badge badge-group">${escapeHtml(cat.group)}</span>` +
      `<span class="badge">${count}</span>` +
      '</div>' +
      `<h3 class="card-title">${escapeHtml(cat.title)}</h3>` +
      `<p class="card-desc">${escapeHtml(cat.description)}</p>` +
      '</a>'
    );
  }).join('');

  const chipsHtml =
    '<button type="button" class="chip" data-filter-chip="all" aria-pressed="true">All (' +
    allTechniques.length +
    ')</button>' +
    TECHNIQUE_CATEGORIES.map((cat) => {
      const count = siteData.categories.get(cat.slug)?.length || 0;
      return `<button type="button" class="chip" data-filter-chip="${escapeAttr(cat.slug)}" aria-pressed="false">${escapeHtml(cat.shortTitle)} (${count})</button>`;
    }).join('');

  const cardsHtml = allTechniques
    .map((entry) => {
      const catTitle = categoryBySlug.get(entry.category)?.shortTitle || entry.category;
      return renderTechniqueCard(entry, catTitle, siteData, { showCategoryBadge: true });
    })
    .join('');

  const bodyHtml =
    '<div class="container">' +
    '<header class="page-header">' +
    '<h1>Cinematography Techniques</h1>' +
    `<p class="page-lead">${allTechniques.length} researched techniques across ${TECHNIQUE_CATEGORIES.length} categories. Browse by category or filter by name, phrasing, or effect.</p>` +
    '</header>' +
    '<section class="section" aria-labelledby="category-browse-heading">' +
    '<h2 id="category-browse-heading">Browse by category</h2>' +
    `<div class="category-grid">${categoryJumpCards}</div>` +
    '</section>' +
    '<section class="section" aria-labelledby="all-techniques-heading">' +
    '<h2 id="all-techniques-heading">Filter all techniques</h2>' +
    '<div data-filter-root>' +
    '<div class="filter-bar">' +
    '<div class="filter-input-row">' +
    '<label class="sr-only" for="techniques-filter">Filter techniques by name or prompt phrasing</label>' +
    '<input id="techniques-filter" type="search" class="filter-input" data-filter-input placeholder="Search shot sizes, lenses, lighting, rain intensity…">' +
    `<span class="filter-count" data-filter-count aria-live="polite">Showing ${allTechniques.length} of ${allTechniques.length} techniques</span>` +
    '</div>' +
    `<div class="filter-chips" role="group" aria-label="Filter by category">${chipsHtml}</div>` +
    '</div>' +
    `<div class="card-grid">${cardsHtml}</div>` +
    '<div class="empty-state" data-filter-empty hidden>' +
    '<p>No techniques match that filter.</p>' +
    '<button type="button" class="btn btn-secondary" data-filter-clear>Clear filter</button>' +
    '</div>' +
    '</div>' +
    '</section>' +
    '</div>';

  const masterDescription = `Browse and filter all ${allTechniques.length} cinematography techniques across ${TECHNIQUE_CATEGORIES.length} categories with copyable AI video prompts for Kling, Flow (Veo), and Runway.`;

  return renderPage({
    title: 'Cinematography Techniques',
    description: masterDescription,
    canonicalPath: '/techniques/',
    activeNav: 'techniques',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Cinematography Techniques',
        description: masterDescription,
        url: `${SITE_URL}/techniques/`,
        numberOfItems: allTechniques.length,
      },
    ],
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Techniques' },
    ],
    bodyHtml,
    siteData,
  });
}

/**
 * Render a single category index page (`/techniques/<category>/`).
 * @param {{ slug: string, title: string, shortTitle: string, description: string, group: string }} categoryMeta
 * @param {import('../catalogue.mjs').CatalogueEntry[]} entries
 * @param {import('../catalogue.mjs').SiteData} siteData
 * @returns {string}
 */
export function renderCategoryPage(categoryMeta, entries, siteData) {
  const cardsHtml = entries
    .map((entry) =>
      renderTechniqueCard(entry, categoryMeta.shortTitle, siteData, {
        showCategoryBadge: false,
        headingTag: 'h2',
      })
    )
    .join('');

  const bodyHtml =
    '<div class="container">' +
    '<header class="page-header">' +
    `<h1>${escapeHtml(categoryMeta.title)}</h1>` +
    `<p class="page-lead">${escapeHtml(categoryMeta.description)}</p>` +
    '<div class="meta-strip">' +
    `<span class="badge badge-group">${escapeHtml(categoryMeta.group)}</span>` +
    `<span class="badge">${entries.length} ${entries.length === 1 ? 'technique' : 'techniques'}</span>` +
    '</div>' +
    '</header>' +
    `<section class="section" aria-label="${escapeAttr(categoryMeta.title)} entries">` +
    `<div class="card-grid">${cardsHtml}</div>` +
    '</section>' +
    '</div>';

  return renderPage({
    title: categoryMeta.title,
    description: categoryMeta.description,
    canonicalPath: categoryUrl(categoryMeta.slug),
    activeNav: 'techniques',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: categoryMeta.title,
        description: categoryMeta.description,
        url: `${SITE_URL}${categoryUrl(categoryMeta.slug)}`,
        numberOfItems: entries.length,
      },
    ],
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Techniques', href: '/techniques/' },
      { label: categoryMeta.title },
    ],
    bodyHtml,
    siteData,
  });
}
