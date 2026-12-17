import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATALOGUE_FILES, TECHNIQUE_CATEGORIES } from '../src/config.mjs';
import { loadSiteData } from '../src/catalogue.mjs';
import {
  escapeHtml,
  escapeAttr,
  techniqueUrl,
  categoryUrl,
  toolUrl,
  formatIsoDate,
  joinHtml,
} from '../src/html.mjs';
import { renderPage } from '../src/layout.mjs';
import { renderHomePage } from '../src/pages/home.mjs';
import { renderCategoryPage, renderTechniquesMasterIndex } from '../src/pages/techniques-index.mjs';
import { renderTechniquePage } from '../src/pages/technique-detail.mjs';
import { renderToolGuidePage, renderToolsIndexPage } from '../src/pages/tools.mjs';
import { renderEmotionsPage } from '../src/pages/emotions.mjs';
import { renderMistakesPage } from '../src/pages/mistakes.mjs';
import { renderMovementsGuidePage } from '../src/pages/movements.mjs';
import { renderMultiShotPage } from '../src/pages/multi-shot.mjs';
import { renderGlossaryPage } from '../src/pages/glossary.mjs';
import { renderSkillPage } from '../src/pages/skill.mjs';
import { renderNotFoundPage } from '../src/pages/not-found.mjs';
import {
  buildSearchIndex,
  renderCatalogueJson,
  renderCname,
  renderLlmsFullTxt,
  renderLlmsTxt,
  renderNojekyll,
  renderRobotsTxt,
  renderSearchIndexJson,
  renderSitemapXml,
  renderTechniqueMarkdown,
} from '../src/pages/meta-files.mjs';
import { buildSite } from '../scripts/build.mjs';
import { createPreviewServer } from '../scripts/preview.mjs';

const FIXTURE_DIR = fileURLToPath(new URL('./fixtures/valid-catalogue', import.meta.url));
const FIXTURE_MANIFEST = path.join(FIXTURE_DIR, 'catalogue-manifest.json');
const fixtureSiteData = loadSiteData({
  catalogueDir: FIXTURE_DIR,
  manifestPath: FIXTURE_MANIFEST,
});

describe('html helpers and URL builders', () => {
  it('escapes HTML special characters in text and attributes', () => {
    const raw = `<script>alert("xss" & 'test')</script>`;
    const expected = '&lt;script&gt;alert(&quot;xss&quot; &amp; &#39;test&#39;)&lt;/script&gt;';
    assert.equal(escapeHtml(raw), expected);
    assert.equal(escapeAttr(raw), expected);
    assert.equal(escapeHtml(null), '');
    assert.equal(escapeHtml(undefined), '');
    assert.equal(escapeHtml(42), '42');
  });

  it('builds root-relative category and technique URLs with trailing slashes', () => {
    assert.equal(categoryUrl('lighting'), '/techniques/lighting/');
    assert.equal(
      techniqueUrl({ category: 'lighting', id: 'light-three-point' }),
      '/techniques/lighting/light-three-point/'
    );
    assert.equal(
      techniqueUrl({ category: 'emotions', id: 'emo-tension' }),
      '/emotions/#emo-tension'
    );
    assert.equal(
      techniqueUrl({ category: 'failures', id: 'fail-faces-smear-wide' }),
      '/mistakes/#fail-faces-smear-wide'
    );
  });

  it('builds root-relative tool URLs with trailing slashes', () => {
    assert.equal(toolUrl('kling'), '/tools/kling/');
    assert.equal(toolUrl('flow'), '/tools/flow/');
    assert.equal(toolUrl('runway'), '/tools/runway/');
    assert.equal(toolUrl('general'), '/tools/');
    assert.equal(toolUrl(''), '/tools/');
  });

  it('formats ISO YYYY-MM-DD dates deterministically in UTC and rejects invalid dates', () => {
    assert.equal(formatIsoDate('2026-12-13'), '13 Dec 2026');
    assert.equal(formatIsoDate('2026-01-05'), '5 Jan 2026');
    assert.equal(formatIsoDate('2026-02-30'), '');
    assert.equal(formatIsoDate('not-a-date'), '');
    assert.equal(formatIsoDate(''), '');
  });

  it('joins non-empty HTML fragments cleanly', () => {
    assert.equal(joinHtml(['<p>', null, 'Hello', false, undefined, '</p>']), '<p>Hello</p>');
  });
});

