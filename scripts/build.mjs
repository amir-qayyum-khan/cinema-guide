import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checkCatalogueDrift } from './check-catalogue-drift.mjs';
import { loadSiteData, validateMediaManifest } from '../src/catalogue.mjs';
import { DEFAULT_SKILL_DIR, TECHNIQUE_CATEGORIES } from '../src/config.mjs';
import { categoryUrl, techniqueUrl } from '../src/html.mjs';
import { renderEmotionsPage } from '../src/pages/emotions.mjs';
import { renderGlossaryPage } from '../src/pages/glossary.mjs';
import { renderHomePage } from '../src/pages/home.mjs';
import {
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
import { renderMistakesPage } from '../src/pages/mistakes.mjs';
import { renderMovementsGuidePage } from '../src/pages/movements.mjs';
import { renderMultiShotPage } from '../src/pages/multi-shot.mjs';
import { renderNotFoundPage } from '../src/pages/not-found.mjs';
import { renderSkillPage } from '../src/pages/skill.mjs';
import { renderTechniquePage } from '../src/pages/technique-detail.mjs';
import { renderCategoryPage, renderTechniquesMasterIndex } from '../src/pages/techniques-index.mjs';
import { renderToolGuidePage, renderToolsIndexPage } from '../src/pages/tools.mjs';

const REPO_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

function writeRouteHtml(distDir, routePath, html) {
  const clean = routePath.replace(/^\/+/, '').replace(/\/+$/, '');
  const outPath = clean === '' ? path.join(distDir, 'index.html') : path.join(distDir, clean, 'index.html');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html, 'utf8');
}

function parseCliArgs(argv) {
  let sourceSkillDir = process.env.CINEMA_SKILL_DIR || '';
  let strictSource = false;
  let distDir = '';

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--strict-source') {
      strictSource = true;
    } else if (arg === '--source' && argv[i + 1]) {
      sourceSkillDir = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--source=')) {
      sourceSkillDir = arg.slice('--source='.length);
    } else if (arg === '--dist' && argv[i + 1]) {
      distDir = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--dist=')) {
      distDir = arg.slice('--dist='.length);
    }
  }

  return {
    sourceSkillDir: sourceSkillDir
      ? path.resolve(process.cwd(), sourceSkillDir)
      : path.resolve(REPO_ROOT, DEFAULT_SKILL_DIR),
    strictSource,
    distDir: distDir ? path.resolve(process.cwd(), distDir) : path.join(REPO_ROOT, 'dist'),
  };
}

/**
 * Run catalogue drift gate, render every static HTML page and meta file, and copy static assets.
 * @param {{
 *   distDir?: string,
 *   catalogueDir?: string,
 *   manifestPath?: string,
 *   mediaManifestPath?: string,
 *   overridesPath?: string,
 *   staticDir?: string,
 *   sourceSkillDir?: string,
 *   strictSource?: boolean,
 *   minEntries?: number
 * }} [options]
 * @returns {Promise<{ pageCount: number, techniqueCount: number, version: string, elapsedMs: number, warnings: string[] }>}
 */
