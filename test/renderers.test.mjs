import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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
    assert.ok(html.includes('<link rel="icon" href="/assets/favicon.svg"'));
    assert.ok(html.includes('href="/css/tokens.css"'));
    assert.ok(html.includes('href="/css/base.css"'));
    assert.ok(html.includes('href="/css/components.css"'));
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
    assert.ok(html.includes('<main id="main-content"'));

    const requiredNav = [
      ['href="/techniques/"', 'Techniques'],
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

    assert.match(html, /href="\/tools\/"[^>]*aria-current="page"/);
    assert.ok(html.includes('href="https://github.com/swiftwf/cinema-skill"'));
    assert.match(html, /<button[^>]*type="button"[^>]*data-theme-toggle[^>]*>/);
    assert.match(html, /id="copy-status"[^>]*role="status"[^>]*aria-live="polite"[^>]*class="sr-only"/);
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
    assert.ok(html.includes('https://github.com/swiftwf/cinema-skill'));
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
});