describe('renderPage layout shell', () => {
  it('renders required document structure, meta tags, canonical link, OG tags, and local assets', () => {
    const html = renderPage({
      title: 'Lighting Techniques',
      description: 'Guide to key, fill, and motivated light setups.',
      canonicalPath: '/techniques/lighting/',
      activeNav: 'techniques',
      breadcrumbs: [
        { label: 'Home', href: '/' },
        { label: 'Techniques', href: '/techniques/' },
        { label: 'Lighting' },
      ],
      bodyHtml: '<div class="container"><h1>Lighting</h1></div>',
      siteData: fixtureSiteData,
    });

    assert.ok(html.startsWith('<!DOCTYPE html><html lang="en">'));
    assert.ok(html.includes('<meta charset="utf-8">'));
    assert.ok(html.includes('<meta name="viewport" content="width=device-width, initial-scale=1">'));
    assert.ok(html.includes('<link rel="canonical" href="https://cinema.swiftwf.com/techniques/lighting/">'));
    assert.ok(html.includes('<meta property="og:title" content="Lighting Techniques — Cinema for AI Creators">'));
    assert.ok(html.includes('<meta property="og:description" content="Guide to key, fill, and motivated light setups.">'));
    assert.ok(html.includes('<meta property="og:type" content="website">'));
    assert.ok(html.includes('<meta property="og:site_name" content="Cinema for AI Creators">'));
    assert.ok(html.includes('<meta property="og:image" content="https://cinema.swiftwf.com/assets/og-default.png">'));
    assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image">'));
    assert.ok(html.includes('<meta name="twitter:title" content="Lighting Techniques — Cinema for AI Creators">'));
    assert.ok(html.includes('<meta name="twitter:description" content="Guide to key, fill, and motivated light setups.">'));
    assert.ok(html.includes('<meta name="twitter:image" content="https://cinema.swiftwf.com/assets/og-default.png">'));
    assert.ok(html.includes('<meta name="theme-color" content="#0E0F12">'));
    assert.ok(html.includes('<link rel="icon" href="/assets/favicon.svg"'));
    assert.ok(html.includes('<link rel="icon" href="/assets/favicon-48.png" sizes="48x48" type="image/png">'));
    assert.ok(html.includes('<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png" sizes="180x180">'));
    assert.ok(html.includes('<link rel="manifest" href="/manifest.webmanifest">'));

    const ldMatches = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    assert.equal(ldMatches.length, 1);
    const breadcrumbLd = JSON.parse(ldMatches[0][1]);
    assert.equal(breadcrumbLd['@type'], 'BreadcrumbList');
    assert.equal(breadcrumbLd.itemListElement.length, 3);
    assert.equal(breadcrumbLd.itemListElement[0].item, 'https://cinema.swiftwf.com/');
    assert.equal(breadcrumbLd.itemListElement[2].item, 'https://cinema.swiftwf.com/techniques/lighting/');
    const themeScriptIdx = html.indexOf("localStorage.getItem('cinema-theme')");
    const tokensCssIdx = html.indexOf('href="/css/tokens.css"');
    assert.ok(themeScriptIdx !== -1 && tokensCssIdx !== -1 && themeScriptIdx < tokensCssIdx);
    assert.ok(html.includes('href="/css/tokens.css"'));
    assert.ok(html.includes('href="/css/base.css"'));
    assert.ok(html.includes('href="/css/components.css"'));
    assert.ok(html.includes('<script type="module" src="/js/site.js"></script>'));
  });

  it('includes skip link, main landmark, nav links, external repo link, theme toggle, and live region', () => {
    const html = renderPage({
      title: 'Tools',
      description: 'Per-tool formatting guides.',
      canonicalPath: '/tools/',
      activeNav: 'tools',
      bodyHtml: '<div class="container"><h1>Tools</h1></div>',
      siteData: fixtureSiteData,
    });

    assert.ok(html.includes('<a class="skip-link" href="#main-content">Skip to main content</a>'));
    assert.ok(html.includes('<main id="main-content" tabindex="-1"'));
    assert.ok(html.includes('class="btn btn-ghost nav-github"'));

    const baseCss = fs.readFileSync(new URL('../static/css/base.css', import.meta.url), 'utf8');
    const componentsCss = fs.readFileSync(new URL('../static/css/components.css', import.meta.url), 'utf8');
    assert.match(baseCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*transform:\s*none\s*!important/);
    assert.match(componentsCss, /\.nav-github\s*\{\s*display:\s*none;\s*\}/);
    assert.match(componentsCss, /min-width:\s*0;/);
    const hoverMatches = componentsCss.match(/:hover\b/g) || [];
    const mediaHoverMatches = componentsCss.match(/@media\s*\(hover:\s*hover\)\s*and\s*\(pointer:\s*fine\)/g) || [];
    assert.ok(hoverMatches.length > 0 && mediaHoverMatches.length > 0);

    const requiredNav = [
      ['href="/techniques/"', 'All Techniques'],
      ['href="/movements/"', 'Movement Field Guide'],
      ['href="/tools/"', 'Tools'],
      ['href="/emotions/"', 'Emotion Map'],
      ['href="/mistakes/"', 'Mistakes'],
      ['href="/multi-shot/"', 'Multi-Shot'],
      ['href="/glossary/"', 'Glossary'],
      ['href="/skill/"', '/cinema Skill'],
    ];
    for (const [href, label] of requiredNav) {
      assert.ok(html.includes(href), `Missing nav link ${href}`);
      assert.ok(html.includes(label), `Missing nav label ${label}`);
    }
    assert.ok(html.includes('class="nav-dropdown"'));
    for (const cat of TECHNIQUE_CATEGORIES) {
      assert.ok(html.includes(`href="/techniques/${cat.slug}/"`), `Missing dropdown category link ${cat.slug}`);
    }

    assert.match(html, /href="\/tools\/"[^>]*aria-current="page"/);
    assert.ok(html.includes('href="https://github.com/amir-qayyum-khan/cinema-skill"'));
    assert.match(html, /<button[^>]*type="button"[^>]*data-theme-toggle[^>]*aria-label="Light theme"[^>]*>/);
    assert.match(html, /id="copy-status"[^>]*role="status"[^>]*aria-live="polite"[^>]*class="sr-only"/);
    assert.ok(html.includes('<nav class="nav-primary" aria-label="Primary">'));
    assert.ok(html.includes('<nav aria-label="Mobile navigation"><ul class="nav-drawer-list">'));
    assert.match(baseCss, /scroll-padding-top:\s*calc\(var\(--header-height\)\s*\+\s*env\(safe-area-inset-top,\s*0px\)\s*\+\s*var\(--space-6\)\)/);
    assert.match(componentsCss, /\.nav-primary\s*\{\s*display:\s*none;\s*\}/);
    assert.equal(/\.nav-drawer\s*\{\s*position:\s*relative;/.test(componentsCss), false);
    assert.match(componentsCss, /\.nav-drawer-panel\s*\{[\s\S]*?position:\s*absolute;[\s\S]*?top:\s*100%;/);
    assert.match(componentsCss, /\.glossary-group\s*\{[\s\S]*?scroll-margin-top:\s*calc\(var\(--header-height\)\s*\+\s*env\(safe-area-inset-top,\s*0px\)\s*\+\s*5rem\);/);
  });

  it('renders breadcrumbs when provided and omits them when empty', () => {
    const withCrumbs = renderPage({
      title: 'Three-Point',
      description: 'Lighting setup.',
      canonicalPath: '/techniques/lighting/light-three-point/',
      activeNav: 'techniques',
      breadcrumbs: [
        { label: 'Home', href: '/' },
        { label: 'Lighting', href: '/techniques/lighting/' },
        { label: 'Three-Point' },
      ],
      bodyHtml: '<div class="container"><h1>Three-Point</h1></div>',
      siteData: fixtureSiteData,
    });
    assert.ok(withCrumbs.includes('aria-label="Breadcrumb"'));
    assert.ok(withCrumbs.includes('<span aria-current="page">Three-Point</span>'));

    const noCrumbs = renderPage({
      title: 'Home',
      description: 'Guide home.',
      canonicalPath: '/',
      activeNav: 'home',
      bodyHtml: '<div class="container"><h1>Home</h1></div>',
      siteData: fixtureSiteData,
    });
    assert.equal(noCrumbs.includes('aria-label="Breadcrumb"'), false);
  });

  it('renders footer with pinned catalogue version, skill repo link, MIT and CC BY 4.0 licences, and zero third-party scripts', () => {
    const html = renderPage({
      title: 'Test <Title>',
      description: 'Desc with "quotes" & <tag>',
      canonicalPath: '/',
      bodyHtml: '<div class="container"><h1>Home</h1></div>',
      siteData: fixtureSiteData,
    });

    assert.ok(html.includes('v0.1.0'));
    assert.ok(html.includes('https://github.com/amir-qayyum-khan/cinema-skill'));
    assert.ok(html.includes('MIT'));
    assert.ok(html.includes('CC BY 4.0'));

    assert.equal(html.includes('<Title>'), false);
    assert.ok(html.includes('&lt;Title&gt;'));
    assert.equal(html.includes('<tag>'), false);
    assert.ok(html.includes('&lt;tag&gt;'));

    assert.equal(/<script[^>]+src="https?:\/\//i.test(html), false);
    assert.equal(/gtag|analytics|plausible|posthog|mixpanel/i.test(html), false);
    assert.equal(/api[_-]?key|sk-[a-z0-9]{10,}/i.test(html), false);
  });

  it('supports ogImage, ogType, rawTitle, and safe JSON-LD escaping', () => {
    const html = renderPage({
      title: 'Ignored',
      rawTitle: 'Custom Full Title',
      description: 'Custom desc',
      canonicalPath: '/techniques/lighting/light-three-point/',
      ogType: 'article',
      ogImage: '/assets/examples/light-hard.webp',
      jsonLd: [{ '@context': 'https://schema.org', '@type': 'TechArticle', headline: '</script><script>xss' }],
      bodyHtml: '<div class="container"><h1>Custom</h1></div>',
      siteData: fixtureSiteData,
    });

    assert.ok(html.includes('<title>Custom Full Title</title>'));
    assert.ok(html.includes('<meta property="og:type" content="article">'));
    assert.ok(html.includes('<meta property="og:image" content="https://cinema.swiftwf.com/assets/examples/light-hard.webp">'));
    assert.ok(html.includes('<meta name="twitter:image" content="https://cinema.swiftwf.com/assets/examples/light-hard.webp">'));
    assert.equal(html.includes('</script><script>xss'), false);
    assert.ok(html.includes('\\u003c/script>'));
    const ldMatches = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    assert.equal(ldMatches.length, 1);
    assert.equal(JSON.parse(ldMatches[0][1]).headline, '</script><script>xss');
  });
});

describe('renderHomePage', () => {
  it('renders single h1, live catalogue stats, all 11 category links, guide cards, and skill callout', () => {
    const html = renderHomePage(fixtureSiteData);
    const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/g) || [];
    assert.equal(h1Matches.length, 1);
    assert.ok(h1Matches[0].includes('Stop getting default-camera AI clips'));

    // Fixture stats: 11 techniques across 11 categories, 3 tool guides, 1 conflict
    assert.match(html, /<span class="stat-value">11<\/span>\s*<span class="stat-label">Techniques/);
    assert.match(html, /<span class="stat-value">11<\/span>\s*<span class="stat-label">Categories/);
    assert.match(html, /<span class="stat-value">3<\/span>\s*<span class="stat-label">Tool guides/);
    assert.match(html, /<span class="stat-value">1<\/span>\s*<span class="stat-label">Conflict rule/);

    const categorySlugs = [
      'shot-sizes',
      'angles',
      'movements',
      'rigs',
      'lenses',
      'gear-looks',
      'lighting',
      'atmosphere',
      'time-of-day',
      'grades',
      'composition',
    ];
    for (const slug of categorySlugs) {
      assert.ok(html.includes(`href="/techniques/${slug}/"`), `Missing category link ${slug}`);
    }

    const guideLinks = [
      '/emotions/',
      '/movements/',
      '/tools/',
      '/tools/kling/',
      '/tools/flow/',
      '/tools/runway/',
      '/mistakes/',
      '/multi-shot/',
      '/glossary/',
      '/skill/',
    ];
    for (const href of guideLinks) {
      assert.ok(html.includes(`href="${href}"`), `Missing guide link ${href}`);
    }
    assert.ok(html.includes('href="https://github.com/amir-qayyum-khan/cinema-skill"'));
    assert.ok(html.includes('/cinema'));
    assert.ok(html.includes('<title>Cinema for AI Creators — AI Video Cinematography &amp; Prompt Guide</title>'));
    const ldMatches = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    assert.ok(ldMatches.some((m) => JSON.parse(m[1])['@type'] === 'WebSite'));
    assert.equal(html.includes('class="badge badge-group"'), false);
    assert.ok(html.includes('class="category-card category-card--featured"'));
    assert.ok(html.includes('class="category-count"'));
    assert.ok(html.includes('class="card-reg"'));

    const noMediaHtml = renderHomePage({ ...fixtureSiteData, mediaByEntryId: new Map() });
    assert.equal(noMediaHtml.includes('data-hero-plate'), false);
  });

  it('computes live stats dynamically from the real pinned catalogue and renders hero comparison plate', () => {
    const realSiteData = loadSiteData();
    const html = renderHomePage(realSiteData);
    assert.match(html, /<span class="stat-value">177<\/span>\s*<span class="stat-label">Techniques/);
    assert.match(html, /<span class="stat-value">11<\/span>\s*<span class="stat-label">Categories/);
    assert.match(html, /<span class="stat-value">3<\/span>\s*<span class="stat-label">Tool guides/);
    assert.match(html, /<span class="stat-value">22<\/span>\s*<span class="stat-label">Conflict rules/);

    assert.ok(html.includes('hero-inner--split'));
    assert.ok(html.includes('data-hero-plate'));
    assert.ok(html.includes('src="/assets/examples/eye-level-angle.webp"'));
    assert.ok(html.includes('src="/assets/examples/low-angle.webp"'));
    assert.match(html, /<img[^>]*eye-level-angle\.webp[^>]*width="1200"[^>]*height="676"/);
    assert.match(html, /<img[^>]*low-angle\.webp[^>]*width="1200"[^>]*height="676"/);
    assert.match(html, /<button[^>]*type="button"[^>]*data-plate-toggle[^>]*aria-pressed="false"/);
    assert.ok(html.includes('TC 00:00:01:00'));
  });

  it('enforces darkroom default, cool neutral light paper, typography wrapping, and motion rules in CSS', () => {
    const tokensCss = fs.readFileSync(new URL('../static/css/tokens.css', import.meta.url), 'utf8');
    const baseCss = fs.readFileSync(new URL('../static/css/base.css', import.meta.url), 'utf8');
    const componentsCss = fs.readFileSync(new URL('../static/css/components.css', import.meta.url), 'utf8');

    assert.ok(tokensCss.includes('--bg-ground: #0e0f12;'));
    assert.ok(tokensCss.includes('--bg-ground: #f4f5f7;'));
    assert.equal(tokensCss.includes('#f7f4ee'), false);
    assert.equal(tokensCss.includes('prefers-color-scheme: light'), false);

    assert.ok(baseCss.includes('@view-transition'));
    assert.ok(baseCss.includes('text-wrap: balance;'));
    assert.ok(baseCss.includes('text-wrap: pretty;'));
    assert.ok(baseCss.includes('scrollbar-width: thin;'));
    assert.ok(baseCss.includes('accent-color: var(--accent-text);'));
    assert.equal(baseCss.includes('0.01ms'), false);

    assert.equal(/transition\s*:\s*all\b/i.test(componentsCss), false);
    assert.equal(componentsCss.includes('prefers-color-scheme: light'), false);
    assert.ok(componentsCss.includes('hero-plate-wipe'));
    assert.match(
      componentsCss,
      /\.table-scroll\s*\{[^}]*background-attachment:\s*local,\s*local,\s*scroll,\s*scroll;/s
    );
    assert.match(
      componentsCss,
      /\.glossary-jump\s*\{[^}]*background-attachment:\s*local,\s*local,\s*scroll,\s*scroll;/s
    );
  });
});

describe('renderTechniquesMasterIndex and renderCategoryPage', () => {
  it('renders master index with filter input, category chips, all 11 categories, and every technique link', () => {
    const html = renderTechniquesMasterIndex(fixtureSiteData);
    const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/g) || [];
    assert.equal(h1Matches.length, 1);

    assert.ok(html.includes('data-filter-input'));
    assert.ok(html.includes('data-filter-count'));
    assert.ok(html.includes('data-filter-empty'));
    assert.ok(html.includes('copyable AI video prompts for Kling, Flow (Veo), and Runway'));
    const masterLd = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    assert.ok(masterLd.some((item) => item['@type'] === 'CollectionPage'));
    assert.match(html, /<button[^>]*type="button"[^>]*data-filter-chip="all"[^>]*aria-pressed="true"/);
    assert.match(html, /<button[^>]*type="button"[^>]*data-filter-clear[^>]*>/);

    for (const cat of TECHNIQUE_CATEGORIES) {
      assert.ok(html.includes(`href="/techniques/${cat.slug}/"`), `Missing category link ${cat.slug}`);
      assert.match(
        html,
        new RegExp(`<button[^>]*type="button"[^>]*data-filter-chip="${cat.slug}"[^>]*aria-pressed="false"`)
      );
      const entries = fixtureSiteData.categories.get(cat.slug) || [];
      for (const entry of entries) {
        assert.ok(
          html.includes(`href="/techniques/${cat.slug}/${entry.id}/"`),
          `Missing technique link ${entry.id}`
        );
      }
    }
  });

  it('renders category page with breadcrumbs, entry definitions, quick phrasing, and optional thumbnail', () => {
    const cloned = {
      ...fixtureSiteData,
      mediaByEntryId: new Map([
        [
          'light-three-point',
          [
            {
              id: 'plate-light-three-point',
              entry_id: 'light-three-point',
              variant_label: 'Three-point key fill rim',
              prompt_used: 'Three-point lighting studio portrait',
              file: '/assets/examples/light-three-point.webp',
              width: 1200,
              height: 675,
              alt: 'Portrait lit with three-point studio lighting',
              model: 'Nano Banana Pro',
              generated_on: '2026-12-14',
            },
          ],
        ],
      ]),
    };

    const lightingMeta = TECHNIQUE_CATEGORIES.find((c) => c.slug === 'lighting');
    const lightingEntries = cloned.categories.get('lighting') || [];
    const html = renderCategoryPage(lightingMeta, lightingEntries, cloned);

    const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/g) || [];
    assert.equal(h1Matches.length, 1);
    assert.ok(h1Matches[0].includes('Lighting'));
    assert.ok(html.includes('aria-label="Breadcrumb"'));
    assert.ok(html.includes('href="/techniques/"'));

    assert.ok(html.includes('<h2 class="technique-card-title">'));
    assert.equal(html.includes('<h3 class="technique-card-title">'), false);

    const masterHtml = renderTechniquesMasterIndex(cloned);
    assert.ok(masterHtml.includes('<h3 class="technique-card-title">'));

    const entry = lightingEntries[0];
    assert.ok(html.includes(entry.name));
    assert.ok(html.includes(entry.definition));
    assert.ok(html.includes(entry.phrasing));
    assert.ok(html.includes(`href="/techniques/lighting/${entry.id}/"`));
    assert.equal(html.includes('Open Movement Field Guide'), false);
    assert.match(
      html,
      /<img class="card-thumb"[^>]*src="\/assets\/examples\/light-three-point\.webp"[^>]*alt="Portrait lit with three-point studio lighting"[^>]*width="1200"[^>]*height="675"/
    );

    const movementsMeta = TECHNIQUE_CATEGORIES.find((c) => c.slug === 'movements');
    const movementsEntries = cloned.categories.get('movements') || [];
    const movementsHtml = renderCategoryPage(movementsMeta, movementsEntries, cloned);
    assert.ok(movementsHtml.includes('href="/movements/"'));
    assert.ok(movementsHtml.includes('Open Movement Field Guide'));
  });
});

describe('renderTechniquePage', () => {
  it('renders breadcrumbs and all 9 sections in exact reading order for atmosphere entry with conflicts and media', () => {
    const rainEntry = fixtureSiteData.byId.get('atm-rain');
    const cloned = {
      ...fixtureSiteData,
      mediaByEntryId: new Map([
        [
          'atm-rain',
          [
            {
              id: 'plate-rain-drizzle',
              entry_id: 'atm-rain',
              variant_label: 'Light drizzle',
              prompt_used: 'Light drizzle falling on wet cobblestones under warm streetlight',
              file: '/assets/examples/atm-rain-drizzle.webp',
              width: 1200,
              height: 675,
              alt: 'Wet cobblestones under light drizzle',
              model: 'Nano Banana Pro',
              generated_on: '2026-12-14',
            },
            {
              id: 'plate-rain-downpour',
              entry_id: 'atm-rain',
              variant_label: 'Heavy downpour',
              prompt_used: 'Heavy downpour hammering cobblestones with strong splash',
              file: '/assets/examples/atm-rain-downpour.webp',
              width: 1200,
              height: 675,
              alt: 'Heavy rain splashing on street',
              model: 'Nano Banana Pro',
              generated_on: '2026-12-14',
            },
          ],
        ],
      ]),
    };

    const html = renderTechniquePage(rainEntry, cloned);

    const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/g) || [];
    assert.equal(h1Matches.length, 1);
    assert.ok(h1Matches[0].includes(rainEntry.name));

    // Breadcrumbs: Home / Techniques / Atmosphere & Weather / Rain
    assert.ok(html.includes('href="/techniques/"'));
    assert.ok(html.includes('href="/techniques/atmosphere/"'));
    assert.ok(html.includes(`<span aria-current="page">${rainEntry.name}</span>`));

    // Verify reading order of sections
    const markers = [
      'id="sec-definition"',
      'id="sec-visual"',
      'id="sec-why"',
      'id="sec-intensity"',
      'id="sec-prompts"',
      'id="sec-mistakes"',
      'id="sec-conflicts"',
      'id="sec-sources"',
    ];
    let lastPos = -1;
    for (const marker of markers) {
      const idx = html.indexOf(marker);
      assert.ok(idx > lastPos, `Expected ${marker} to appear after previous section (idx=${idx}, last=${lastPos})`);
      lastPos = idx;
    }

    // Visual reference: both media figures and inline SVG diagram
    assert.ok(html.includes('<svg viewBox="0 0 640 360"'));
    assert.ok(html.includes('src="/assets/examples/atm-rain-drizzle.webp"'));
    assert.ok(html.includes('src="/assets/examples/atm-rain-downpour.webp"'));
    assert.ok(html.includes('Light drizzle falling on wet cobblestones under warm streetlight'));

    // Intensity scale
    assert.ok(html.includes('intensity-ladder'));
    for (const step of rainEntry.intensity) {
      assert.ok(html.includes(step.level));
      assert.ok(html.includes(step.phrasing));
    }

    // Per-tool tabs (General, Kling, Flow, Runway)
    assert.ok(html.includes('role="tablist"'));
    for (const tool of ['general', 'kling', 'flow', 'runway']) {
      assert.ok(html.includes(`data-tab-target="${tool}"`));
    }
    assert.match(html, /role="tab"[^>]*aria-selected="true"[^>]*tabindex="0"/);
    assert.ok(html.includes('Negative prompt'));
    assert.ok(html.includes('data-copy-label="Kling prompt"'));
    assert.ok(html.includes(`data-copy-label="${rainEntry.name} phrasing"`));

    // Conflicts with tod-golden-hour
    assert.ok(html.includes('href="/techniques/time-of-day/tod-golden-hour/"'));

    // Every <button> has explicit type="button"
    const buttons = html.match(/<button\b[^>]*>/g) || [];
    assert.ok(buttons.length > 0);
    for (const btn of buttons) {
      assert.match(btn, /type="button"/, `Button missing type="button": ${btn}`);
    }

    assert.ok(html.includes(`<title>${rainEntry.name}: AI Video Prompt Guide (Atmosphere &amp; Weather) — Cinema for AI Creators</title>`));
    assert.ok(html.includes('<meta property="og:type" content="article">'));
    assert.ok(html.includes('<meta property="og:image" content="https://cinema.swiftwf.com/assets/examples/atm-rain-drizzle.webp">'));
    const techLd = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    assert.ok(techLd.some((item) => item['@type'] === 'DefinedTerm'));
    assert.ok(techLd.some((item) => item['@type'] === 'TechArticle'));
  });

  it('omits intensity and conflicts when absent, handles empty mistakes fallback, and renders category prev/next pager', () => {
    const gearEntry = fixtureSiteData.byId.get('gear-16mm-film');
    const gearHtml = renderTechniquePage({ ...gearEntry, mistakes: [] }, fixtureSiteData);
    assert.equal(gearHtml.includes('id="sec-intensity"'), false);
    assert.equal(gearHtml.includes('id="sec-conflicts"'), false);
    assert.equal(gearHtml.includes('id="sec-visual"'), false);
    assert.ok(gearHtml.includes('id="sec-mistakes"'));

    // Test prev/next pager on real multi-entry category
    const realSiteData = loadSiteData();
    const lightingEntries = realSiteData.categories.get('lighting') || [];
    assert.ok(lightingEntries.length >= 3);
    const middleHtml = renderTechniquePage(lightingEntries[1], realSiteData);
    assert.ok(middleHtml.includes('class="pager"'));
    assert.ok(middleHtml.includes(`href="/techniques/lighting/${lightingEntries[0].id}/"`));
    assert.ok(middleHtml.includes(`href="/techniques/lighting/${lightingEntries[2].id}/"`));
  });
});

