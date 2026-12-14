import { SITE_TITLE, SITE_URL, SKILL_REPO_URL, TECHNIQUE_CATEGORIES } from '../config.mjs';
import { categoryUrl, escapeAttr, escapeHtml, toolUrl } from '../html.mjs';
import { renderPage } from '../layout.mjs';

function pluralize(count, singular, plural) {
  return count === 1 ? singular : plural;
}

function renderHeroPlate(siteData) {
  const beforePlate = siteData.mediaByEntryId?.get('eye-level-angle')?.[0] || null;
  const afterPlate = siteData.mediaByEntryId?.get('low-angle')?.[0] || null;
  if (!beforePlate || !afterPlate) {
    return '';
  }

  return (
    '<figure class="hero-plate" data-hero-plate>' +
    '<div class="hero-plate-stage">' +
    `<img class="hero-plate-img hero-plate-img--before" src="${escapeAttr(beforePlate.file)}" alt="${escapeAttr(beforePlate.alt)}" width="${escapeAttr(beforePlate.width)}" height="${escapeAttr(beforePlate.height)}" fetchpriority="high" decoding="async">` +
    `<img class="hero-plate-img hero-plate-img--after" src="${escapeAttr(afterPlate.file)}" alt="${escapeAttr(afterPlate.alt)}" width="${escapeAttr(afterPlate.width)}" height="${escapeAttr(afterPlate.height)}" fetchpriority="high" decoding="async">` +
    '<span class="hero-plate-marks" aria-hidden="true"></span>' +
    '<div class="hero-plate-hud" aria-hidden="true">' +
    '<span class="hero-plate-tc">TC 00:00:01:00</span>' +
    '<span class="hero-plate-state" data-plate-hud>Directed · Low angle</span>' +
    '</div>' +
    '</div>' +
    '<figcaption class="hero-plate-caption">' +
    '<span class="hero-plate-meta">Default: <a href="/techniques/angles/eye-level-angle/">Eye level</a> &rarr; Directed: <a href="/techniques/angles/low-angle/">Low angle</a></span>' +
    '<button type="button" class="hero-plate-toggle" data-plate-toggle aria-pressed="false">Compare default</button>' +
    '</figcaption>' +
    '</figure>'
  );
}

/**
 * Render the home page (`/`).
 * @param {import('../catalogue.mjs').SiteData} siteData
 * @returns {string}
 */
