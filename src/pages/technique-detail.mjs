import { SITE_URL, TECHNIQUE_CATEGORIES } from '../config.mjs';
import { renderEntryDiagram } from '../diagrams.mjs';
import { categoryUrl, escapeAttr, escapeHtml, formatIsoDate, techniqueUrl, toolUrl } from '../html.mjs';
import { renderPage } from '../layout.mjs';
import { buildToolPrompts } from '../prompt-formatter.mjs';

function sanitizeIdPart(value) {
  return String(value || 'item').replace(/[^a-zA-Z0-9_-]/g, '-');
}

function latestVerifiedOn(sources) {
  const dates = (sources || [])
    .map((src) => src?.verified_on)
    .filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d));
  return dates.length > 0 ? dates.sort().at(-1) : '';
}

/**
 * Render an accessible tactile copy button with SVG icon crossfade.
 * @param {{ text: string, label?: string, copyLabel?: string }} options
 * @returns {string}
 */
export function renderCopyButton({ text, label = 'Copy prompt', copyLabel = '' }) {
  const announced = copyLabel || label;
  return (
    `<button type="button" class="copy-btn" data-copy-text="${escapeAttr(text)}" data-copy-label="${escapeAttr(announced)}">` +
    '<span class="copy-btn-icons" aria-hidden="true">' +
    '<svg class="copy-icon" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">' +
    '<rect x="5" y="5" width="8" height="9" rx="1.5"/>' +
    '<path d="M3 11V3.5A1.5 1.5 0 0 1 4.5 2H11"/>' +
    '</svg>' +
    '<svg class="copied-icon" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">' +
    '<path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>' +
    '</span>' +
    `<span class="copy-btn-label">${escapeHtml(label)}</span>` +
    '</button>'
  );
}

/**
 * Render an accessible WAI-ARIA per-tool prompt workbench.
 * @param {ReturnType<typeof buildToolPrompts>} prompts
 * @param {{ idPrefix: string, ariaLabel?: string }} options
 * @returns {string}
 */
export function renderPromptWorkbench(prompts, { idPrefix, ariaLabel = 'Per-tool example prompts' }) {
  const safePrefix = sanitizeIdPart(idPrefix);

  const tabsHtml = prompts
    .map((item, idx) => {
      const isSelected = idx === 0;
      const tabId = `tab-${safePrefix}-${item.key}`;
      const panelId = `panel-${safePrefix}-${item.key}`;
      return (
        `<button type="button" role="tab" class="tab-btn" id="${escapeAttr(tabId)}" aria-controls="${escapeAttr(panelId)}" aria-selected="${isSelected ? 'true' : 'false'}" tabindex="${isSelected ? '0' : '-1'}" data-tab-target="${escapeAttr(item.key)}">` +
        `${escapeHtml(item.label)}` +
        '</button>'
      );
    })
    .join('');

  const panelsHtml = prompts
    .map((item, idx) => {
      const isSelected = idx === 0;
      const tabId = `tab-${safePrefix}-${item.key}`;
      const panelId = `panel-${safePrefix}-${item.key}`;
      const hiddenAttr = isSelected ? '' : ' hidden';
      const formattedDate = formatIsoDate(item.verifiedOn);

      const toolGuideLink =
        item.key === 'general'
          ? ''
          : `<a class="badge badge-tool" href="${escapeAttr(toolUrl(item.key))}">${escapeHtml(item.label)} guide</a>`;

      const negativeHtml = item.negativePrompt
        ? '<div class="callout callout-negative">' +
          '<span class="callout-title">Negative prompt (API / negative field)</span>' +
          `<p>${escapeHtml(item.negativePrompt)}</p>` +
          '</div>'
        : '';

      const noteHtml = item.note
        ? '<div class="callout callout-note">' +
          `<span class="callout-title">${escapeHtml(item.label)} note</span>` +
          `<p>${escapeHtml(item.note)}</p>` +
          '</div>'
        : '';

      return (
        `<div role="tabpanel" class="tab-panel" id="${escapeAttr(panelId)}" aria-labelledby="${escapeAttr(tabId)}" data-tab-panel="${escapeAttr(item.key)}"${hiddenAttr}>` +
        '<div class="prompt-header">' +
        '<div class="prompt-meta">' +
        `<span class="badge">${item.wordCount} ${item.wordCount === 1 ? 'word' : 'words'}</span>` +
        (formattedDate ? `<span class="badge badge-verified">Verified ${escapeHtml(formattedDate)}</span>` : '') +
        toolGuideLink +
        '</div>' +
        renderCopyButton({
          text: item.prompt,
          label: `Copy ${item.label} prompt`,
          copyLabel: `${item.label} prompt`,
        }) +
        '</div>' +
        `<pre class="prompt-code"><code>${escapeHtml(item.prompt)}</code></pre>` +
        negativeHtml +
        noteHtml +
        '</div>'
      );
    })
    .join('');

  return (
    `<div class="prompt-workbench" data-tabs>` +
    `<div class="tablist-wrap"><div class="tab-list" role="tablist" aria-label="${escapeAttr(ariaLabel)}">${tabsHtml}</div></div>` +
    panelsHtml +
    '</div>'
  );
}