describe('renderToolsIndexPage and renderToolGuidePage', () => {
  it('renders tools index comparison table covering Kling, Flow, Runway, and General', () => {
    const realSiteData = loadSiteData();
    const html = renderToolsIndexPage(realSiteData);
    const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/g) || [];
    assert.equal(h1Matches.length, 1);

    assert.ok(html.includes('href="/tools/kling/"'));
    assert.ok(html.includes('href="/tools/flow/"'));
    assert.ok(html.includes('href="/tools/runway/"'));
    assert.ok(html.includes('Kling'));
    assert.ok(html.includes('Flow (Omni / Veo)'));
    assert.ok(html.includes('Runway'));
    assert.ok(html.includes('General'));
    assert.ok(html.includes('120 words'));
    assert.ok(html.includes('100 words'));
    assert.ok(html.includes('60 words'));
    assert.ok(html.includes('40 words'));
    assert.ok(html.includes('13 Dec 2026'));
  });

  it('renders Kling, Flow, and Runway tool guide pages from tools.json with technique-specific table', () => {
    const realSiteData = loadSiteData();

    for (const toolKey of ['kling', 'flow', 'runway']) {
      const html = renderToolGuidePage(toolKey, realSiteData);
      const spec = realSiteData.tools[toolKey];
      const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/g) || [];
      assert.equal(h1Matches.length, 1);
      assert.ok(html.includes('aria-label="Breadcrumb"'));
      assert.ok(html.includes('href="/tools/"'));

      // Prompt order formula steps
      assert.ok(html.includes('class="formula-steps"'));
      for (const step of spec.order) {
        assert.ok(html.includes(step), `Missing order step "${step}" for ${toolKey}`);
      }

      // Copyable annotated example
      assert.ok(html.includes('data-copy-text='));

      // Technical limits
      assert.ok(html.includes(`${spec.max_words} words`));
      for (const control of spec.special_controls) {
        assert.ok(html.includes(escapeHtml(control)), `Missing special control for ${toolKey}`);
      }
      for (const note of spec.notes) {
        assert.ok(html.includes(escapeHtml(note)), `Missing note for ${toolKey}`);
      }
      for (const src of spec.sources) {
        assert.ok(html.includes(`href="${escapeHtml(src.url)}"`), `Missing source url for ${toolKey}`);
      }
    }

    // Kling and Flow have entries with tool_notes in real catalogue
    const klingHtml = renderToolGuidePage('kling', realSiteData);
    const klingNoted = realSiteData.allEntries.find((e) => e.tool_notes?.kling);
    assert.ok(klingNoted);
    assert.ok(klingHtml.includes(escapeHtml(klingNoted.name)));
    assert.ok(klingHtml.includes(escapeHtml(klingNoted.tool_notes.kling)));

    // Runway has 0 entries with tool_notes in real catalogue -> clean fallback message
    const runwayHtml = renderToolGuidePage('runway', realSiteData);
    assert.ok(runwayHtml.includes('Technique-specific behaviours for Runway'));
    assert.ok(runwayHtml.includes('No individual catalogue entries currently require Runway-specific overrides'));

    assert.throws(() => renderToolGuidePage('unknown', realSiteData), /Unknown tool/);
  });
});

