import { SITE_URL } from '../config.mjs';
import { categoryUrl, escapeAttr, escapeHtml, techniqueUrl, toolUrl } from '../html.mjs';
import { renderPage } from '../layout.mjs';
import { renderCopyButton } from './technique-detail.mjs';

const MOVEMENT_FORMULA = '[Camera Movement] + [Subject Blocking] + [Environmental Motion] + [Pacing & Rhythm]';

const MOVEMENT_LAYERS = [
  {
    title: '1. Camera Movement (Perspective & Space)',
    summary:
      'Separates fixed-axis rotations (pan, tilt, roll—no spatial parallax) from physical camera travel through 3D space (dolly, truck, crane, orbit, handheld), which shifts foreground-to-background depth.',
    techniqueIds: ['dolly-in', 'pan', 'truck', 'orbit-arc', 'handheld', 'locked-off-static'],
  },
  {
    title: '2. Subject Blocking (Performance in Frame)',
    summary:
      'Defines how characters or objects move relative to the lens—walking toward or across frame, turning a head, or micro-gestures like blinks and hand shifts that prevent wax-figure stiffness.',
    techniqueIds: ['tracking-shot', 'pov-walk'],
  },
  {
    title: '3. Environmental Motion (Living Negative Space)',
    summary:
      'Brings the surrounding world to life with secondary motion—wind through hair or grass, rain streaks, drifting dust motes, passing crowds, or shifting practical light.',
    techniqueIds: ['aerial-drone', 'crane-shot'],
  },
  {
    title: '4. Pacing & Temporal Speed (Rhythm & Motivation)',
    summary:
      'Sets velocity and emotional weight—glacial push, steady walk, real-time hold, slow motion, or speed ramp—so every camera move answers a gaze, action, or story beat.',
    techniqueIds: ['push-in', 'speed-ramp'],
  },
];

const SPEED_SCALE = [
  {
    tier: 'Locked-off',
    detail: 'Camera held completely still on a tripod; lets subject performance, dialogue, and ambient weather carry all tension.',
  },
  {
    tier: 'Slow / Glacial',
    detail: 'Gradual push-in, pull-out, or subtle drift; builds intimacy, dread, or a quiet beat of realization.',
  },
  {
    tier: 'Steady / Measured',
    detail: 'Smooth tracking or Steadicam follow matched to walking pace; delivers natural narrative immersion.',
  },
  {
    tier: 'Brisk / Energetic',
    detail: 'Fast lateral tracking or handheld follow; drives urgency, chase momentum, and physical energy.',
  },
  {
    tier: 'Whip / Kinetic',
    detail: 'Crash zoom, whip pan, FPV dive, or speed ramp; punctuates shock, comedic turns, or peak impact beats.',
  },
];

const WORKED_RECIPES = [
  {
    title: 'Intimate Realization',
    techniqueId: 'push-in',
    video: '/assets/examples/movement-push-in.mp4',
    poster: '/assets/examples/movement-push-in-poster.webp',
    layers: 'Slow Push-In + Micro-Gesture + Rain & Neon + Slow Pace',
    prompt:
      'Slow push-in toward a woman seated at a rain-streaked diner window, subtle breath and slow blink before glancing toward the street, neon puddle reflections flickering softly outside, gentle deliberate pace, 50mm lens, warm tungsten interior light.',
  },
  {
    title: 'Kinetic Action Tracking',
    techniqueId: 'lateral-tracking',
    video: '/assets/examples/movement-lateral-track.mp4',
    poster: '/assets/examples/movement-lateral-track-poster.webp',
    layers: 'Lateral Tracking + Sprinting Subject + Swirling Dust + Fast Pace',
    prompt:
      'Lateral tracking shot sliding parallel beside a sprinter cutting through a narrow brick alley, stride pumping forward with head locked ahead, loose paper and dust swirling in sodium streetlight beams, brisk energetic pace, 35mm lens, crisp motion blur.',
  },
  {
    title: 'Scale & Isolation Reveal',
    techniqueId: 'pull-back-reveal',
    video: '/assets/examples/movement-pull-back-reveal.mp4',
    poster: '/assets/examples/movement-pull-back-reveal-poster.webp',
    layers: 'Pull-Back Reveal + Still Subject + Drifting Mist + Gradual Pace',
    prompt:
      'Pull-back reveal gliding straight backward from a close-up of a traveler\'s weathered compass to a wide mountain pass, traveler standing completely still at the cliff edge, low mist drifting across the valley floor, gradual steady pace, cool dawn light.',
  },
  {
    title: 'Controlled Tension',
    techniqueId: 'locked-off-static',
    video: '/assets/examples/movement-locked-off-static.mp4',
    poster: '/assets/examples/movement-locked-off-static-poster.webp',
    layers: 'Locked-Off Static + Subtle Head Turn + Flickering Practical Light + Real-Time',
    prompt:
      'Locked-off static camera held steady on a tripod framing a suspect across a quiet interrogation table, slight jaw clench and slow head turn toward the door, overhead fluorescent tube humming with subtle light flicker, real-time pace, 85mm shallow focus.',
  },
];

