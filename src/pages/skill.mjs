import { SKILL_REPO_URL } from '../config.mjs';
import { escapeAttr, escapeHtml } from '../html.mjs';
import { renderPage } from '../layout.mjs';
import { renderCopyButton } from './technique-detail.mjs';

const SKILL_EXAMPLES = [
  {
    label: 'Create a Kling prompt interactively',
    command: '/cinema kling "a courier waiting under a train overpass in heavy rain at night"',
  },
  {
    label: 'Create a Flow prompt with ambient audio',
    command: '/cinema flow "slow orbit around a potter shaping clay by window light"',
  },
  {
    label: 'Audit an existing prompt against the rubric',
    command: '/cinema audit "cinematic 8k shot of a detective walking down a street, no camera shake"',
  },
];

/**
 * Render the /cinema Skill overview page (`/skill/`).
 * @param {import('../catalogue.mjs').SiteData} siteData
 * @returns {string}
 */
export function renderSkillPage(siteData) {
  const version = siteData?.manifest?.catalogue_version || '0.1.0';
  const entryCount = siteData?.allEntries?.length || 0;

  const examplesHtml = SKILL_EXAMPLES.map(
    (item) =>
      '<article class="card">' +
      '<div class="card-header">' +
      `<h3 class="card-title">${escapeHtml(item.label)}</h3>` +
      renderCopyButton({
        text: item.command,
        label: 'Copy command',
        copyLabel: `${item.label} command`,
      }) +
      '</div>' +
      `<pre class="prompt-code"><code>${escapeHtml(item.command)}</code></pre>` +
      '</article>'
  ).join('');

  const bodyHtml =
    '<div class="container">' +
    '<header class="page-header">' +
    '<h1>The <code>/cinema</code> Skill</h1>' +
    '<p class="page-lead">Turn plain scene ideas into structured, tool-ready cinematography prompts—built on the exact same pinned catalogue as this website.</p>' +
    '<div class="meta-strip">' +
    `<span class="badge badge-verified">Catalogue v${escapeHtml(version)}</span>` +
    `<span class="badge badge-category">${entryCount} researched entries</span>` +
    '</div>' +
    '</header>' +
    '<section class="section" aria-labelledby="what-skill-does">' +
    '<h2 id="what-skill-does">What the skill does</h2>' +
    '<div class="card-grid card-grid--two">' +
    '<article class="card">' +
    '<h3 class="card-title">Interactive intensity questions</h3>' +
    '<p class="card-desc">Detects weather, night lighting, mood, and shot count in your scene idea, then asks 3–4 quick questions (drizzle vs downpour, motivated light source, aspect ratio) before writing.</p>' +
    '</article>' +
    '<article class="card">' +
    '<h3 class="card-title">Per-tool prompt formatting</h3>' +
    '<p class="card-desc">Applies verified ordering and positive-only phrasing for Kling, Flow, Runway, or General output—including Style Bibles for multi-shot sequences.</p>' +
    '</article>' +
    '<article class="card">' +
    '<h3 class="card-title">Optional MCP generation</h3>' +
    '<p class="card-desc">When a Kling or Flow MCP connector is attached and you explicitly confirm any credit quote, generates directly; otherwise writes clean local prompt text files.</p>' +
    '</article>' +
    '<article class="card">' +
    '<h3 class="card-title">Prompt &amp; clip audit</h3>' +
    '<p class="card-desc">Scores existing prompts against the cinematography rubric, flags conflicting lighting or weather terms, and inspects extracted clip frames for drift or framing mismatches.</p>' +
    '</article>' +
    '</div>' +
    '</section>' +
    '<section class="section" aria-labelledby="usage-examples-heading">' +
    '<h2 id="usage-examples-heading">Usage examples</h2>' +
    `<div class="shot-sequence">${examplesHtml}</div>` +
    '</section>' +
    '<section class="section" aria-labelledby="repo-license-heading">' +
    '<h2 id="repo-license-heading">Source repository &amp; licences</h2>' +
    '<div class="skill-callout">' +
    '<p class="prose">Both the <code>/cinema</code> skill and this reference website are free and open. Site code is released under the <strong>MIT</strong> licence; guide prose and catalogue documentation are shared under <strong>CC BY 4.0</strong> so creators can reference and remix them with attribution.</p>' +
    '<div class="hero-actions">' +
    `<a class="btn btn-primary" href="${escapeAttr(SKILL_REPO_URL)}" target="_blank" rel="noopener noreferrer">Open cinema-skill on GitHub</a>` +
    '<a class="btn btn-secondary" href="/techniques/">Browse the web guide</a>' +
    '</div>' +
    '</div>' +
    '</section>' +
    '</div>';

  return renderPage({
    title: '/cinema Skill',
    description: 'Overview, usage examples, and open-source repository for the /cinema cinematography skill.',
    canonicalPath: '/skill/',
    activeNav: 'skill',
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: '/cinema Skill' },
    ],
    bodyHtml,
    siteData,
  });
}
