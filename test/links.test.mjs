import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildSite } from '../scripts/build.mjs';
import { checkDistLinks } from '../scripts/check-links.mjs';

function createFixtureDist({
  indexHtml = '<!DOCTYPE html><html lang="en"><head><link rel="stylesheet" href="/css/base.css"><link rel="icon" href="/assets/favicon.svg"></head><body><a href="/about/#sec-a">About</a><a href="#top">Top</a><main id="top"><img src="/assets/favicon.svg" alt="icon" width="32" height="32"></main><script type="module" src="/js/site.js"></script></body></html>',
  aboutHtml = '<!DOCTYPE html><html lang="en"><head><link rel="stylesheet" href="/css/base.css"></head><body><section id="sec-a"><a href="/">Home</a></section></body></html>',
  cname = 'cinema.swiftwf.com\n',
  omitFiles = [],
} = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cinema-links-'));
  const write = (rel, content) => {
    if (omitFiles.includes(rel)) return;
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf8');
  };

  write('CNAME', cname);
  write('.nojekyll', '');
  write('404.html', '<!DOCTYPE html><html lang="en"><body><h1>404</h1><a href="/">Home</a></body></html>');
  write('robots.txt', 'User-agent: *\nAllow: /\n');
  write('sitemap.xml', '<?xml version="1.0"?><urlset></urlset>\n');
  write('llms.txt', '# Cinema for AI Creators\n');
  write('llms-full.txt', '# Cinema for AI Creators — Full Reference\n');
  write('catalogue.json', '{"version":"0.1.0","categories":[]}\n');
  write('manifest.webmanifest', '{"name":"Cinema for AI Creators"}\n');
  write('index.html', indexHtml);
  write('about/index.html', aboutHtml);
  write('css/base.css', 'body { margin: 0; }\n');
  write('js/site.js', 'export {};\n');
  write('assets/favicon.svg', '<svg xmlns="http://www.w3.org/2000/svg"></svg>');
  return dir;
}

describe('checkDistLinks', () => {
  let builtDistDir;

  before(async () => {
    builtDistDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cinema-links-real-'));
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
      const res = checkDistLinks(dir);
      assert.equal(res.ok, true);
      assert.deepEqual(res.errors, []);
      assert.equal(res.stats.htmlFiles, 3);
      assert.ok(res.stats.checkedLinks >= 4);
      assert.ok(res.stats.checkedAnchors >= 2);
      assert.ok(res.stats.checkedAssets >= 4);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reports broken internal href pointing to a missing file', () => {
    const dir = createFixtureDist({
      indexHtml: '<!DOCTYPE html><html lang="en"><body><a href="/missing-page/">Missing</a></body></html>',
    });
    try {
      const res = checkDistLinks(dir);
      assert.equal(res.ok, false);
      assert.ok(res.errors.some((err) => err.includes('/missing-page/')));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reports broken same-page and cross-page fragment anchors', () => {
    const dir = createFixtureDist({
      indexHtml:
        '<!DOCTYPE html><html lang="en"><body><a href="#missing-local">Local</a><a href="/about/#missing-remote">Remote</a></body></html>',
    });
    try {
      const res = checkDistLinks(dir);
      assert.equal(res.ok, false);
      assert.ok(res.errors.some((err) => err.includes('#missing-local')));
      assert.ok(res.errors.some((err) => err.includes('/about/#missing-remote')));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reports broken src and stylesheet asset references', () => {
    const dir = createFixtureDist({
      indexHtml:
        '<!DOCTYPE html><html lang="en"><head><link rel="stylesheet" href="/css/missing.css"></head><body><img src="/assets/missing.webp" alt="x" width="10" height="10"><script type="module" src="/js/missing.js"></script></body></html>',
    });
    try {
      const res = checkDistLinks(dir);
      assert.equal(res.ok, false);
      assert.ok(res.errors.some((err) => err.includes('/css/missing.css')));
      assert.ok(res.errors.some((err) => err.includes('/assets/missing.webp')));
      assert.ok(res.errors.some((err) => err.includes('/js/missing.js')));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reports missing required GitHub Pages root files', () => {
    for (const missing of ['CNAME', '.nojekyll', '404.html', 'robots.txt', 'sitemap.xml', 'llms.txt', 'manifest.webmanifest']) {
      const dir = createFixtureDist({ omitFiles: [missing] });
      try {
        const res = checkDistLinks(dir);
        assert.equal(res.ok, false, `Expected failure when ${missing} is missing`);
        assert.ok(res.errors.some((err) => err.includes(missing)), `Expected error mentioning ${missing}`);
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  it('reports invalid CNAME content', () => {
    const dir = createFixtureDist({ cname: 'wrong.example.com\n' });
    try {
      const res = checkDistLinks(dir);
      assert.equal(res.ok, false);
      assert.ok(res.errors.some((err) => err.includes('CNAME')));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('passes on a freshly built site directory with zero broken links', () => {
    const res = checkDistLinks(builtDistDir);
    assert.equal(res.ok, true, `Unexpected link errors:\n${res.errors.join('\n')}`);
    assert.deepEqual(res.errors, []);
    assert.ok(res.stats.htmlFiles > 150);
  });
});