describe('renderEmotionsPage and renderMistakesPage', () => {
  it('renders emotions page with filter, anchors, visual phrasing, unique tab ids, mistakes, and sources', () => {
    const realSiteData = loadSiteData();
    const html = renderEmotionsPage(realSiteData);
    const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/g) || [];
    assert.equal(h1Matches.length, 1);
    assert.ok(h1Matches[0].includes('I want it to feel'));

    assert.ok(html.includes('data-filter-input'));
    assert.ok(html.includes('data-filter-empty'));

    for (const emotion of realSiteData.emotions) {
      assert.ok(html.includes(`id="${emotion.id}"`), `Missing emotion anchor ${emotion.id}`);
      assert.ok(html.includes(escapeHtml(emotion.name)));
      assert.ok(html.includes(escapeHtml(emotion.definition)));
      assert.ok(html.includes(escapeHtml(emotion.effect)));
      assert.ok(html.includes(escapeHtml(emotion.phrasing)));
      assert.ok(html.includes(`id="tab-${emotion.id}-kling"`), `Missing unique tab id for ${emotion.id}`);
    }

    // Ensure no duplicate id attributes across the entire emotions page
    const idAttrs = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(idAttrs.length, new Set(idAttrs).size, 'Duplicate id attributes found in emotions page');
  });

  it('renders mistakes page with all failure modes and filterable conflict matrix links', () => {
    const realSiteData = loadSiteData();
    const html = renderMistakesPage(realSiteData);
    const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/g) || [];
    assert.equal(h1Matches.length, 1);

    assert.ok(html.includes('data-filter-input'));

    for (const failure of realSiteData.failures) {
      assert.ok(html.includes(`id="${failure.id}"`), `Missing failure anchor ${failure.id}`);
      assert.ok(html.includes(escapeHtml(failure.name)));
      assert.ok(html.includes(escapeHtml(failure.definition)));
      assert.ok(html.includes(escapeHtml(failure.phrasing)));
      assert.ok(html.includes(`id="tab-${failure.id}-kling"`));
    }

    for (const conflict of realSiteData.conflicts) {
      const entryA = realSiteData.byId.get(conflict.a);
      const entryB = realSiteData.byId.get(conflict.b);
      assert.ok(entryA && entryB);
      assert.ok(html.includes(escapeHtml(conflict.reason)));
      assert.ok(html.includes(escapeHtml(conflict.fix)));
      assert.ok(html.includes(`href="${techniqueUrl(entryA)}"`), `Missing link for ${conflict.a}`);
      assert.ok(html.includes(`href="${techniqueUrl(entryB)}"`), `Missing link for ${conflict.b}`);
    }

    const idAttrs = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(idAttrs.length, new Set(idAttrs).size, 'Duplicate id attributes found in mistakes page');
  });
});

