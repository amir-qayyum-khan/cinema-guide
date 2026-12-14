import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSiteData, validateCatalogueFiles } from '../src/catalogue.mjs';
import { TECHNIQUE_CATEGORIES } from '../src/config.mjs';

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