export function renderHomePage(siteData) {
  const totalTechniques = [...siteData.categories.values()].reduce((sum, list) => sum + list.length, 0);
  const categoryCount = TECHNIQUE_CATEGORIES.length;
  const toolGuideCount = Object.keys(siteData.tools || {}).filter((key) => key !== 'general').length;
  const conflictCount = Array.isArray(siteData.conflicts) ? siteData.conflicts.length : 0;

  const categoryCards = TECHNIQUE_CATEGORIES.map((cat) => {
    const count = siteData.categories.get(cat.slug)?.length || 0;
    return (
      `<a class="category-card" href="${escapeAttr(categoryUrl(cat.slug))}">` +
      '<div class="card-header">' +
      `<span class="badge badge-group">${escapeHtml(cat.group)}</span>` +
      `<span class="badge">${count} ${count === 1 ? 'entry' : 'entries'}</span>` +
      '</div>' +
      `<h3 class="card-title">${escapeHtml(cat.title)}</h3>` +
      `<p class="card-desc">${escapeHtml(cat.description)}</p>` +
      '</a>'
    );
  }).join('');

  const heroPlateHtml = renderHeroPlate(siteData);
  const heroInnerClass = heroPlateHtml ? 'container hero-inner hero-inner--split' : 'container hero-inner';

  const bodyHtml =
    '<section class="hero">' +
    `<div class="${heroInnerClass}">` +
    '<div class="hero-copy">' +
    '<div>' +
    '<h1 class="hero-title">Stop getting default-camera AI clips</h1>' +
    '<p class="hero-lead">Learn real cinematography vocabulary for AI video—shot sizes, camera angles, movement, lenses, lighting, and weather—and see exactly how Kling, Flow, and Runway want them phrased.</p>' +
    '</div>' +
    '<div class="hero-actions">' +
    '<a class="btn btn-primary" href="/techniques/">Browse all techniques</a>' +
    '<a class="btn btn-secondary" href="/tools/">Compare AI tool guides</a>' +
    '</div>' +
    '<ul class="hero-stats" aria-label="Catalogue coverage">' +
    `<li class="hero-stat"><span class="stat-value">${totalTechniques}</span> <span class="stat-label">${pluralize(totalTechniques, 'Technique', 'Techniques')}</span></li>` +
    `<li class="hero-stat"><span class="stat-value">${categoryCount}</span> <span class="stat-label">${pluralize(categoryCount, 'Category', 'Categories')}</span></li>` +
    `<li class="hero-stat"><span class="stat-value">${toolGuideCount}</span> <span class="stat-label">${pluralize(toolGuideCount, 'Tool guide', 'Tool guides')}</span></li>` +
    `<li class="hero-stat"><span class="stat-value">${conflictCount}</span> <span class="stat-label">${pluralize(conflictCount, 'Conflict rule', 'Conflict rules')}</span></li>` +
    '</ul>' +
    '</div>' +
    heroPlateHtml +
    '</div>' +
    '</section>' +
    '<section class="section" aria-labelledby="categories-heading">' +
    '<div class="container">' +
    '<div class="section-header">' +
    '<h2 id="categories-heading">Cinematography categories</h2>' +
    '<a class="btn btn-ghost" href="/techniques/">Master filter index</a>' +
    '</div>' +
    '<p class="section-lead">Every prompt axis in one place—decide framing, elevation, movement, optics, light, atmosphere, and grade intentionally instead of leaving the model on autopilot.</p>' +
    `<div class="category-grid">${categoryCards}</div>` +
    '</div>' +
    '</section>' +
    '<section class="section" aria-labelledby="guides-heading">' +
    '<div class="container">' +
    '<div class="section-header">' +
    '<h2 id="guides-heading">Workflows &amp; field guides</h2>' +
    '</div>' +
    '<div class="card-grid">' +
    '<article class="card">' +
    '<div class="card-header"><span class="badge badge-category">Feelings</span></div>' +
    '<h3 class="card-title"><a class="card-link" href="/emotions/">Emotion Map</a></h3>' +
    '<p class="card-desc">Start from the feeling you want—tension, awe, intimacy, or dread—and pull the exact camera, light, and colour language that creates it.</p>' +
    '<a class="btn btn-ghost" href="/emotions/">Open Emotion Map</a>' +
    '</article>' +
    '<article class="card">' +
    '<div class="card-header"><span class="badge badge-tool">Targets</span></div>' +
    '<h3 class="card-title"><a class="card-link" href="/tools/">Per-Tool Guides</a></h3>' +
    '<p class="card-desc">Prompt order, word limits, negative-prompt rules, and special controls sourced and dated for each platform.</p>' +
    '<div class="meta-strip">' +
    `<a class="badge badge-tool" href="${escapeAttr(toolUrl('kling'))}">Kling</a>` +
    `<a class="badge badge-tool" href="${escapeAttr(toolUrl('flow'))}">Flow</a>` +
    `<a class="badge badge-tool" href="${escapeAttr(toolUrl('runway'))}">Runway</a>` +
    '</div>' +
    '</article>' +
    '<article class="card">' +
    '<div class="card-header"><span class="badge badge-conflict">Pitfalls</span></div>' +
    '<h3 class="card-title"><a class="card-link" href="/mistakes/">Common AI Mistakes</a></h3>' +
    '<p class="card-desc">Known model failure modes—smeared wide-shot faces, glitched hands, warped text—plus conflicting prompt combinations and fixes.</p>' +
    '<a class="btn btn-ghost" href="/mistakes/">View mistakes &amp; conflicts</a>' +
    '</article>' +
    '<article class="card">' +
    '<div class="card-header"><span class="badge badge-verified">Continuity</span></div>' +
    '<h3 class="card-title"><a class="card-link" href="/multi-shot/">Multi-Shot Consistency</a></h3>' +
    '<p class="card-desc">Keep characters, lighting, and lens look locked across cuts using a repeatable Style Bible and timestamped beats.</p>' +
    '<a class="btn btn-ghost" href="/multi-shot/">Read Style Bible guide</a>' +
    '</article>' +
    '<article class="card">' +
    '<div class="card-header"><span class="badge">Reference</span></div>' +
    '<h3 class="card-title"><a class="card-link" href="/glossary/">A–Z Glossary</a></h3>' +
    '<p class="card-desc">Quick alphabetical index of every technique, emotion, and failure mode in the pinned catalogue.</p>' +
    '<a class="btn btn-ghost" href="/glossary/">Open Glossary</a>' +
    '</article>' +
    '</div>' +
    '</div>' +
    '</section>' +
    '<section class="section" aria-labelledby="skill-heading">' +
    '<div class="container">' +
    '<div class="skill-callout">' +
    '<span class="badge badge-category">CLI &amp; Agent Skill</span>' +
    '<h2 id="skill-heading">Turn scene ideas into tailored prompts with the <code>/cinema</code> skill</h2>' +
    '<p class="prose">This guide and the <code>/cinema</code> skill share one pinned catalogue so vocabulary never drifts. Run <code>/cinema</code> in your coding or prompt environment to answer targeted intensity questions, audit prompts or clips, and format for Kling, Flow, or Runway.</p>' +
    '<div class="hero-actions">' +
    '<a class="btn btn-primary" href="/skill/">Explore the /cinema skill</a>' +
    `<a class="btn btn-secondary" href="${escapeAttr(SKILL_REPO_URL)}" target="_blank" rel="noopener noreferrer">View cinema-skill on GitHub</a>` +
    '</div>' +
    '</div>' +
    '</div>' +
    '</section>';

  const homeDescription =
    'Editorial cinematography reference for AI video creators covering shot sizes, angles, movements, lenses, lighting, weather intensity, and per-tool prompt guides.';

  return renderPage({
    title: '',
    rawTitle: `${SITE_TITLE} — AI Video Cinematography & Prompt Guide`,
    description: homeDescription,
    canonicalPath: '/',
    activeNav: 'home',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: SITE_TITLE,
        url: `${SITE_URL}/`,
        description: homeDescription,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${SITE_URL}/techniques/?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ],
    bodyHtml,
    siteData,
  });
}
