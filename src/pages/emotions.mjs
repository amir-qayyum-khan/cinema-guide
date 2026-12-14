import { escapeAttr, escapeHtml } from '../html.mjs';
import { renderPage } from '../layout.mjs';
import { buildToolPrompts } from '../prompt-formatter.mjs';
import { renderCopyButton, renderPromptWorkbench, renderSourcesList } from './technique-detail.mjs';

/**
 * Render the Emotion Map page (`/emotions/`).
 * @param {import('../catalogue.mjs').SiteData} siteData
 * @returns {string}
 */
export function renderEmotionsPage(siteData) {
  const emotions = siteData.emotions || [];

  const cardsHtml = emotions
    .map((emotion) => {
      const prompts = buildToolPrompts(emotion, siteData.tools, siteData.promptOverrides);
      const searchBlob = `${emotion.name} ${emotion.definition} ${emotion.effect} ${emotion.when_to_use} ${emotion.phrasing}`.toLowerCase();
      const mistakesHtml =
        Array.isArray(emotion.mistakes) && emotion.mistakes.length > 0
          ? `<ul>${emotion.mistakes.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}</ul>`
          : '';

      return (
        `<article class="emotion-card" id="${escapeAttr(emotion.id)}" data-filter-item data-filter-text="${escapeAttr(searchBlob)}">` +
        '<div class="card-header">' +
        `<h2 class="card-title">${escapeHtml(emotion.name)}</h2>` +
        '<span class="badge badge-category">Emotion</span>' +
        '</div>' +
        `<p>${escapeHtml(emotion.definition)}</p>` +
        `<p><strong>Viewer effect:</strong> ${escapeHtml(emotion.effect)}</p>` +
        `<p><strong>When to use:</strong> ${escapeHtml(emotion.when_to_use)}</p>` +
        '<div>' +
        '<strong>Recommended visual language</strong>' +
        '<div class="phrasing-snippet">' +
        `<code>${escapeHtml(emotion.phrasing)}</code>` +
        renderCopyButton({
          text: emotion.phrasing,
          label: 'Copy phrasing',
          copyLabel: `${emotion.name} phrasing`,
        }) +
        '</div>' +
        '</div>' +
        renderPromptWorkbench(prompts, {
          idPrefix: emotion.id,
          ariaLabel: `${emotion.name} per-tool example prompts`,
        }) +
        (mistakesHtml ? `<div><strong>Mistakes to avoid</strong>${mistakesHtml}</div>` : '') +
        `<div><strong>Sources</strong>${renderSourcesList(emotion.sources)}</div>` +
        '</article>'
      );
    })
    .join('');

  const bodyHtml =
    '<div class="container">' +
    '<header class="page-header">' +
    '<h1>I want it to feel&hellip;</h1>' +
    '<p class="page-lead">Start from the emotional tone of the scene and map it directly to camera angle, lens, light, movement, and colour phrasing.</p>' +
    '<div class="meta-strip">' +
    `<span class="badge badge-category">${emotions.length} emotional tones</span>` +
    '</div>' +
    '</header>' +
    '<section class="section" aria-label="Emotion map">' +
    '<div data-filter-root>' +
    '<div class="filter-bar">' +
    '<div class="filter-input-row">' +
    '<label class="sr-only" for="emotions-filter">Filter emotions by feeling, lens, or lighting</label>' +
    '<input id="emotions-filter" type="search" class="filter-input" data-filter-input placeholder="Search tension, awe, intimacy, low-key, 85mm…">' +
    `<span class="filter-count" data-filter-count aria-live="polite">Showing ${emotions.length} of ${emotions.length} emotions</span>` +
    '</div>' +
    '</div>' +
    `<div class="emotion-grid">${cardsHtml}</div>` +
    '<div class="empty-state" data-filter-empty hidden>' +
    '<p>No emotions match that search.</p>' +
    '<button type="button" class="btn btn-secondary" data-filter-clear>Clear filter</button>' +
    '</div>' +
    '</div>' +
    '</section>' +
    '</div>';

  return renderPage({
    title: 'Emotion Map',
    description: 'Translate emotional intent into specific cinematography language—shot size, angle, movement, lighting, and colour—with copyable per-tool prompts.',
    canonicalPath: '/emotions/',
    activeNav: 'emotions',
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Emotion Map' },
    ],
    bodyHtml,
    siteData,
  });
}
