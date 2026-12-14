import { escapeAttr, escapeHtml, toolUrl } from '../html.mjs';
import { renderPage } from '../layout.mjs';
import { renderCopyButton } from './technique-detail.mjs';

const STYLE_BIBLE_TEMPLATE =
  'Character: woman in her 30s with dark curly hair tied back, weathered olive trench coat over a cream wool sweater. ' +
  'Setting: rain-slicked cobble alley beside a warm brass-lit bakery window at blue hour. ' +
  'Look: 35mm cinema lens, soft tungsten key from the window against cool slate dusk ambient, natural film grain, muted teal-and-amber grade.';

const THREE_SHOT_SEQUENCE = [
  {
    step: 'Shot 1 · Establishing Wide',
    join: 'Sets location, weather, and screen direction (character walking left-to-right).',
    prompt:
      `Wide shot, eye-level, slow lateral truck right following the subject walking past a warm brass-lit bakery window on a rain-slicked cobble alley at blue hour. ${STYLE_BIBLE_TEMPLATE}`,
  },
  {
    step: 'Shot 2 · Over-the-Shoulder Medium',
    join: 'Matches coat, lighting angle, and movement direction as she reaches the bakery door.',
    prompt:
      `Over-the-shoulder medium shot, gentle Steadicam follow matching her pace as she turns toward the warm brass-lit bakery door. ${STYLE_BIBLE_TEMPLATE}`,
  },
  {
    step: 'Shot 3 · Tight Close-Up',
    join: 'Cuts cleanly on her glance upward, holding the exact tungsten key and cool dusk rim.',
    prompt:
      `Tight close-up, 85mm shallow depth of field, slow push-in as rain droplets catch the warm window light across her face while she looks inside. ${STYLE_BIBLE_TEMPLATE}`,
  },
];

const TIMESTAMP_BEATS = [
  {
    timecode: '[0s-3s]',
    beat: 'Wide shot holds as the character steps out of the shadows into the warm bakery window spill.',
  },
  {
    timecode: '[3s-6s]',
    beat: 'Cut to medium shot from the opposite 45-degree angle as she pauses and reaches for the brass handle.',
  },
  {
    timecode: '[6s-10s]',
    beat: 'Tight close-up on her expression as warm interior light illuminates her eyes and the door swings open.',
  },
];

function extractMultiShotControls(toolSpec, keywords) {
  const controls = [...(toolSpec?.special_controls || []), ...(toolSpec?.notes || [])];
  const matched = controls.filter((item) => keywords.some((kw) => item.toLowerCase().includes(kw)));
  return matched.length > 0 ? matched : controls.slice(0, 2);
}

/**
 * Render the Multi-Shot Consistency guide (`/multi-shot/`).
 * @param {import('../catalogue.mjs').SiteData} siteData
 * @returns {string}
 */