/**
 * Render an accessible list of cited sources.
 * @param {import('../catalogue.mjs').SourceRef[]} sources
 * @returns {string}
 */
export function renderSourcesList(sources) {
  if (!Array.isArray(sources) || sources.length === 0) {
    return '<p>No external sources recorded.</p>';
  }
  const items = sources
    .map((src) => {
      const dateStr = formatIsoDate(src.verified_on);
      return (
        '<li>' +
        `<a href="${escapeAttr(src.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(src.title)}</a>` +
        (dateStr ? `<span class="badge badge-verified">Verified ${escapeHtml(dateStr)}</span>` : '') +
        '</li>'
      );
    })
    .join('');
  return `<ul class="sources-list">${items}</ul>`;
}

function renderVisualReference(entry, mediaItems, diagramSvg) {
  if (mediaItems.length === 0 && !diagramSvg) {
    return '';
  }

  let platesHtml = '';
  if (mediaItems.length > 0) {
    const figures = mediaItems
      .map((item) => {
        const isScope = entry.id.includes('anamorphic') || (item.width && item.height && item.width / item.height > 2.0);
        const frameClass = isScope ? 'plate-frame plate-frame--scope' : 'plate-frame';
        return (
          '<figure class="plate-figure">' +
          `<div class="${frameClass}">` +
          `<img src="${escapeAttr(item.file)}" alt="${escapeAttr(item.alt)}" width="${escapeAttr(item.width)}" height="${escapeAttr(item.height)}" loading="lazy">` +
          '</div>' +
          '<figcaption class="plate-caption">' +
          `<span class="plate-caption-label">${escapeHtml(item.variant_label)}</span>` +
          `<span class="plate-caption-prompt">${escapeHtml(item.prompt_used)}</span>` +
          '</figcaption>' +
          '</figure>'
        );
      })
      .join('');
    const gridClass = mediaItems.length > 1 ? 'comparison-grid' : '';
    platesHtml = gridClass ? `<div class="${gridClass}">${figures}</div>` : figures;
  }

  const diagramHtml = diagramSvg ? `<div class="diagram-frame">${diagramSvg}</div>` : '';

  return (
    '<section class="section" id="sec-visual" aria-labelledby="heading-visual">' +
    '<h2 id="heading-visual">Visual reference</h2>' +
    `<div class="visual-reference">${platesHtml}${diagramHtml}</div>` +
    '</section>'
  );
}

function renderIntensitySection(entry) {
  if (!Array.isArray(entry.intensity) || entry.intensity.length === 0) {
    return '';
  }

  const total = entry.intensity.length;
  const steps = entry.intensity
    .map((step, idx) => {
      const pct = Math.round(((idx + 1) / total) * 100);
      return (
        '<li class="intensity-step">' +
        '<div class="intensity-header">' +
        `<span class="intensity-level">${escapeHtml(step.level)}</span>` +
        `<div class="intensity-bar" aria-hidden="true"><div class="intensity-bar-fill" style="width: ${pct}%"></div></div>` +
        '</div>' +
        `<code class="intensity-phrasing">${escapeHtml(step.phrasing)}</code>` +
        renderCopyButton({
          text: step.phrasing,
          label: 'Copy phrasing',
          copyLabel: `${entry.name} (${step.level}) phrasing`,
        }) +
        '</li>'
      );
    })
    .join('');

  return (
    '<section class="section" id="sec-intensity" aria-labelledby="heading-intensity">' +
    '<h2 id="heading-intensity">Intensity scale</h2>' +
    '<p class="section-lead">Always state weather or atmospheric density explicitly so the model does not guess between light haze and a whiteout.</p>' +
    `<ol class="intensity-ladder">${steps}</ol>` +
    '</section>'
  );
}