describe('renderMultiShotPage, renderGlossaryPage, renderSkillPage, and renderNotFoundPage', () => {
  it('renders movement field guide page with 4 layers, speed scale, 4 positive-only recipes, movement conflicts, and tool controls', () => {
    const realSiteData = loadSiteData();
    const html = renderMovementsGuidePage(realSiteData);
    const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/g) || [];
    assert.equal(h1Matches.length, 1);

    assert.ok(html.includes('<link rel="canonical" href="https://cinema.swiftwf.com/movements/">'));
    assert.match(html, /class="nav-link nav-dropdown-toggle"[^>]*data-active="true"/);
    assert.match(html, /href="\/movements\/"[^>]*aria-current="page"/);
    assert.ok(html.includes('aria-label="Breadcrumb"'));
    assert.ok(html.includes('Movement Field Guide'));

    for (const layer of ['Camera Movement', 'Subject Blocking', 'Environmental Motion', 'Pacing']) {
      assert.ok(html.includes(layer), `Missing movement layer: ${layer}`);
    }

    for (const link of [
      '/techniques/movements/',
      '/techniques/movements/dolly-in/',
      '/techniques/movements/lateral-tracking/',
      '/techniques/movements/pull-back-reveal/',
      '/techniques/movements/locked-off-static/',
    ]) {
      assert.ok(html.includes(`href="${link}"`), `Missing movement technique link: ${link}`);
    }

    for (const speed of ['Locked-off', 'Slow / Glacial', 'Steady / Measured', 'Brisk / Energetic', 'Whip / Kinetic']) {
      assert.ok(html.includes(speed), `Missing speed tier: ${speed}`);
    }

    assert.ok(html.includes('Intimate Realization'));
    assert.ok(html.includes('Kinetic Action Tracking'));
    assert.ok(html.includes('Scale &amp; Isolation Reveal'));
    assert.ok(html.includes('Controlled Tension'));

    for (const [video, poster] of [
      ['/assets/examples/movement-push-in.mp4', '/assets/examples/movement-push-in-poster.webp'],
      ['/assets/examples/movement-lateral-track.mp4', '/assets/examples/movement-lateral-track-poster.webp'],
      ['/assets/examples/movement-pull-back-reveal.mp4', '/assets/examples/movement-pull-back-reveal-poster.webp'],
      ['/assets/examples/movement-locked-off-static.mp4', '/assets/examples/movement-locked-off-static-poster.webp'],
    ]) {
      assert.ok(html.includes(`<source src="${video}" type="video/mp4">`), `Missing video source ${video}`);
      assert.ok(html.includes(`poster="${poster}"`), `Missing poster ${poster}`);
    }

    const copyTexts = [...html.matchAll(/data-copy-text="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(copyTexts.length, 4);
    for (const snippet of copyTexts) {
      assert.equal(/\bno\s+\w+|\bwithout\b|\bdo not\b|\bavoid\b|\b8k\b|\bmasterpiece\b/i.test(snippet), false, snippet);
    }

    assert.ok(html.includes('Locked-off static'));
    assert.ok(html.includes('Handheld'));
    assert.ok(html.includes('Rack focus pull'));

    assert.ok(html.includes('href="/tools/kling/"'));
    assert.ok(html.includes('href="/tools/flow/"'));
    assert.ok(html.includes('href="/tools/runway/"'));
    assert.ok(html.includes('camera_control'));
    assert.ok(html.includes('flow_techniques'));
    assert.ok(html.includes('The camera [motion] as the subject [action]'));
  });

  it('renders multi-shot page with Style Bible template, 3-shot sequence, timestamped beats, and dynamic tool capabilities', () => {
    const realSiteData = loadSiteData();
    const html = renderMultiShotPage(realSiteData);
    const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/g) || [];
    assert.equal(h1Matches.length, 1);

    assert.ok(html.includes('Style Bible'));
    assert.ok(html.includes('data-copy-text='));
    assert.ok(html.includes('Establishing Wide'));
    assert.ok(html.includes('Over-the-Shoulder Medium'));
    assert.ok(html.includes('Tight Close-Up'));
    assert.ok(html.includes('[0s-3s]'));
    assert.ok(html.includes('[3s-6s]'));
    assert.ok(html.includes('[6s-10s]'));
    assert.ok(html.includes('href="/tools/kling/"'));
    assert.ok(html.includes('href="/tools/flow/"'));
    assert.ok(html.includes('href="/tools/runway/"'));
    assert.ok(html.includes('prefer_multi_shots'));
    assert.ok(html.includes('Multi-Shot app'));

    // Ensure copied prompt snippets obey positive-only rules
    const copyTexts = [...html.matchAll(/data-copy-text="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(copyTexts.length >= 4);
    for (const snippet of copyTexts) {
      assert.equal(/\bno\s+\w+|\bwithout\b|\bdo not\b|\bavoid\b|\b8k\b|\bmasterpiece\b/i.test(snippet), false, snippet);
    }
  });

  it('renders glossary page with active-only jump links, filter input, and every catalogue entry sorted alphabetically', () => {
    const realSiteData = loadSiteData();
    const html = renderGlossaryPage(realSiteData);
    const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/g) || [];
    assert.equal(h1Matches.length, 1);

    assert.ok(html.includes('data-filter-input'));
    assert.ok(html.includes('class="glossary-jump"'));
    const glossaryLd = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    assert.ok(glossaryLd.some((item) => item['@type'] === 'DefinedTermSet'));

    // Every jump anchor must resolve to an existing group id
    const jumpTargets = [...html.matchAll(/class="glossary-letter"[^>]*href="#(letter-[^"]+)"/g)].map((m) => m[1]);
    assert.ok(jumpTargets.length > 0);
    for (const targetId of jumpTargets) {
      assert.ok(html.includes(`id="${targetId}"`), `Missing glossary group id="${targetId}"`);
    }

    // Active-only check: inactive letters like X/Z (if absent) must not appear as active jump links
    const jumpTextMatches = [...html.matchAll(/<a class="glossary-letter"[^>]*>([^<]+)<\/a>/g)].map((m) => m[1]);
    assert.ok(jumpTextMatches.includes('#'));
    assert.ok(jumpTextMatches.includes('A'));

    // Every entry across techniques, emotions, and failures is present with its exact link
    for (const entry of realSiteData.allEntries) {
      assert.ok(html.includes(`href="${techniqueUrl(entry)}"`), `Missing glossary link for ${entry.id}`);
      assert.ok(html.includes(escapeHtml(entry.definition)), `Missing definition for ${entry.id}`);
    }
  });

  it('renders skill page with /cinema CLI examples, repo link, licences, and no forbidden brand names', () => {
    const html = renderSkillPage(fixtureSiteData);
    const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/g) || [];
    assert.equal(h1Matches.length, 1);

    assert.ok(html.includes('/cinema kling'));
    assert.ok(html.includes('/cinema audit'));
    assert.ok(html.includes('href="https://github.com/amir-qayyum-khan/cinema-skill"'));
    assert.ok(html.includes('MIT'));
    assert.ok(html.includes('CC BY 4.0'));
  });

  it('renders 404 page with single h1 and links back to home, techniques, and glossary', () => {
    const html = renderNotFoundPage(fixtureSiteData);
    const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/g) || [];
    assert.equal(h1Matches.length, 1);
    assert.ok(html.includes('href="/"'));
    assert.ok(html.includes('href="/techniques/"'));
    assert.ok(html.includes('href="/glossary/"'));
  });
});