export function renderMultiShotPage(siteData) {
  const klingControls = extractMultiShotControls(siteData.tools?.kling, ['multi-shot', 'omni reference', 'keyframes', 'prefer_multi_shots']);
  const flowControls = extractMultiShotControls(siteData.tools?.flow, ['frames to video', 'ingredients', 'extend']);
  const runwayControls = extractMultiShotControls(siteData.tools?.runway, ['multi-shot', 'timestamp', 'animate frames']);

  const sequenceHtml = THREE_SHOT_SEQUENCE.map(
    (shot) =>
      '<article class="shot-step">' +
      '<div class="card-header">' +
      `<h3 class="card-title">${escapeHtml(shot.step)}</h3>` +
      renderCopyButton({
        text: shot.prompt,
        label: 'Copy shot prompt',
        copyLabel: `${shot.step} prompt`,
      }) +
      '</div>' +
      `<p class="card-desc"><strong>Continuity join:</strong> ${escapeHtml(shot.join)}</p>` +
      `<pre class="prompt-code"><code>${escapeHtml(shot.prompt)}</code></pre>` +
      '</article>'
  ).join('');

  const beatsHtml = TIMESTAMP_BEATS.map(
    (row) =>
      '<div class="beat-row">' +
      `<span class="timecode">${escapeHtml(row.timecode)}</span>` +
      `<span>${escapeHtml(row.beat)}</span>` +
      '</div>'
  ).join('');

  const toolCards = [
    { key: 'kling', name: 'Kling', items: klingControls },
    { key: 'flow', name: 'Flow (Omni / Veo)', items: flowControls },
    { key: 'runway', name: 'Runway', items: runwayControls },
  ]
    .map(
      (tool) =>
        '<article class="card">' +
        '<div class="card-header">' +
        `<span class="badge badge-tool">${escapeHtml(tool.name)}</span>` +
        `<a class="btn btn-ghost" href="${escapeAttr(toolUrl(tool.key))}">Full guide</a>` +
        '</div>' +
        `<ul>${tool.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` +
        '</article>'
    )
    .join('');

  const bodyHtml =
    '<div class="container">' +
    '<header class="page-header">' +
    '<h1>Multi-Shot Consistency &amp; Style Bibles</h1>' +
    '<p class="page-lead">AI video clips drift across cuts when each prompt reinvents wardrobe, light direction, or focal length. Lock continuity with a verbatim Style Bible and explicit beat timestamps.</p>' +
    '</header>' +
    '<section class="section" aria-labelledby="why-drift-heading">' +
    '<h2 id="why-drift-heading">Why multi-shot clips drift</h2>' +
    '<p class="prose">Video generators treat each prompt independently unless you anchor shared traits. Changing one adjective—or omitting light direction and lens choice in Shot 2—causes hair, coats, background colour, and time of day to shift on the cut. Repeating an identical Style Bible block keeps identity and look anchored across every angle.</p>' +
    '</section>' +
    '<section class="section" aria-labelledby="bible-heading">' +
    '<h2 id="bible-heading">The Style Bible rule &amp; copyable template</h2>' +
    '<p class="section-lead">Write one locked paragraph for character, wardrobe, palette, lens, lighting rig, and colour grade, then paste it verbatim into every shot prompt.</p>' +
    '<div class="style-bible">' +
    '<div class="prompt-header">' +
    '<span class="badge badge-category">Style Bible Template</span>' +
    renderCopyButton({
      text: STYLE_BIBLE_TEMPLATE,
      label: 'Copy Style Bible',
      copyLabel: 'Style Bible template',
    }) +
    '</div>' +
    `<pre class="prompt-code"><code>${escapeHtml(STYLE_BIBLE_TEMPLATE)}</code></pre>` +
    '</div>' +
    '</section>' +
    '<section class="section" aria-labelledby="sequence-heading">' +
    '<h2 id="sequence-heading">Worked 3-shot sequence</h2>' +
    '<p class="section-lead">Notice how each shot keeps the exact Style Bible text while changing only shot size, camera movement, and the join to the next beat.</p>' +
    `<div class="shot-sequence">${sequenceHtml}</div>` +
    '</section>' +
    '<section class="section" aria-labelledby="beats-heading">' +
    '<h2 id="beats-heading">Timestamped multi-beat clips &amp; shot counts</h2>' +
    '<p class="section-lead">When generating a multi-beat sequence inside a single clip, state the exact shot count (for example, <code>3-shot sequence</code>) and assign explicit time ranges to every beat.</p>' +
    `<div class="beat-timeline">${beatsHtml}</div>` +
    '</section>' +
    '<section class="section" aria-labelledby="tool-multishot-heading">' +
    '<h2 id="tool-multishot-heading">Tool-specific multi-shot capabilities</h2>' +
    `<div class="card-grid">${toolCards}</div>` +
    '</section>' +
    '</div>';

  return renderPage({
    title: 'Multi-Shot Consistency',
    description: 'Keep characters, lighting, and lenses consistent across AI video cuts using a repeatable Style Bible and timestamped beats.',
    canonicalPath: '/multi-shot/',
    activeNav: 'multi-shot',
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Multi-Shot Consistency' },
    ],
    bodyHtml,
    siteData,
  });
}
