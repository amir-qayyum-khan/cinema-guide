import { escapeAttr, escapeHtml, formatIsoDate, techniqueUrl, toolUrl } from '../html.mjs';
import { renderPage } from '../layout.mjs';
import { buildToolPrompts } from '../prompt-formatter.mjs';
import { renderCopyButton, renderSourcesList } from './technique-detail.mjs';

const TOOL_META = {
  kling: {
    title: 'Kling',
    heading: 'Kling Prompting Guide',
    summary: 'Subject and subject motion first, followed by scene, camera language, lighting, and atmosphere.',
  },
  flow: {
    title: 'Flow (Omni / Veo)',
    heading: 'Flow (Omni / Veo) Prompting Guide',
    summary: 'Camera framing and motion first, paired with clear scene intent and explicit inline or Audio: cues.',
  },
  runway: {
    title: 'Runway',
    heading: 'Runway Prompting Guide',
    summary: 'Lead with camera shot and motion, connect camera and subject movement with one clear verb, and keep prompts tight.',
  },
  general: {
    title: 'General',
    heading: 'General Cross-Tool Rules',
    summary: 'Shot-first single sentence with positive phrasing and concise technical keywords.',
  },
};

const TOOL_ORDER = ['kling', 'flow', 'runway', 'general'];

function latestVerifiedOn(sources) {
  const dates = (sources || [])
    .map((s) => s?.verified_on)
    .filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d));
  return dates.length > 0 ? dates.sort().at(-1) : '';
}

function formatDurationsSummary(durations) {
  if (typeof durations === 'string') return escapeHtml(durations);
  if (durations && typeof durations === 'object') {
    return Object.entries(durations)
      .map(([model, span]) => `<strong>${escapeHtml(model)}:</strong> ${escapeHtml(span)}`)
      .join('<br>');
  }
  return 'Not specified';
}

function formatAspectsSummary(aspects) {
  if (!Array.isArray(aspects) || aspects.length === 0) {
    return 'Not verified in fetched docs';
  }
  return aspects.map((a) => escapeHtml(a)).join(', ');
}

function pickExampleEntry(toolKey, siteData) {
  const withNote = siteData.allEntries.find((entry) => entry.tool_notes?.[toolKey]);
  if (withNote) return withNote;
  const dolly = siteData.byId.get('move-dolly-in') || siteData.byId.get('dolly-in');
  if (dolly) return dolly;
  return siteData.allEntries[0];
}

/**
 * Render the tools comparison index page (`/tools/`).
 * @param {import('../catalogue.mjs').SiteData} siteData
 * @returns {string}
 */
