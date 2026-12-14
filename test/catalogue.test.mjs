import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSiteData, validateCatalogueFiles, validateMediaManifest } from '../src/catalogue.mjs';
import { CATALOGUE_FILES, TECHNIQUE_CATEGORIES } from '../src/config.mjs';
import { buildSite } from '../scripts/build.mjs';
import { buildMediaBriefs } from '../scripts/generate-media-briefs.mjs';

const FIXTURE_DIR = fileURLToPath(new URL('./fixtures/valid-catalogue', import.meta.url));
const FIXTURE_MANIFEST = path.join(FIXTURE_DIR, 'catalogue-manifest.json');

const tempDirs = [];

function makeTempFixtureCopy() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cinema-cat-'));
  tempDirs.push(dir);
  for (const name of fs.readdirSync(FIXTURE_DIR)) {
    fs.copyFileSync(path.join(FIXTURE_DIR, name), path.join(dir, name));
  }
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop(), { recursive: true, force: true });
  }
});

describe('loadSiteData and validateCatalogueFiles', () => {
  it('loads all 11 technique categories, emotions, failures, conflicts, and tools', () => {
    const siteData = loadSiteData({
      catalogueDir: FIXTURE_DIR,
      manifestPath: FIXTURE_MANIFEST,
      minEntries: 13,
    });

    assert.equal(siteData.categories.size, TECHNIQUE_CATEGORIES.length);
    for (const cat of TECHNIQUE_CATEGORIES) {
      assert.equal(siteData.categories.get(cat.slug)?.length, 1);
    }
    assert.equal(siteData.allEntries.length, 13);
    assert.equal(siteData.emotions.length, 1);
    assert.equal(siteData.failures.length, 1);
    assert.equal(siteData.conflicts.length, 1);
    assert.ok(siteData.byId.has('atm-rain'));
    assert.ok(siteData.byId.has('tod-golden-hour'));
    assert.ok(siteData.tools.kling);
    assert.ok(siteData.tools.flow);
    assert.ok(siteData.tools.runway);
    assert.ok(siteData.tools.general);
    assert.equal(siteData.manifest.catalogue_version, '0.1.0');
  });

  it('indexes conflictsById symmetrically for both a -> b and b -> a', () => {
    const siteData = loadSiteData({
      catalogueDir: FIXTURE_DIR,
      manifestPath: FIXTURE_MANIFEST,
    });

    const fromTime = siteData.conflictsById.get('tod-golden-hour');
    const fromRain = siteData.conflictsById.get('atm-rain');
    assert.equal(fromTime?.length, 1);
    assert.equal(fromTime[0].other.id, 'atm-rain');
    assert.equal(fromRain?.length, 1);
    assert.equal(fromRain[0].other.id, 'tod-golden-hour');
    assert.equal(fromTime[0].reason, fromRain[0].reason);
    assert.equal(fromTime[0].fix, fromRain[0].fix);
  });

  it('rejects duplicate ids across catalogue files', () => {
    const dir = makeTempFixtureCopy();
    const angles = JSON.parse(fs.readFileSync(path.join(dir, 'angles.json'), 'utf8'));
    angles[0].id = 'shot-close-up';
    fs.writeFileSync(path.join(dir, 'angles.json'), JSON.stringify(angles, null, 2));

    const res = validateCatalogueFiles(dir);
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => /duplicate/i.test(e)));
  });

  it('rejects category mismatch with filename', () => {
    const dir = makeTempFixtureCopy();
    const lenses = JSON.parse(fs.readFileSync(path.join(dir, 'lenses.json'), 'utf8'));
    lenses[0].category = 'lighting';
    fs.writeFileSync(path.join(dir, 'lenses.json'), JSON.stringify(lenses, null, 2));

    const res = validateCatalogueFiles(dir);
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => /category/i.test(e)));
  });

  it('rejects atmosphere entries with fewer than 3 intensity levels', () => {
    const dir = makeTempFixtureCopy();
    const atm = JSON.parse(fs.readFileSync(path.join(dir, 'atmosphere.json'), 'utf8'));
    atm[0].intensity = atm[0].intensity.slice(0, 2);
    fs.writeFileSync(path.join(dir, 'atmosphere.json'), JSON.stringify(atm, null, 2));

    const res = validateCatalogueFiles(dir);
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => /intensity/i.test(e)));
  });

  it('rejects conflicts pointing to an unknown id', () => {
    const dir = makeTempFixtureCopy();
    const conflicts = JSON.parse(fs.readFileSync(path.join(dir, 'conflicts.json'), 'utf8'));
    conflicts[0].b = 'does-not-exist';
    fs.writeFileSync(path.join(dir, 'conflicts.json'), JSON.stringify(conflicts, null, 2));

    const res = validateCatalogueFiles(dir);
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => /unknown/i.test(e)));
  });

  it('rejects missing or non-ISO verified_on dates', () => {
    const dir = makeTempFixtureCopy();
    const grades = JSON.parse(fs.readFileSync(path.join(dir, 'grades.json'), 'utf8'));
    grades[0].sources[0].verified_on = '2026-02-30';
    fs.writeFileSync(path.join(dir, 'grades.json'), JSON.stringify(grades, null, 2));

    const res = validateCatalogueFiles(dir);
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => /verified_on/i.test(e)));

    const dir2 = makeTempFixtureCopy();
    const tools = JSON.parse(fs.readFileSync(path.join(dir2, 'tools.json'), 'utf8'));
    delete tools.flow.sources[0].verified_on;
    fs.writeFileSync(path.join(dir2, 'tools.json'), JSON.stringify(tools, null, 2));

    const res2 = validateCatalogueFiles(dir2);
    assert.equal(res2.ok, false);
    assert.ok(res2.errors.some((e) => /verified_on/i.test(e)));
  });

  it('rejects missing required tools in tools.json', () => {
    const dir = makeTempFixtureCopy();
    const tools = JSON.parse(fs.readFileSync(path.join(dir, 'tools.json'), 'utf8'));
    delete tools.runway;
    fs.writeFileSync(path.join(dir, 'tools.json'), JSON.stringify(tools, null, 2));

    const res = validateCatalogueFiles(dir);
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => /runway/i.test(e)));
  });

  it('rejects catalogues below minEntries threshold', () => {
    assert.throws(
      () =>
        loadSiteData({
          catalogueDir: FIXTURE_DIR,
          manifestPath: FIXTURE_MANIFEST,
          minEntries: 150,
        }),
      /Invalid catalogue/
    );
  });
});

