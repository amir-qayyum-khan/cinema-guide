import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildSite } from '../scripts/build.mjs';
import { checkDistA11y } from '../scripts/check-a11y.mjs';

const VALID_HTML =
  '<!DOCTYPE html><html lang="en">' +
  '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
  '<title>Valid Page</title><link rel="stylesheet" href="/css/base.css"></head>' +
  '<body><a class="skip-link" href="#main-content">Skip to main content</a>' +
  '<main id="main-content" tabindex="-1"><h1>Heading</h1>' +
  '<img src="/assets/plate.webp" alt="Wide shot" width="1200" height="675">' +
  '<svg role="img" aria-labelledby="svg-title"><title id="svg-title">Diagram</title></svg>' +
  '<button type="button" aria-label="Toggle theme">Theme</button>' +
  '</main><script type="module" src="/js/site.js"></script></body></html>';

function createFixtureDist({
  html = VALID_HTML,
  css = 'body { color: #fff; }\n/* comment with { brace } */\n.a::before { content: "}"; }\n',
  js = 'export const ok = true;\n',
} = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cinema-a11y-'));
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'js'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
  fs.writeFileSync(path.join(dir, 'css', 'base.css'), css, 'utf8');
  fs.writeFileSync(path.join(dir, 'js', 'site.js'), js, 'utf8');
  return dir;
}

describe('checkDistA11y', () => {
  let builtDistDir;

  before(async () => {
    builtDistDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cinema-a11y-real-'));
    await buildSite({
      distDir: builtDistDir,
      sourceSkillDir: path.join(builtDistDir, '__absent_skill__'),
      strictSource: false,
    });
  });

  after(() => {
    if (builtDistDir) {
      fs.rmSync(builtDistDir, { recursive: true, force: true });
    }
  });

  it('passes on a valid fixture dist directory', () => {
    const dir = createFixtureDist();
    try {
      const res = checkDistA11y(dir);
      assert.equal(res.ok, true);
      assert.deepEqual(res.errors, []);
      assert.equal(res.stats.htmlFiles, 1);
      assert.equal(res.stats.cssFiles, 1);
      assert.equal(res.stats.jsFiles, 1);
      assert.equal(res.stats.checkedImages, 1);
      assert.equal(res.stats.checkedSvgs, 1);
      assert.equal(res.stats.checkedButtons, 1);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reports missing lang, viewport, title, skip link, main landmark, and invalid h1 count', () => {
    const brokenHtml =
      '<!DOCTYPE html><html><head><title>   </title></head>' +
      '<body><main><h1>First</h1><h1>Second</h1></main></body></html>';
    const dir = createFixtureDist({ html: brokenHtml });
    try {
      const res = checkDistA11y(dir);
      assert.equal(res.ok, false);
      assert.ok(res.errors.some((e) => e.includes('lang="en"')));
      assert.ok(res.errors.some((e) => e.includes('viewport')));
      assert.ok(res.errors.some((e) => e.includes('<title>')));
      assert.ok(res.errors.some((e) => e.includes('skip link')));
      assert.ok(res.errors.some((e) => e.includes('main id="main-content"')));
      assert.ok(res.errors.some((e) => e.includes('<h1>')));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reports images missing non-empty alt or numeric width and height', () => {
    const badImgHtml = VALID_HTML.replace(
      '<img src="/assets/plate.webp" alt="Wide shot" width="1200" height="675">',
      '<img src="/assets/plate.webp" alt="" width="auto">'
    );
    const dir = createFixtureDist({ html: badImgHtml });
    try {
      const res = checkDistA11y(dir);
      assert.equal(res.ok, false);
      assert.ok(res.errors.some((e) => e.includes('alt')));
      assert.ok(res.errors.some((e) => e.includes('width')));
      assert.ok(res.errors.some((e) => e.includes('height')));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reports inline SVG with role="img" missing title or aria-labelledby', () => {
    const badSvgHtml = VALID_HTML.replace(
      '<svg role="img" aria-labelledby="svg-title"><title id="svg-title">Diagram</title></svg>',
      '<svg role="img"><rect width="10" height="10"/></svg>'
    );
    const dir = createFixtureDist({ html: badSvgHtml });
    try {
      const res = checkDistA11y(dir);
      assert.equal(res.ok, false);
      assert.ok(res.errors.some((e) => e.includes('aria-labelledby')));
      assert.ok(res.errors.some((e) => e.includes('<title>')));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reports buttons missing explicit type or accessible name', () => {
    const badBtnHtml = VALID_HTML.replace(
      '<button type="button" aria-label="Toggle theme">Theme</button>',
      '<button><span aria-hidden="true">X</span></button>'
    );
    const dir = createFixtureDist({ html: badBtnHtml });
    try {
      const res = checkDistA11y(dir);
      assert.equal(res.ok, false);
      assert.ok(res.errors.some((e) => e.includes('type=')));
      assert.ok(res.errors.some((e) => e.includes('accessible name')));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reports static security violations in HTML and JS files', () => {
    const badSecHtml = VALID_HTML.replace(
      '</body>',
      '<script src="https://cdn.example.com/tracker.js"></script></body>'
    );
    const badSecJs = 'const k = "AIzaSyD123456789012345678901234567890123"; fetch("https://api.example.com/x");\n';
    const dir = createFixtureDist({ html: badSecHtml, js: badSecJs });
    try {
      const res = checkDistA11y(dir);
      assert.equal(res.ok, false);
      assert.ok(res.errors.some((e) => e.includes('external <script')));
      assert.ok(res.errors.some((e) => e.includes('API key')));
      assert.ok(res.errors.some((e) => e.includes('fetch(')));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reports unbalanced braces in CSS files', () => {
    const dir = createFixtureDist({ css: 'body { color: red;\n' });
    try {
      const res = checkDistA11y(dir);
      assert.equal(res.ok, false);
      assert.ok(res.errors.some((e) => e.includes('unbalanced braces')));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reports skipped heading levels such as h1 followed directly by h3', () => {
    const skippedHtml = VALID_HTML.replace('<h1>Heading</h1>', '<h1>Heading</h1><h3>Skipped</h3>');
    const dir = createFixtureDist({ html: skippedHtml });
    try {
      const res = checkDistA11y(dir);
      assert.equal(res.ok, false);
      assert.ok(res.errors.some((e) => /heading level/i.test(e)));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('passes across every file in a freshly built site directory', () => {
    const res = checkDistA11y(builtDistDir);
    assert.equal(res.ok, true, `Unexpected a11y/security errors:\n${res.errors.join('\n')}`);
    assert.deepEqual(res.errors, []);
    assert.ok(res.stats.htmlFiles > 150);
    assert.ok(res.stats.cssFiles >= 3);
    assert.ok(res.stats.jsFiles >= 1);
  });
});