export function renderToolsIndexPage(siteData) {
  const rowsHtml = TOOL_ORDER.map((key) => {
    const spec = siteData.tools[key];
    const meta = TOOL_META[key];
    const verified = formatIsoDate(latestVerifiedOn(spec.sources));
    const toolLink =
      key === 'general'
        ? `<strong>${escapeHtml(meta.title)}</strong>`
        : `<a href="${escapeAttr(toolUrl(key))}"><strong>${escapeHtml(meta.title)}</strong></a>`;

    return (
      '<tr>' +
      `<td>${toolLink}</td>` +
      `<td>${spec.order.map((step) => escapeHtml(step)).join(' &rarr; ')}</td>` +
      `<td><code>${spec.max_words} words</code></td>` +
      `<td>${spec.negative_prompt ? 'Yes (API field)' : 'Positive phrasing only'}</td>` +
      `<td>${formatAspectsSummary(spec.aspects)}</td>` +
      `<td>${formatDurationsSummary(spec.durations)}</td>` +
      `<td>${verified ? escapeHtml(verified) : 'N/A'}</td>` +
      '</tr>'
    );
  }).join('');

  const guideCards = ['kling', 'flow', 'runway']
    .map((key) => {
      const spec = siteData.tools[key];
      const meta = TOOL_META[key];
      const verified = formatIsoDate(latestVerifiedOn(spec.sources));
      return (
        '<article class="card">' +
        '<div class="card-header">' +
        `<span class="badge badge-tool">${spec.max_words} words max</span>` +
        (verified ? `<span class="badge badge-verified">${escapeHtml(verified)}</span>` : '') +
        '</div>' +
        `<h3 class="card-title"><a class="card-link" href="${escapeAttr(toolUrl(key))}">${escapeHtml(meta.title)}</a></h3>` +
        `<p class="card-desc">${escapeHtml(meta.summary)}</p>` +
        `<a class="btn btn-primary" href="${escapeAttr(toolUrl(key))}">Open ${escapeHtml(meta.title)} guide</a>` +
        '</article>'
      );
    })
    .join('');

  const bodyHtml =
    '<div class="container">' +
    '<header class="page-header">' +
    '<h1>Per-Tool AI Video Guides</h1>' +
    '<p class="page-lead">Different video generators parse prompt order, camera verbs, negative instructions, and duration limits differently. Compare the verified rules side by side.</p>' +
    '</header>' +
    '<section class="section" aria-labelledby="tool-cards-heading">' +
    '<h2 id="tool-cards-heading">Deep-dive target guides</h2>' +
    `<div class="card-grid">${guideCards}</div>` +
    '</section>' +
    '<section class="section" aria-labelledby="tool-compare-heading">' +
    '<h2 id="tool-compare-heading">Side-by-side comparison</h2>' +
    '<div class="table-scroll">' +
    '<table class="data-table">' +
    '<thead><tr>' +
    '<th scope="col">Target</th>' +
    '<th scope="col">Prompt order</th>' +
    '<th scope="col">Target length</th>' +
    '<th scope="col">Negative prompt</th>' +
    '<th scope="col">Aspect ratios</th>' +
    '<th scope="col">Durations</th>' +
    '<th scope="col">Verified on</th>' +
    '</tr></thead>' +
    `<tbody>${rowsHtml}</tbody>` +
    '</table>' +
    '</div>' +
    '</section>' +
    '</div>';

  return renderPage({
    title: 'Per-Tool Guides',
    description: 'Side-by-side comparison and deep-dive prompting rules for Kling, Flow (Omni / Veo), Runway, and General targets.',
    canonicalPath: '/tools/',
    activeNav: 'tools',
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Tools' },
    ],
    bodyHtml,
    siteData,
  });
}

/**
 * Render an individual per-tool guide page (`/tools/{kling,flow,runway}/`).
 * @param {'kling' | 'flow' | 'runway'} toolKey
 * @param {import('../catalogue.mjs').SiteData} siteData
 * @returns {string}
 */