describe('meta-files, buildSite, and preview server', () => {
  it('renders CNAME, .nojekyll, robots.txt, sitemap.xml, and search-index.json', () => {
    assert.equal(renderCname(), 'cinema.swiftwf.com\n');
    assert.equal(renderNojekyll(), '');
    assert.equal(
      renderRobotsTxt(),
      'User-agent: *\nAllow: /\nSitemap: https://cinema.swiftwf.com/sitemap.xml\n'
    );

    const xml = renderSitemapXml(['/', '/techniques/', '/404.html'], '2026-12-14');
    assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
    assert.ok(xml.includes('<urlset'));
    assert.ok(xml.includes('<loc>https://cinema.swiftwf.com/</loc>'));
    assert.ok(xml.includes('<loc>https://cinema.swiftwf.com/techniques/</loc>'));
    assert.ok(xml.includes('<lastmod>2026-12-14</lastmod>'));
    assert.equal(xml.includes('/404.html'), false);

    const index = buildSearchIndex(fixtureSiteData);
    assert.equal(index.length, fixtureSiteData.allEntries.length);
    for (const item of index) {
      assert.ok(item.id && item.name && item.category && item.definition && item.url);
    }
    const parsedJson = JSON.parse(renderSearchIndexJson(fixtureSiteData));
    assert.deepEqual(parsedJson, index);

    const llmsTxt = renderLlmsTxt(fixtureSiteData);
    assert.ok(llmsTxt.startsWith('# Cinema for AI Creators\n'));
    assert.ok(llmsTxt.includes('https://cinema.swiftwf.com/techniques/'));
    assert.ok(llmsTxt.includes('https://cinema.swiftwf.com/movements/'));
    assert.ok(llmsTxt.includes('https://cinema.swiftwf.com/tools/kling/'));
    assert.ok(llmsTxt.includes('https://cinema.swiftwf.com/techniques/shot-sizes/'));
    assert.ok(llmsTxt.includes('https://cinema.swiftwf.com/llms-full.txt'));
    assert.ok(llmsTxt.includes('https://cinema.swiftwf.com/catalogue.json'));
    assert.ok(llmsTxt.includes('/techniques/<category>/<id>/index.md'));

    const llmsFull = renderLlmsFullTxt(fixtureSiteData);
    assert.ok(llmsFull.startsWith('# Cinema for AI Creators\n'));
    assert.ok(llmsFull.includes('## Tool Guides'));
    assert.ok(llmsFull.includes('## Techniques'));
    assert.ok(llmsFull.includes('## Emotions'));
    assert.ok(llmsFull.includes('## Common Mistakes & Conflicts'));
    for (const entry of fixtureSiteData.allEntries) {
      assert.ok(llmsFull.includes(entry.name));
      assert.ok(llmsFull.includes(entry.example_prompt));
    }

    const catalogue = JSON.parse(renderCatalogueJson(fixtureSiteData));
    assert.equal(catalogue.version, fixtureSiteData.manifest.catalogue_version);
    assert.equal(catalogue.site_url, 'https://cinema.swiftwf.com');
    assert.equal(catalogue.license, 'CC BY 4.0');
    assert.equal(catalogue.categories.length, TECHNIQUE_CATEGORIES.length);
    const lightingCat = catalogue.categories.find((c) => c.slug === 'lighting');
    assert.ok(lightingCat);
    assert.ok(lightingCat.entries.length >= 1);
    assert.equal(
      lightingCat.entries[0].url,
      `https://cinema.swiftwf.com${techniqueUrl(lightingCat.entries[0])}`
    );
    assert.equal(
      lightingCat.entries[0].markdown_url,
      `https://cinema.swiftwf.com${techniqueUrl(lightingCat.entries[0])}index.md`
    );
    assert.equal(catalogue.emotions.length, fixtureSiteData.emotions.length);
    assert.equal(catalogue.failures.length, fixtureSiteData.failures.length);
    assert.equal(catalogue.conflicts.length, fixtureSiteData.conflicts.length);
    assert.ok(catalogue.tools.kling && catalogue.tools.flow && catalogue.tools.runway);

    const sampleEntry = fixtureSiteData.byId.get('light-three-point');
    const md = renderTechniqueMarkdown(sampleEntry, fixtureSiteData);
    assert.ok(md.startsWith(`# ${sampleEntry.name}\n`));
    assert.ok(md.includes(`https://cinema.swiftwf.com${techniqueUrl(sampleEntry)}`));
    assert.ok(md.includes('## Definition'));
    assert.ok(md.includes(sampleEntry.definition));
    assert.ok(md.includes('## Prompt Phrasing'));
    assert.ok(md.includes(sampleEntry.phrasing));
    assert.ok(md.includes('## Example Prompt'));
    assert.ok(md.includes(sampleEntry.example_prompt));
    assert.ok(md.includes('## Common Mistakes'));
  });

  it('aborts buildSite when catalogue drift check fails', async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cinema-build-drift-'));
    try {
      const distDir = path.join(tmpRoot, 'dist');
      const fakeSkillDir = path.join(tmpRoot, 'skill');
      fs.mkdirSync(path.join(fakeSkillDir, 'catalogue'), { recursive: true });
      fs.writeFileSync(path.join(fakeSkillDir, 'package.json'), JSON.stringify({ name: 'cinema-skill', version: '0.2.0' }));

      await assert.rejects(
        () =>
          buildSite({
            distDir,
            catalogueDir: FIXTURE_DIR,
            manifestPath: FIXTURE_MANIFEST,
            sourceSkillDir: fakeSkillDir,
            strictSource: true,
          }),
        /Catalogue drift check failed/
      );
      assert.equal(fs.existsSync(path.join(distDir, 'index.html')), false);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it('builds complete static site from fixture and serves it over local preview HTTP server', async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cinema-build-ok-'));
    let server;
    try {
      const distDir = path.join(tmpRoot, 'dist');
      const manifestPath = path.join(tmpRoot, 'catalogue-manifest.json');
      const files = {};
      for (const filename of CATALOGUE_FILES) {
        files[filename] = crypto
          .createHash('sha256')
          .update(fs.readFileSync(path.join(FIXTURE_DIR, filename)))
          .digest('hex');
      }
      fs.writeFileSync(
        manifestPath,
        JSON.stringify({
          skill_package_name: 'cinema-skill',
          catalogue_version: '0.1.0',
          synced_at: '2026-12-13T00:00:00.000Z',
          source_hint: '../cenima-skill',
          file_count: CATALOGUE_FILES.length,
          entry_count: 13,
          files,
        })
      );

      const mediaManifestPath = path.join(tmpRoot, 'media-manifest.json');
      fs.writeFileSync(mediaManifestPath, JSON.stringify({ version: 1, items: [] }));

      const summary = await buildSite({
        distDir,
        catalogueDir: FIXTURE_DIR,
        manifestPath,
        mediaManifestPath,
        sourceSkillDir: path.join(tmpRoot, 'absent-skill'),
        strictSource: false,
      });

      assert.ok(summary.pageCount >= 28);
      assert.equal(fs.readFileSync(path.join(distDir, 'CNAME'), 'utf8'), 'cinema.swiftwf.com\n');
      assert.equal(fs.readFileSync(path.join(distDir, '.nojekyll'), 'utf8'), '');
      assert.ok(fs.existsSync(path.join(distDir, 'robots.txt')));
      assert.ok(fs.existsSync(path.join(distDir, 'sitemap.xml')));
      assert.ok(fs.existsSync(path.join(distDir, 'llms.txt')));
      assert.ok(fs.existsSync(path.join(distDir, 'llms-full.txt')));
      assert.ok(fs.existsSync(path.join(distDir, 'catalogue.json')));
      assert.ok(fs.existsSync(path.join(distDir, 'manifest.webmanifest')));
      assert.ok(fs.existsSync(path.join(distDir, 'search-index.json')));
      assert.ok(fs.existsSync(path.join(distDir, 'assets/og-default.png')));
      assert.ok(fs.existsSync(path.join(distDir, 'assets/favicon-48.png')));
      assert.ok(fs.existsSync(path.join(distDir, 'assets/apple-touch-icon.png')));
      assert.ok(fs.existsSync(path.join(distDir, 'assets/icon-192.png')));
      assert.ok(fs.existsSync(path.join(distDir, 'assets/icon-512.png')));
      assert.ok(fs.existsSync(path.join(distDir, '404.html')));
      assert.ok(fs.existsSync(path.join(distDir, 'index.html')));
      assert.ok(fs.existsSync(path.join(distDir, 'techniques/index.html')));
      assert.ok(fs.existsSync(path.join(distDir, 'techniques/lighting/index.html')));
      assert.ok(fs.existsSync(path.join(distDir, 'techniques/lighting/light-three-point/index.html')));
      assert.ok(fs.existsSync(path.join(distDir, 'techniques/lighting/light-three-point/index.md')));
      assert.ok(fs.existsSync(path.join(distDir, 'tools/index.html')));
      assert.ok(fs.existsSync(path.join(distDir, 'tools/kling/index.html')));
      assert.ok(fs.existsSync(path.join(distDir, 'tools/flow/index.html')));
      assert.ok(fs.existsSync(path.join(distDir, 'tools/runway/index.html')));
      assert.ok(fs.existsSync(path.join(distDir, 'emotions/index.html')));
      assert.ok(fs.existsSync(path.join(distDir, 'movements/index.html')));
      assert.ok(fs.existsSync(path.join(distDir, 'mistakes/index.html')));
      assert.ok(fs.existsSync(path.join(distDir, 'multi-shot/index.html')));
      assert.ok(fs.readFileSync(path.join(distDir, 'sitemap.xml'), 'utf8').includes('https://cinema.swiftwf.com/movements/'));
      assert.ok(fs.existsSync(path.join(distDir, 'glossary/index.html')));
      assert.ok(fs.existsSync(path.join(distDir, 'skill/index.html')));
      assert.ok(fs.existsSync(path.join(distDir, 'css/tokens.css')));
      assert.ok(fs.existsSync(path.join(distDir, 'js/site.js')));
      assert.ok(fs.statSync(path.join(distDir, 'js/site.js')).size < 4096);
      assert.ok(fs.existsSync(path.join(distDir, 'assets/favicon.svg')));

      server = createPreviewServer({ distDir });
      await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
      const address = server.address();
      const baseUrl = `http://127.0.0.1:${address.port}`;

      const homeRes = await fetch(`${baseUrl}/`);
      assert.equal(homeRes.status, 200);
      assert.match(homeRes.headers.get('content-type') || '', /text\/html/);
      assert.ok((await homeRes.text()).includes('Stop getting default-camera AI clips'));

      const cssRes = await fetch(`${baseUrl}/css/tokens.css`);
      assert.equal(cssRes.status, 200);
      assert.match(cssRes.headers.get('content-type') || '', /text\/css/);

      const jsonRes = await fetch(`${baseUrl}/search-index.json`);
      assert.equal(jsonRes.status, 200);
      assert.match(jsonRes.headers.get('content-type') || '', /application\/json/);

      const catJsonRes = await fetch(`${baseUrl}/catalogue.json`);
      assert.equal(catJsonRes.status, 200);
      assert.match(catJsonRes.headers.get('content-type') || '', /application\/json/);

      const mdRes = await fetch(`${baseUrl}/techniques/lighting/light-three-point/index.md`);
      assert.equal(mdRes.status, 200);
      assert.match(mdRes.headers.get('content-type') || '', /text\/markdown/);
      assert.ok((await mdRes.text()).startsWith('# '));

      const missingRes = await fetch(`${baseUrl}/does-not-exist/`);
      assert.equal(missingRes.status, 404);
      assert.match(missingRes.headers.get('content-type') || '', /text\/html/);
      assert.ok((await missingRes.text()).includes('Page not found'));

      const traversalRes = await fetch(`${baseUrl}/..%2Fpackage.json`);
      assert.ok(traversalRes.status === 403 || traversalRes.status === 404);
    } finally {
      if (server) {
        await new Promise((resolve) => server.close(resolve));
      }
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