const AI_MOVEMENT_RULES = [
  {
    title: 'One primary camera move per clip',
    detail:
      'Stacking multiple camera verbs (such as orbit, crane up, and push-in together) causes erratic trajectory drift. Pick one clear camera path and pair it with one subject action.',
  },
  {
    title: 'Dolly vs. zoom parallax',
    detail:
      'A dolly physically moves the lens through 3D space so foreground objects shift past the background. A zoom only changes focal length from a fixed spot, flattening perspective.',
  },
  {
    title: 'Unseen-side drift on 360° orbits',
    detail:
      'Full 360-degree orbits force video models to invent the unseen back of a subject or room. Use a partial 90-degree arc whenever character or set consistency matters.',
  },
];

function extractMovementControls(toolSpec, keywords) {
  const controls = [...(toolSpec?.special_controls || []), ...(toolSpec?.notes || [])];
  const matched = controls.filter((item) => keywords.some((kw) => item.toLowerCase().includes(kw)));
  return matched.length > 0 ? matched : controls.slice(0, 2);
}

function renderLayerTechniqueLinks(ids, siteData) {
  const links = ids
    .map((id) => siteData.byId?.get(id))
    .filter(Boolean)
    .map((entry) => `<a class="badge badge-category" href="${escapeAttr(techniqueUrl(entry))}">${escapeHtml(entry.name)}</a>`);
  if (links.length === 0) return '';
  return `<div class="meta-strip">${links.join('')}</div>`;
}