function renderMistakesSection(entry) {
  const items = Array.isArray(entry.mistakes) && entry.mistakes.length > 0
    ? entry.mistakes.map((m) => `<li>${escapeHtml(m)}</li>`).join('')
    : '<li>Stacking conflicting framing, light, or camera moves into a single prompt sentence.</li>';

  return (
    '<section class="section" id="sec-mistakes" aria-labelledby="heading-mistakes">' +
    '<h2 id="heading-mistakes">Common mistakes</h2>' +
    `<ul class="prose">${items}</ul>` +
    '</section>'
  );
}

function renderConflictsSection(conflicts) {
  if (!Array.isArray(conflicts) || conflicts.length === 0) {
    return '';
  }

  const cards = conflicts
    .map((conflict) => {
      const other = conflict.other;
      return (
        '<article class="conflict-card">' +
        '<div class="conflict-pair">' +
        '<span class="conflict-vs">Conflicts with</span>' +
        `<a href="${escapeAttr(techniqueUrl(other))}">${escapeHtml(other.name)}</a>` +
        '</div>' +
        `<p class="conflict-reason">${escapeHtml(conflict.reason)}</p>` +
        `<p class="conflict-fix"><strong>Fix:</strong> ${escapeHtml(conflict.fix)}</p>` +
        '</article>'
      );
    })
    .join('');

  return (
    '<section class="section" id="sec-conflicts" aria-labelledby="heading-conflicts">' +
    '<h2 id="heading-conflicts">Conflicts with</h2>' +
    `<div class="conflict-grid">${cards}</div>` +
    '</section>'
  );
}

function renderCategoryPager(entry, siteData) {
  const list = siteData.categories.get(entry.category) || [];
  const idx = list.findIndex((item) => item.id === entry.id);
  if (idx === -1 || list.length <= 1) {
    return '';
  }
  const prev = idx > 0 ? list[idx - 1] : null;
  const next = idx < list.length - 1 ? list[idx + 1] : null;
  if (!prev && !next) return '';

  const prevHtml = prev
    ? `<a class="pager-link" href="${escapeAttr(techniqueUrl(prev))}"><span class="pager-dir">Previous</span><span class="pager-title">${escapeHtml(prev.name)}</span></a>`
    : '<div class="pager-spacer" aria-hidden="true"></div>';
  const nextHtml = next
    ? `<a class="pager-link pager-link--next" href="${escapeAttr(techniqueUrl(next))}"><span class="pager-dir">Next</span><span class="pager-title">${escapeHtml(next.name)}</span></a>`
    : '<div class="pager-spacer" aria-hidden="true"></div>';

  return `<nav class="pager" aria-label="Category pagination">${prevHtml}${nextHtml}</nav>`;
}

/**
 * Render an individual technique detail page (`/techniques/<category>/<id>/`).
 * @param {import('../catalogue.mjs').CatalogueEntry} entry
 * @param {import('../catalogue.mjs').SiteData} siteData
 * @returns {string}
 */