describe('validateMediaManifest', () => {
  function makeValidStaticDir() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cinema-static-'));
    tempDirs.push(dir);
    fs.mkdirSync(path.join(dir, 'assets/examples'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'assets/examples/wide-shot.webp'), 'webp-placeholder');
    return dir;
  }

  function makeValidItem(overrides = {}) {
    return {
      id: 'wide-shot-plate',
      entry_id: 'shot-close-up',
      variant_label: 'Close-up',
      pair_group: 'compare-shot-sizes',
      prompt_used: 'Close-up portrait in warm studio key light, 85mm lens.',
      file: '/assets/examples/wide-shot.webp',
      width: 1200,
      height: 675,
      alt: 'Close-up portrait lit by a warm studio key light.',
      model: 'Nano Banana Pro',
      generated_on: '2026-12-14',
      ...overrides,
    };
  }

  it('passes for an empty items array and for a valid entry with an existing file', () => {
    const siteData = loadSiteData({ catalogueDir: FIXTURE_DIR, manifestPath: FIXTURE_MANIFEST });
    const staticDir = makeValidStaticDir();

    const emptyRes = validateMediaManifest({ version: 1, items: [] }, siteData.byId, staticDir);
    assert.equal(emptyRes.ok, true);
    assert.deepEqual(emptyRes.errors, []);

    const validRes = validateMediaManifest({ version: 1, items: [makeValidItem()] }, siteData.byId, staticDir);
    assert.equal(validRes.ok, true);
    assert.deepEqual(validRes.errors, []);
  });

  it('rejects unknown entry_id, bad file prefix, missing file on disk, external URLs, and path traversal', () => {
    const siteData = loadSiteData({ catalogueDir: FIXTURE_DIR, manifestPath: FIXTURE_MANIFEST });
    const staticDir = makeValidStaticDir();

    const unknownEntry = validateMediaManifest(
      { version: 1, items: [makeValidItem({ entry_id: 'no-such-entry' })] },
      siteData.byId,
      staticDir
    );
    assert.equal(unknownEntry.ok, false);
    assert.ok(unknownEntry.errors.some((e) => /entry_id/i.test(e)));

    const badPrefix = validateMediaManifest(
      { version: 1, items: [makeValidItem({ file: '/assets/favicon.svg' })] },
      siteData.byId,
      staticDir
    );
    assert.equal(badPrefix.ok, false);
    assert.ok(badPrefix.errors.some((e) => /\/assets\/examples\//i.test(e)));

    const missingDisk = validateMediaManifest(
      { version: 1, items: [makeValidItem({ file: '/assets/examples/missing.webp' })] },
      siteData.byId,
      staticDir
    );
    assert.equal(missingDisk.ok, false);
    assert.ok(missingDisk.errors.some((e) => /not found|missing/i.test(e)));

    for (const badUrl of ['https://example.com/img.webp', 'http://example.com/img.webp']) {
      const extRes = validateMediaManifest(
        { version: 1, items: [makeValidItem({ file: badUrl })] },
        siteData.byId,
        staticDir
      );
      assert.equal(extRes.ok, false);
      assert.ok(extRes.errors.some((e) => /external|http|\/assets\/examples\//i.test(e)));
    }

    const traversal = validateMediaManifest(
      { version: 1, items: [makeValidItem({ file: '/assets/examples/../../secret.txt' })] },
      siteData.byId,
      staticDir
    );
    assert.equal(traversal.ok, false);
  });

  it('rejects invalid dimensions, empty alt/prompt, non-Nano-Banana model, invalid dates, film stills, and duplicate ids', () => {
    const siteData = loadSiteData({ catalogueDir: FIXTURE_DIR, manifestPath: FIXTURE_MANIFEST });
    const staticDir = makeValidStaticDir();

    const badFields = validateMediaManifest(
      {
        version: 1,
        items: [
          makeValidItem({
            width: 0,
            height: -10,
            alt: '   ',
            prompt_used: '',
            model: 'Midjourney v6',
            generated_on: '2026-02-30',
          }),
        ],
      },
      siteData.byId,
      staticDir
    );
    assert.equal(badFields.ok, false);
    assert.ok(badFields.errors.some((e) => /width/i.test(e)));
    assert.ok(badFields.errors.some((e) => /height/i.test(e)));
    assert.ok(badFields.errors.some((e) => /alt/i.test(e)));
    assert.ok(badFields.errors.some((e) => /prompt_used/i.test(e)));
    assert.ok(badFields.errors.some((e) => /nano\s*banana/i.test(e)));
    assert.ok(badFields.errors.some((e) => /generated_on/i.test(e)));

    const badDate2 = validateMediaManifest(
      { version: 1, items: [makeValidItem({ generated_on: 'invalid' })] },
      siteData.byId,
      staticDir
    );
    assert.equal(badDate2.ok, false);

    for (const stillText of [
      { alt: 'Film still from Dune' },
      { prompt_used: 'Movie still of hero in rain' },
      { attribution: 'Copyrighted film frame' },
      { alt: 'City street © Studio' },
    ]) {
      const stillRes = validateMediaManifest(
        { version: 1, items: [makeValidItem(stillText)] },
        siteData.byId,
        staticDir
      );
      assert.equal(stillRes.ok, false, `Expected rejection for ${JSON.stringify(stillText)}`);
      assert.ok(stillRes.errors.some((e) => /film|still|copyright/i.test(e)));
    }

    const dupRes = validateMediaManifest(
      { version: 1, items: [makeValidItem({ id: 'dup-id' }), makeValidItem({ id: 'dup-id' })] },
      siteData.byId,
      staticDir
    );
    assert.equal(dupRes.ok, false);
    assert.ok(dupRes.errors.some((e) => /duplicate/i.test(e)));
  });

  it('aborts buildSite and does not write dist/index.html when mediaManifestPath is invalid', async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cinema-media-build-'));
    tempDirs.push(tmpRoot);
    const distDir = path.join(tmpRoot, 'dist');
    const manifestPath = path.join(tmpRoot, 'catalogue-manifest.json');
    const mediaManifestPath = path.join(tmpRoot, 'media-manifest.json');
    const staticDir = makeValidStaticDir();

    const { createHash } = await import('node:crypto');
    const files = {};
    for (const filename of CATALOGUE_FILES) {
      files[filename] = createHash('sha256')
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
    fs.writeFileSync(
      mediaManifestPath,
      JSON.stringify({
        version: 1,
        items: [makeValidItem({ file: '/assets/examples/does-not-exist.webp' })],
      })
    );

    await assert.rejects(
      () =>
        buildSite({
          distDir,
          catalogueDir: FIXTURE_DIR,
          manifestPath,
          mediaManifestPath,
          staticDir,
          sourceSkillDir: path.join(tmpRoot, 'absent-skill'),
          strictSource: false,
        }),
      /Invalid media manifest/
    );
    assert.equal(fs.existsSync(path.join(distDir, 'index.html')), false);
  });
});

describe('buildMediaBriefs', () => {
  it('builds deterministic Batch 1 matched comparison briefs and Batch 2 remaining technique briefs', () => {
    const siteData = loadSiteData();
    const briefs = buildMediaBriefs(siteData);
    const briefsAgain = buildMediaBriefs(siteData);
    assert.deepEqual(briefs, briefsAgain);

    assert.equal(briefs.batch1.length, 28);

    const expectedBatch1Ids = new Set([
      'extreme-close-up',
      'close-up',
      'medium-shot',
      'wide-shot',
      'low-angle',
      'eye-level-angle',
      'high-angle',
      'dutch-angle',
      'lens-24mm',
      'lens-50mm',
      'lens-85mm',
      'lens-anamorphic',
      'light-hard',
      'light-soft',
      'light-high-key',
      'light-low-key',
      'light-rembrandt',
      'light-silhouette',
      'atm-rain',
      'atm-fog',
      'tod-golden-hour',
      'tod-blue-hour',
      'tod-midday',
      'tod-night',
    ]);

    const batch1EntryIds = new Set(briefs.batch1.map((b) => b.entry_id));
    assert.deepEqual(batch1EntryIds, expectedBatch1Ids);

    const anamorphicBrief = briefs.batch1.find((b) => b.entry_id === 'lens-anamorphic');
    assert.ok(anamorphicBrief);
    assert.equal(anamorphicBrief.aspect_ratio, '21:9');

    for (const atmId of ['atm-rain', 'atm-fog']) {
      const levels = briefs.batch1.filter((b) => b.entry_id === atmId).map((b) => b.intensity_level);
      assert.deepEqual(levels, ['light', 'medium', 'heavy']);
    }

    const expectedTechniqueIds = new Set();
    for (const cat of TECHNIQUE_CATEGORIES) {
      for (const entry of siteData.categories.get(cat.slug) || []) {
        expectedTechniqueIds.add(entry.id);
      }
    }

    const batch2EntryIds = new Set(briefs.batch2.map((b) => b.entry_id));
    for (const id of batch1EntryIds) {
      assert.equal(batch2EntryIds.has(id), false, `Batch 2 should not duplicate Batch 1 entry ${id}`);
    }
    assert.equal(batch1EntryIds.size + batch2EntryIds.size, expectedTechniqueIds.size);
    for (const id of expectedTechniqueIds) {
      assert.ok(batch1EntryIds.has(id) || batch2EntryIds.has(id), `Missing technique ${id} in briefs`);
    }

    for (const item of briefs.batch1) {
      const entry = siteData.byId.get(item.entry_id);
      const anchor = item.subject_anchor.trim().replace(/\.+$/, '');
      const expectedPhrasing = item.intensity_level
        ? entry.intensity.find((s) => s.level === item.intensity_level)?.phrasing
        : entry.phrasing;
      assert.ok(expectedPhrasing, `Missing phrasing for ${item.id}`);
      const cleanPhrasing = expectedPhrasing.trim().replace(/\.+$/, '');
      assert.ok(
        item.prompt.startsWith(anchor),
        `Batch 1 brief ${item.id} prompt must start with subject_anchor "${anchor}": ${item.prompt}`
      );
      assert.ok(
        item.prompt.includes(cleanPhrasing),
        `Batch 1 brief ${item.id} prompt must include phrasing "${cleanPhrasing}": ${item.prompt}`
      );
    }

    const shotSizes = briefs.batch1.filter((b) => b.pair_group === 'compare-shot-sizes');
    assert.equal(shotSizes.length, 4);
    for (const item of shotSizes) {
      assert.ok(item.prompt.includes('Lone watchmaker at a wooden workbench lit by a warm brass desk lamp'));
    }

    for (const item of [...briefs.batch1, ...briefs.batch2]) {
      assert.ok(siteData.byId.has(item.entry_id), `Unknown entry_id ${item.entry_id}`);
      assert.equal(typeof item.prompt, 'string');
      assert.ok(item.prompt.trim().length > 0, `Empty prompt for ${item.id}`);
      assert.ok(item.target_file.startsWith('/assets/examples/'), `Bad target_file ${item.target_file}`);
      assert.ok(item.target_file.endsWith('.webp'), `Bad extension ${item.target_file}`);
      assert.ok(item.aspect_ratio === '16:9' || item.aspect_ratio === '21:9');
    }
  });
});