function renderMovementConflicts(siteData) {
  const conflicts = (siteData.conflicts || []).filter((conflict) => {
    const a = siteData.byId?.get(conflict.a);
    const b = siteData.byId?.get(conflict.b);
    return a?.category === 'movements' || b?.category === 'movements';
  });

  if (conflicts.length === 0) {
    return '<p class="prose">No movement conflict pairs loaded in this catalogue subset.</p>';
  }

  return (
    '<div class="conflict-grid">' +
    conflicts
      .map((conflict) => {
        const entryA = siteData.byId.get(conflict.a);
        const entryB = siteData.byId.get(conflict.b);
        if (!entryA || !entryB) return '';
        return (
          '<article class="conflict-card">' +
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
      .join('') +
    '</div>'
  );
}

/**
 * Render the Movement in Cinematic Clips field guide (`/movements/`).
 * @param {import('../catalogue.mjs').SiteData} siteData
 * @returns {string}
 */
export function renderMovementsGuidePage(siteData) {
  const movementCount = siteData.categories?.get('movements')?.length || 0;

  const layersHtml = MOVEMENT_LAYERS.map(
    (layer) =>
      '<article class="card">' +
      `<h3 class="card-title">${escapeHtml(layer.title)}</h3>` +
      `<p class="card-desc">${escapeHtml(layer.summary)}</p>` +
      renderLayerTechniqueLinks(layer.techniqueIds, siteData) +
      '</article>'
  ).join('');

  const speedHtml = SPEED_SCALE.map(
    (item) =>
      '<div class="beat-row">' +
      `<span class="timecode">${escapeHtml(item.tier)}</span>` +
      `<span>${escapeHtml(item.detail)}</span>` +
      '</div>'
  ).join('');

  const recipesHtml = WORKED_RECIPES.map((recipe) => {
    const entry = siteData.byId?.get(recipe.techniqueId);
    const techniqueLink = entry
      ? `<a class="badge badge-category" href="${escapeAttr(techniqueUrl(entry))}">${escapeHtml(entry.name)}</a>`
      : '';
    return (
      '<article class="shot-step">' +
      '<div class="card-header">' +
      `<h3 class="card-title">${escapeHtml(recipe.title)}</h3>` +
      renderCopyButton({
        text: recipe.prompt,
        label: 'Copy recipe',
        copyLabel: `${recipe.title} prompt`,
      }) +
      '</div>' +
      `<p class="card-desc"><strong>Layer stack:</strong> ${escapeHtml(recipe.layers)}</p>` +
      (techniqueLink ? `<div class="meta-strip">${techniqueLink}</div>` : '') +
      '<figure class="movement-clip">' +
      `<video class="movement-video" controls muted loop playsinline preload="metadata" width="1280" height="720" poster="${escapeAttr(recipe.poster)}">` +
      `<source src="${escapeAttr(recipe.video)}" type="video/mp4">` +
      'Your browser does not support embedded MP4 video.' +
      '</video>' +
      '<figcaption class="movement-clip-caption">Demo clip · Google Flow (Omni 1.2 Flash · 720p · 5s)</figcaption>' +
      '</figure>' +
      `<pre class="prompt-code"><code>${escapeHtml(recipe.prompt)}</code></pre>` +
      '</article>'
    );
  }).join('');

  const rulesHtml = AI_MOVEMENT_RULES.map(
    (rule) =>
      '<article class="card">' +
      `<h3 class="card-title">${escapeHtml(rule.title)}</h3>` +
      `<p class="card-desc">${escapeHtml(rule.detail)}</p>` +
      '</article>'
  ).join('');

  const klingControls = extractMovementControls(siteData.tools?.kling, [
    'camera_control',
    'motion control',
    'camera language',
    'one main move',
  ]);
  const flowControls = extractMovementControls(siteData.tools?.flow, [
    'flow_techniques',
    'shot framing and motion',
    'complex actions',
  ]);
  const runwayControls = extractMovementControls(siteData.tools?.runway, [
    'the camera [motion]',
    'stacking verbs',
    'gen-4.5 camera terms',
    'motionless',
  ]);

  const toolCardsHtml = [
    { key: 'kling', name: 'Kling', items: klingControls },
    { key: 'flow', name: 'Flow (Omni / Veo)', items: flowControls },
    { key: 'runway', name: 'Runway', items: runwayControls },
  ]
    .map(
      (tool) =>
        '<article class="card">' +
        '<div class="card-header">' +
        `<h3 class="card-title">${escapeHtml(tool.name)}</h3>` +
        `<a class="btn btn-ghost" href="${escapeAttr(toolUrl(tool.key))}">Full guide</a>` +
        '</div>' +
        `<ul>${tool.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` +
        '</article>'
    )
    .join('');

  const bodyHtml =
    '<div class="container">' +
    '<header class="page-header">' +
    '<h1>Movement in Cinematic Clips</h1>' +
    '<p class="page-lead">Great clip motion is never just a camera verb. Direct camera movement, subject blocking, environmental motion, and pacing together so AI video models render purposeful parallax instead of aimless drift.</p>' +
    '<div class="meta-strip">' +
    `<a class="btn btn-primary" href="${escapeAttr(categoryUrl('movements'))}">Browse all ${movementCount} camera movements</a>` +
    '<a class="btn btn-secondary" href="/mistakes/">View all prompt conflicts</a>' +
    '</div>' +
    '</header>' +
    '<section class="section" aria-labelledby="layers-heading">' +
    '<h2 id="layers-heading">The 4 layers of cinematic movement</h2>' +
    `<p class="section-lead">Build motion prompts in four deliberate layers: <code>${escapeHtml(MOVEMENT_FORMULA)}</code>.</p>` +
    `<div class="card-grid card-grid--two">${layersHtml}</div>` +
    '</section>' +
    '<section class="section" aria-labelledby="speed-heading">' +
    '<h2 id="speed-heading">Speed &amp; motivation scale</h2>' +
    '<p class="section-lead">AI video generators have no default movement speed. Pair every camera verb with an explicit tempo tied to the story beat.</p>' +
    `<div class="beat-timeline">${speedHtml}</div>` +
    '</section>' +
    '<section class="section" aria-labelledby="recipes-heading">' +
    '<h2 id="recipes-heading">4-layer movement recipes</h2>' +
    '<p class="section-lead">Copyable positive-only prompts combining camera path, subject blocking, ambient motion, and explicit pacing.</p>' +
    `<div class="shot-sequence">${recipesHtml}</div>` +
    '</section>' +
    '<section class="section" aria-labelledby="pitfalls-heading">' +
    '<h2 id="pitfalls-heading">AI movement pitfalls &amp; conflicts</h2>' +
    '<p class="section-lead">Avoid physical contradictions and overloaded camera verbs that force video models to morph or wobble.</p>' +
    `<div class="card-grid">${rulesHtml}</div>` +
    '<h3>Catalogue movement conflict rules</h3>' +
    renderMovementConflicts(siteData) +
    '</section>' +
    '<section class="section" aria-labelledby="tool-movement-heading">' +
    '<h2 id="tool-movement-heading">Per-tool movement controls</h2>' +
    '<p class="section-lead">Exact motion parameters, preset IDs, and prompt rules sourced from the pinned tool guides.</p>' +
    `<div class="card-grid">${toolCardsHtml}</div>` +
    '</section>' +
    '</div>';

  const pageDescription =
    'Master all four layers of movement in AI video clips—camera motion, subject blocking, environmental motion, and pacing—with copyable recipes and per-tool controls.';

  return renderPage({
    title: 'Movement in Cinematic Clips',
    description: pageDescription,
    canonicalPath: '/movements/',
    activeNav: 'movements',
    ogType: 'article',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'TechArticle',
        headline: 'Movement in Cinematic Clips',
        description: pageDescription,
        url: `${SITE_URL}/movements/`,
      },
    ],
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Movement Field Guide' },
    ],
    bodyHtml,
    siteData,
  });
}