export function renderToolGuidePage(toolKey, siteData) {
  if (!['kling', 'flow', 'runway'].includes(toolKey) || !siteData.tools?.[toolKey]) {
    throw new Error(`Unknown tool guide key: "${toolKey}"`);
  }

  const spec = siteData.tools[toolKey];
  const meta = TOOL_META[toolKey];
  const verifiedDate = formatIsoDate(latestVerifiedOn(spec.sources));

  const sampleEntry = pickExampleEntry(toolKey, siteData);
  const samplePromptObj = sampleEntry
    ? buildToolPrompts(sampleEntry, siteData.tools, siteData.promptOverrides).find((p) => p.key === toolKey)
    : null;

  const formulaStepsHtml = spec.order
    .map((step, idx) => `<li class="formula-step"><span>${idx + 1}.</span><span>${escapeHtml(step)}</span></li>`)
    .join('');

  const modelsHtml =
    Array.isArray(spec.models) && spec.models.length > 0
      ? `<ul>${spec.models.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}</ul>`
      : '<p>Current default model.</p>';

  const controlsHtml =
    Array.isArray(spec.special_controls) && spec.special_controls.length > 0
      ? `<ul class="prose">${spec.special_controls.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>`
      : '<p>No special controls recorded.</p>';

  const notesHtml =
    Array.isArray(spec.notes) && spec.notes.length > 0
      ? `<ul class="prose">${spec.notes.map((n) => `<li>${escapeHtml(n)}</li>`).join('')}</ul>`
      : '<p>No additional notes.</p>';

  const entriesWithNotes = siteData.allEntries.filter((entry) => Boolean(entry.tool_notes?.[toolKey]));
  const behavioursHtml =
    entriesWithNotes.length > 0
      ? '<div class="table-scroll"><table class="data-table">' +
        '<thead><tr><th scope="col">Technique</th><th scope="col">Category</th><th scope="col">Tool-specific behaviour</th></tr></thead>' +
        '<tbody>' +
        entriesWithNotes
          .map(
            (entry) =>
              '<tr>' +
              `<td><a href="${escapeAttr(techniqueUrl(entry))}">${escapeHtml(entry.name)}</a></td>` +
              `<td><span class="badge badge-category">${escapeHtml(entry.category)}</span></td>` +
              `<td>${escapeHtml(entry.tool_notes[toolKey])}</td>` +
              '</tr>'
          )
          .join('') +
        '</tbody></table></div>'
      : `<p class="prose">No individual catalogue entries currently require ${escapeHtml(meta.title)}-specific overrides beyond the general prompt order and word budget above.</p>`;

  const exampleSectionHtml = samplePromptObj
    ? '<div class="prompt-workbench">' +
      '<div class="tab-panel">' +
      '<div class="prompt-header">' +
      '<div class="prompt-meta">' +
      `<span class="badge badge-tool">Example: ${escapeHtml(sampleEntry.name)}</span>` +
      `<span class="badge">${samplePromptObj.wordCount} words</span>` +
      '</div>' +
      renderCopyButton({
        text: samplePromptObj.prompt,
        label: `Copy ${meta.title} example`,
        copyLabel: `${meta.title} example prompt`,
      }) +
      '</div>' +
      `<pre class="prompt-code"><code>${escapeHtml(samplePromptObj.prompt)}</code></pre>` +
      (samplePromptObj.negativePrompt
        ? `<div class="callout callout-negative"><span class="callout-title">Negative prompt</span><p>${escapeHtml(samplePromptObj.negativePrompt)}</p></div>`
        : '') +
      '</div>' +
      '</div>'
    : '';

  const bodyHtml =
    '<div class="container">' +
    '<header class="page-header">' +
    `<h1>${escapeHtml(meta.heading)}</h1>` +
    `<p class="page-lead">${escapeHtml(meta.summary)}</p>` +
    '<div class="meta-strip">' +
    `<span class="badge badge-tool">${spec.max_words} words target</span>` +
    `<span class="badge">${spec.negative_prompt ? 'Supports negative prompt field' : 'Positive wording only'}</span>` +
    (verifiedDate ? `<span class="badge badge-verified">Facts verified ${escapeHtml(verifiedDate)}</span>` : '') +
    '</div>' +
    '</header>' +
    '<section class="section" aria-labelledby="formula-heading">' +
    '<h2 id="formula-heading">Prompt order formula</h2>' +
    `<ol class="formula-steps">${formulaStepsHtml}</ol>` +
    exampleSectionHtml +
    '</section>' +
    '<section class="section" aria-labelledby="limits-heading">' +
    '<h2 id="limits-heading">Technical limits &amp; models</h2>' +
    '<div class="spec-grid">' +
    `<div class="spec-card"><span class="spec-label">Target length</span><div class="spec-value">${spec.max_words} words</div></div>` +
    `<div class="spec-card"><span class="spec-label">Negative prompt</span><div class="spec-value">${spec.negative_prompt ? 'Supported (API field)' : 'Positive wording only'}</div></div>` +
    `<div class="spec-card"><span class="spec-label">Aspect ratios</span><div class="spec-value">${formatAspectsSummary(spec.aspects)}</div></div>` +
    `<div class="spec-card"><span class="spec-label">Durations</span><div class="spec-value">${formatDurationsSummary(spec.durations)}</div></div>` +
    '</div>' +
    '<div class="section">' +
    '<h3>Supported models</h3>' +
    `<div class="prose">${modelsHtml}</div>` +
    '</div>' +
    '</section>' +
    '<section class="section" aria-labelledby="controls-heading">' +
    '<h2 id="controls-heading">Special controls</h2>' +
    controlsHtml +
    '</section>' +
    '<section class="section" aria-labelledby="notes-heading">' +
    '<h2 id="notes-heading">Operational notes &amp; edge cases</h2>' +
    notesHtml +
    '</section>' +
    '<section class="section" aria-labelledby="behaviours-heading">' +
    `<h2 id="behaviours-heading">Technique-specific behaviours for ${escapeHtml(meta.title)}</h2>` +
    behavioursHtml +
    '</section>' +
    '<section class="section" aria-labelledby="sources-heading">' +
    '<h2 id="sources-heading">Verified sources</h2>' +
    renderSourcesList(spec.sources) +
    '</section>' +
    '</div>';

  return renderPage({
    title: meta.heading,
    description: meta.summary,
    canonicalPath: toolUrl(toolKey),
    activeNav: 'tools',
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Tools', href: '/tools/' },
      { label: meta.title },
    ],
    bodyHtml,
    siteData,
  });
}
