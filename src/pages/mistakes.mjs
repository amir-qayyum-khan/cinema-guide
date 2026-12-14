import { escapeAttr, escapeHtml, techniqueUrl } from '../html.mjs';
import { renderPage } from '../layout.mjs';
import { buildToolPrompts } from '../prompt-formatter.mjs';
import { renderCopyButton, renderPromptWorkbench, renderSourcesList } from './technique-detail.mjs';

/**
 * Render the Common AI Mistakes & Conflicts page (`/mistakes/`).
 * @param {import('../catalogue.mjs').SiteData} siteData
 * @returns {string}
 */
export function renderMistakesPage(siteData) {
  const failures = siteData.failures || [];
  const conflicts = siteData.conflicts || [];

  const failuresHtml = failures
    .map((failure) => {
      const prompts = buildToolPrompts(failure, siteData.tools, siteData.promptOverrides);
      const mistakesHtml =
        Array.isArray(failure.mistakes) && failure.mistakes.length > 0
          ? `<ul>${failure.mistakes.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}</ul>`
          : '';

      return (
        `<article class="failure-card" id="${escapeAttr(failure.id)}">` +
        '<div class="card-header">' +
        `<h3 class="card-title">${escapeHtml(failure.name)}</h3>` +
        '<span class="badge badge-conflict">Known failure mode</span>' +
        '</div>' +
        `<p>${escapeHtml(failure.definition)}</p>` +
        `<p><strong>What breaks:</strong> ${escapeHtml(failure.effect)}</p>` +
        `<p><strong>How to fix it:</strong> ${escapeHtml(failure.when_to_use)}</p>` +
        '<div>' +
        '<strong>Reliable prompt phrasing</strong>' +
        '<div class="phrasing-snippet">' +
        `<code>${escapeHtml(failure.phrasing)}</code>` +
        renderCopyButton({
          text: failure.phrasing,
          label: 'Copy phrasing',
          copyLabel: `${failure.name} fix`,
        }) +
        '</div>' +
        '</div>' +
        renderPromptWorkbench(prompts, {
          idPrefix: failure.id,
          ariaLabel: `${failure.name} per-tool example prompts`,
        }) +
        (mistakesHtml ? `<div><strong>What triggers the glitch</strong>${mistakesHtml}</div>` : '') +
        `<div><strong>Sources</strong>${renderSourcesList(failure.sources)}</div>` +
        '</article>'
      );
    })
    .join('');

  const conflictsHtml = conflicts
    .map((conflict) => {
      const entryA = siteData.byId.get(conflict.a);
      const entryB = siteData.byId.get(conflict.b);
      if (!entryA || !entryB) return '';
      const searchBlob = `${entryA.name} ${entryB.name} ${conflict.reason} ${conflict.fix}`.toLowerCase();

      return (
        `<article class="conflict-card" data-filter-item data-filter-text="${escapeAttr(searchBlob)}">` +
        '<div class="conflict-pair">' +
        `<a href="${escapeAttr(techniqueUrl(entryA))}">${escapeHtml(entryA.name)}</a>` +
        '<span class="conflict-vs">vs</span>' +
        `<a href="${escapeAttr(techniqueUrl(entryB))}">${escapeHtml(entryB.name)}</a>` +
        '</div>' +
        `<p class="conflict-reason">${escapeHtml(conflict.reason)}</p>` +
        `<p class="conflict-fix"><strong>Fix:</strong> ${escapeHtml(conflict.fix)}</p>` +
        '</article>'
      );
    })
    .join('');

  const bodyHtml =
    '<div class="container">' +
    '<header class="page-header">' +
    '<h1>Common AI Mistakes &amp; Prompt Conflicts</h1>' +
    '<p class="page-lead">Fix predictable video-model failure modes—smeared wide-shot faces, glitched hands, warped text—and avoid contradictory framing, lighting, or weather instructions.</p>' +
    '<div class="meta-strip">' +
    `<span class="badge badge-conflict">${failures.length} known failure modes</span>` +
    `<span class="badge badge-category">${conflicts.length} conflict rules</span>` +
    '</div>' +
    '</header>' +
    '<section class="section" id="sec-failures" aria-labelledby="failures-heading">' +
    '<h2 id="failures-heading">Known AI model failure modes</h2>' +
    '<p class="section-lead">Each failure mode below includes why it happens, what breaks visually, and the positive phrasing fix.</p>' +
    `<div class="failure-list">${failuresHtml}</div>` +
    '</section>' +
    '<section class="section" id="sec-conflict-matrix" aria-labelledby="conflicts-heading">' +
    '<h2 id="conflicts-heading">Conflict-pair matrix</h2>' +
    '<p class="section-lead">Combining opposite physical or optical properties forces the model to guess or blend artifacts. Choose one or split into separate shots.</p>' +
    '<div data-filter-root>' +
    '<div class="filter-bar">' +
    '<div class="filter-input-row">' +
    '<label class="sr-only" for="conflicts-filter">Filter conflict pairs</label>' +
    '<input id="conflicts-filter" type="search" class="filter-input" data-filter-input placeholder="Filter conflicts (e.g. golden hour, rain, static, dolly, focus)…">' +
    `<span class="filter-count" data-filter-count aria-live="polite">Showing ${conflicts.length} of ${conflicts.length} conflicts</span>` +
    '</div>' +
    '</div>' +
    `<div class="conflict-grid">${conflictsHtml}</div>` +
    '<div class="empty-state" data-filter-empty hidden>' +
    '<p>No conflict rules match that filter.</p>' +
    '<button type="button" class="btn btn-secondary" data-filter-clear>Clear filter</button>' +
    '</div>' +
    '</div>' +
    '</section>' +
    '</div>';

  return renderPage({
    title: 'Common AI Mistakes & Conflicts',
    description: 'Avoid known AI video model failure modes and contradictory camera, lighting, and weather prompt combinations.',
    canonicalPath: '/mistakes/',
    activeNav: 'mistakes',
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Mistakes & Conflicts' },
    ],
    bodyHtml,
    siteData,
  });
}