export function renderTechniquePage(entry, siteData) {
  const categoryMeta = TECHNIQUE_CATEGORIES.find((cat) => cat.slug === entry.category);
  const categoryTitle = categoryMeta ? categoryMeta.title : entry.category;

  const mediaItems = siteData.mediaByEntryId?.get(entry.id) || [];
  const diagramSvg = renderEntryDiagram(entry);
  const conflicts = siteData.conflictsById?.get(entry.id) || [];
  const verifiedDate = formatIsoDate(latestVerifiedOn(entry.sources));
  const prompts = buildToolPrompts(entry, siteData.tools, siteData.promptOverrides);

  const metaBadges = [
    `<a class="badge badge-category" href="${escapeAttr(categoryUrl(entry.category))}">${escapeHtml(categoryTitle)}</a>`,
    verifiedDate ? `<span class="badge badge-verified">Verified ${escapeHtml(verifiedDate)}</span>` : '',
    conflicts.length > 0
      ? `<a class="badge badge-conflict" href="#sec-conflicts">${conflicts.length} ${conflicts.length === 1 ? 'conflict' : 'conflicts'}</a>`
      : '',
  ]
    .filter(Boolean)
    .join('');

  const bodyHtml =
    '<div class="container">' +
    '<header class="page-header">' +
    `<h1>${escapeHtml(entry.name)}</h1>` +
    `<div class="meta-strip">${metaBadges}</div>` +
    '</header>' +
    '<section class="section" id="sec-definition" aria-labelledby="heading-definition">' +
    '<h2 id="heading-definition">Definition &amp; prompt phrasing</h2>' +
    `<p class="prose">${escapeHtml(entry.definition)}</p>` +
    '<div class="phrasing-snippet">' +
    `<code>${escapeHtml(entry.phrasing)}</code>` +
    renderCopyButton({
      text: entry.phrasing,
      label: 'Copy phrasing',
      copyLabel: `${entry.name} phrasing`,
    }) +
    '</div>' +
    '</section>' +
    renderVisualReference(entry, mediaItems, diagramSvg) +
    '<section class="section" id="sec-why" aria-labelledby="heading-why">' +
    '<h2 id="heading-why">Why filmmakers use it</h2>' +
    '<div class="prose">' +
    `<p><strong>Viewer effect:</strong> ${escapeHtml(entry.effect)}</p>` +
    `<p><strong>When to use:</strong> ${escapeHtml(entry.when_to_use)}</p>` +
    '</div>' +
    '</section>' +
    renderIntensitySection(entry) +
    '<section class="section" id="sec-prompts" aria-labelledby="heading-prompts">' +
    '<h2 id="heading-prompts">Per-tool example prompts</h2>' +
    '<p class="section-lead">Switch targets to compare prompt ordering, negative-prompt rules, and tool-specific notes.</p>' +
    renderPromptWorkbench(prompts, {
      idPrefix: entry.id,
      ariaLabel: `${entry.name} per-tool prompts`,
    }) +
    '</section>' +
    renderMistakesSection(entry) +
    renderConflictsSection(conflicts) +
    '<section class="section" id="sec-sources" aria-labelledby="heading-sources">' +
    '<h2 id="heading-sources">Sources</h2>' +
    renderSourcesList(entry.sources) +
    '</section>' +
    renderCategoryPager(entry, siteData) +
    '</div>';

  const canonicalPath = techniqueUrl(entry);
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;
  const ogImage = mediaItems[0]?.file || '';
  const imageUrl = ogImage ? `${SITE_URL}${ogImage}` : `${SITE_URL}/assets/og-default.png`;
  const isoVerified = latestVerifiedOn(entry.sources);
  const seoTitle = `${entry.name}: AI Video Prompt Guide (${categoryTitle})`;

  const techArticleSchema = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: seoTitle,
    description: entry.definition,
    url: canonicalUrl,
    image: imageUrl,
    articleSection: categoryTitle,
  };
  if (isoVerified) {
    techArticleSchema.dateModified = isoVerified;
  }

  const definedTermSchema = {
    '@context': 'https://schema.org',
    '@type': 'DefinedTerm',
    name: entry.name,
    description: entry.definition,
    url: canonicalUrl,
    inDefinedTermSet: `${SITE_URL}/glossary/`,
  };

  return renderPage({
    title: seoTitle,
    description: entry.definition,
    canonicalPath,
    activeNav: 'techniques',
    ogType: 'article',
    ogImage,
    jsonLd: [definedTermSchema, techArticleSchema],
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Techniques', href: '/techniques/' },
      { label: categoryTitle, href: categoryUrl(entry.category) },
      { label: entry.name },
    ],
    bodyHtml,
    siteData,
  });
}
