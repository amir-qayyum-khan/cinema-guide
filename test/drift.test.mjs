import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATALOGUE_FILES } from '../src/config.mjs';
import { checkCatalogueDrift } from '../scripts/check-catalogue-drift.mjs';

const FIXTURE_DIR = fileURLToPath(new URL('./fixtures/valid-catalogue', import.meta.url));
const tempDirs = [];

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function setupDriftWorkspace(version = '0.1.0') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cinema-drift-'));
  tempDirs.push(root);

  const pinnedDir = path.join(root, 'site', 'data', 'catalogue');
  const manifestPath = path.join(root, 'site', 'data', 'catalogue-manifest.json');
  const sourceSkillDir = path.join(root, 'skill');
  const sourceCatDir = path.join(sourceSkillDir, 'catalogue');

  fs.mkdirSync(pinnedDir, { recursive: true });
  fs.mkdirSync(sourceCatDir, { recursive: true });

  const files = {};
  for (const filename of CATALOGUE_FILES) {
    const src = path.join(FIXTURE_DIR, filename);
    const pinnedTarget = path.join(pinnedDir, filename);
    const skillTarget = path.join(sourceCatDir, filename);
    fs.copyFileSync(src, pinnedTarget);
    fs.copyFileSync(src, skillTarget);
    files[filename] = sha256(pinnedTarget);
  }

  fs.writeFileSync(
    path.join(sourceSkillDir, 'package.json'),
    JSON.stringify({ name: 'cinema-skill', version }, null, 2)
  );

  fs.writeFileSync(
    manifestPath,
    JSON.stringify(
      {
        skill_package_name: 'cinema-skill',
        catalogue_version: '0.1.0',
        synced_at: '2026-12-13T00:00:00.000Z',
        source_hint: '../skill',
        file_count: CATALOGUE_FILES.length,
        entry_count: 13,
        files,
      },
      null,
      2
    )
  );

  return { root, pinnedDir, manifestPath, sourceSkillDir, sourceCatDir };
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop(), { recursive: true, force: true });
  }
});

describe('checkCatalogueDrift', () => {
  it('passes when pinned version and all SHA-256 hashes match the skill repo', async () => {
    const { pinnedDir, manifestPath, sourceSkillDir } = setupDriftWorkspace('0.1.0');
    const res = await checkCatalogueDrift({
      pinnedDir,
      manifestPath,
      sourceSkillDir,
      strictSource: true,
    });
    assert.equal(res.ok, true);
    assert.deepEqual(res.errors, []);
  });

  it('fails when pinned catalogue_version is older than skill package.json version', async () => {
    const { pinnedDir, manifestPath, sourceSkillDir } = setupDriftWorkspace('0.2.0');
    const res = await checkCatalogueDrift({
      pinnedDir,
      manifestPath,
      sourceSkillDir,
      strictSource: true,
    });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => /older/i.test(e) || /0\.2\.0/.test(e)));
  });

  it('fails when versions match but a skill repo file changed content', async () => {
    const { pinnedDir, manifestPath, sourceSkillDir, sourceCatDir } = setupDriftWorkspace('0.1.0');
    const anglesPath = path.join(sourceCatDir, 'angles.json');
    fs.writeFileSync(anglesPath, fs.readFileSync(anglesPath, 'utf8') + '\n');

    const res = await checkCatalogueDrift({
      pinnedDir,
      manifestPath,
      sourceSkillDir,
      strictSource: true,
    });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => /angles\.json/.test(e) && /hash|mismatch|sha-256/i.test(e)));
  });

  it('fails when a pinned file in data/catalogue was tampered with relative to manifest', async () => {
    const { pinnedDir, manifestPath, sourceSkillDir } = setupDriftWorkspace('0.1.0');
    const gradesPath = path.join(pinnedDir, 'grades.json');
    fs.writeFileSync(gradesPath, fs.readFileSync(gradesPath, 'utf8') + '\n');

    const res = await checkCatalogueDrift({
      pinnedDir,
      manifestPath,
      sourceSkillDir,
      strictSource: true,
    });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => /grades\.json/.test(e)));
  });

  it('fails when strictSource is true and sourceSkillDir does not exist', async () => {
    const { root, pinnedDir, manifestPath } = setupDriftWorkspace('0.1.0');
    const res = await checkCatalogueDrift({
      pinnedDir,
      manifestPath,
      sourceSkillDir: path.join(root, 'missing-skill'),
      strictSource: true,
    });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => /missing|not found|does not exist/i.test(e)));
  });

  it('passes with warning when strictSource is false and sourceSkillDir is absent, while still checking pinned hashes', async () => {
    const { root, pinnedDir, manifestPath } = setupDriftWorkspace('0.1.0');
    const missingSource = path.join(root, 'missing-skill');
    const res = await checkCatalogueDrift({
      pinnedDir,
      manifestPath,
      sourceSkillDir: missingSource,
      strictSource: false,
    });
    assert.equal(res.ok, true);
    assert.ok(res.warnings.length > 0);

    const rigsPath = path.join(pinnedDir, 'rigs.json');
    fs.writeFileSync(rigsPath, fs.readFileSync(rigsPath, 'utf8') + '\n');
    const tamperedRes = await checkCatalogueDrift({
      pinnedDir,
      manifestPath,
      sourceSkillDir: missingSource,
      strictSource: false,
    });
    assert.equal(tamperedRes.ok, false);
  });

  it('does not misreport invalid local manifest catalogue_version as an upstream fetch failure', async () => {
    const { root, pinnedDir, manifestPath } = setupDriftWorkspace('0.1.0');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    manifest.catalogue_version = 'not-a-semver';
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

    const server = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ name: 'cinema-skill', version: '0.1.0' }));
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();

    try {
      const res = await checkCatalogueDrift({
        pinnedDir,
        manifestPath,
        sourceSkillDir: path.join(root, 'missing-skill'),
        upstreamPackageJsonUrl: `http://127.0.0.1:${port}/package.json`,
        strictSource: false,
      });
      assert.equal(res.ok, false);
      assert.ok(res.errors.some((e) => /Manifest catalogue_version invalid/i.test(e)));
      assert.equal(res.errors.some((e) => /Failed to verify upstream/i.test(e)), false);
      assert.equal(res.warnings.some((w) => /Failed to verify upstream/i.test(w)), false);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