export async function buildSite({
  distDir = path.join(REPO_ROOT, 'dist'),
  catalogueDir = path.join(REPO_ROOT, 'data/catalogue'),
  manifestPath = path.join(REPO_ROOT, 'data/catalogue-manifest.json'),
  mediaManifestPath = path.join(REPO_ROOT, 'data/media-manifest.json'),
  overridesPath = path.join(REPO_ROOT, 'data/prompt-overrides.json'),
  staticDir = path.join(REPO_ROOT, 'static'),
  sourceSkillDir = process.env.CINEMA_SKILL_DIR
    ? path.resolve(process.cwd(), process.env.CINEMA_SKILL_DIR)
    : path.resolve(REPO_ROOT, DEFAULT_SKILL_DIR),
  strictSource = false,
  minEntries = 0,
} = {}) {
  const startedAt = Date.now();

  const drift = await checkCatalogueDrift({
    pinnedDir: catalogueDir,
    manifestPath,
    sourceSkillDir,
    strictSource,
    minEntries,
  });
  if (!drift.ok) {
    throw new Error(`Catalogue drift check failed:\n${drift.errors.join('\n')}`);
  }

  const siteData = loadSiteData({
    catalogueDir,
    manifestPath,
    mediaManifestPath,
    overridesPath,
    minEntries,
  });

  if (fs.existsSync(mediaManifestPath)) {
    let mediaManifest;
    try {
      mediaManifest = JSON.parse(fs.readFileSync(mediaManifestPath, 'utf8'));
    } catch (err) {
      throw new Error(`Invalid media manifest JSON (${mediaManifestPath}): ${err.message}`);
    }
    const mediaValidation = validateMediaManifest(mediaManifest, siteData.byId, staticDir);
    if (!mediaValidation.ok) {
      throw new Error(`Invalid media manifest:\n${mediaValidation.errors.join('\n')}`);
    }
  }

  fs.rmSync(distDir, { recursive: true, force: true });
  fs.mkdirSync(distDir, { recursive: true });

  /** @type {string[]} */
  const sitemapRoutes = [];
  let pageCount = 0;
  let techniqueCount = 0;

  const emit = (route, html) => {
    writeRouteHtml(distDir, route, html);
    sitemapRoutes.push(route);
    pageCount += 1;
  };

  emit('/', renderHomePage(siteData));
  emit('/techniques/', renderTechniquesMasterIndex(siteData));

  for (const categoryMeta of TECHNIQUE_CATEGORIES) {
    const entries = siteData.categories.get(categoryMeta.slug) || [];
    emit(categoryUrl(categoryMeta.slug), renderCategoryPage(categoryMeta, entries, siteData));
    for (const entry of entries) {
      emit(techniqueUrl(entry), renderTechniquePage(entry, siteData));
      fs.writeFileSync(
        path.join(distDir, 'techniques', entry.category, entry.id, 'index.md'),
        renderTechniqueMarkdown(entry, siteData),
        'utf8'
      );
      techniqueCount += 1;
    }
  }

  emit('/tools/', renderToolsIndexPage(siteData));
  for (const toolKey of ['kling', 'flow', 'runway']) {
    emit(`/tools/${toolKey}/`, renderToolGuidePage(toolKey, siteData));
  }

  emit('/emotions/', renderEmotionsPage(siteData));
  emit('/movements/', renderMovementsGuidePage(siteData));
  emit('/mistakes/', renderMistakesPage(siteData));
  emit('/multi-shot/', renderMultiShotPage(siteData));
  emit('/glossary/', renderGlossaryPage(siteData));
  emit('/skill/', renderSkillPage(siteData));

  fs.writeFileSync(path.join(distDir, '404.html'), renderNotFoundPage(siteData), 'utf8');
  pageCount += 1;

  const lastmod = typeof siteData.manifest?.synced_at === 'string' && /^\d{4}-\d{2}-\d{2}/.test(siteData.manifest.synced_at)
    ? siteData.manifest.synced_at.slice(0, 10)
    : '2026-12-13';

  fs.writeFileSync(path.join(distDir, 'CNAME'), renderCname(), 'utf8');
  fs.writeFileSync(path.join(distDir, '.nojekyll'), renderNojekyll(), 'utf8');
  fs.writeFileSync(path.join(distDir, 'robots.txt'), renderRobotsTxt(), 'utf8');
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), renderSitemapXml(sitemapRoutes, lastmod), 'utf8');
  fs.writeFileSync(path.join(distDir, 'llms.txt'), renderLlmsTxt(siteData), 'utf8');
  fs.writeFileSync(path.join(distDir, 'llms-full.txt'), renderLlmsFullTxt(siteData), 'utf8');
  fs.writeFileSync(path.join(distDir, 'catalogue.json'), renderCatalogueJson(siteData), 'utf8');
  fs.writeFileSync(path.join(distDir, 'search-index.json'), renderSearchIndexJson(siteData), 'utf8');

  if (staticDir && fs.existsSync(staticDir)) {
    fs.cpSync(staticDir, distDir, { recursive: true });
  }

  return {
    pageCount,
    techniqueCount,
    version: siteData.manifest.catalogue_version,
    elapsedMs: Date.now() - startedAt,
    warnings: drift.warnings,
  };
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  try {
    const summary = await buildSite(opts);
    for (const warning of summary.warnings) {
      console.warn(`WARN: ${warning}`);
    }
    console.log(
      `Built ${summary.pageCount} pages (${summary.techniqueCount} techniques, catalogue v${summary.version}) in ${summary.elapsedMs}ms`
    );
  } catch (err) {
    console.error(`ERROR: ${err.message}`);
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await main();
}
