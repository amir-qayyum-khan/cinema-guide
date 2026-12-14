import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { CATALOGUE_FILES, DEFAULT_SKILL_DIR } from '../src/config.mjs';
import { validateCatalogueFiles } from '../src/catalogue.mjs';
import { parseSemver } from '../src/semver.mjs';
import { sha256File } from './check-catalogue-drift.mjs';

const REPO_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

function parseCliArgs(argv) {
  let sourceSkillDir = process.env.CINEMA_SKILL_DIR || '';

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--source' && argv[i + 1]) {
      sourceSkillDir = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--source=')) {
      sourceSkillDir = arg.slice('--source='.length);
    }
  }

  return {
    sourceSkillDir: sourceSkillDir
      ? path.resolve(process.cwd(), sourceSkillDir)
      : path.resolve(REPO_ROOT, DEFAULT_SKILL_DIR),
  };
}

/**
 * Copy the 15 catalogue JSON files from the skill repo into `data/catalogue/` and write `catalogue-manifest.json`.
 * @param {{
 *   sourceSkillDir?: string,
 *   pinnedDir?: string,
 *   manifestPath?: string,
 *   minEntries?: number
 * }} [options]
 */
export function syncCatalogue({
  sourceSkillDir = path.resolve(REPO_ROOT, DEFAULT_SKILL_DIR),
  pinnedDir = path.join(REPO_ROOT, 'data/catalogue'),
  manifestPath = path.join(REPO_ROOT, 'data/catalogue-manifest.json'),
  minEntries = 150,
} = {}) {
  const pkgPath = path.join(sourceSkillDir, 'package.json');
  if (!fs.existsSync(pkgPath)) {
    throw new Error(`Skill package.json not found at ${pkgPath}`);
  }
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  parseSemver(pkg?.version);

  const sourceCatalogueDir = path.join(sourceSkillDir, 'catalogue');
  if (!fs.existsSync(sourceCatalogueDir)) {
    throw new Error(`Skill catalogue directory not found at ${sourceCatalogueDir}`);
  }

  for (const filename of CATALOGUE_FILES) {
    const srcFile = path.join(sourceCatalogueDir, filename);
    if (!fs.existsSync(srcFile)) {
      throw new Error(`Missing source catalogue file: ${srcFile}`);
    }
  }

  fs.mkdirSync(pinnedDir, { recursive: true });
  for (const filename of CATALOGUE_FILES) {
    fs.copyFileSync(path.join(sourceCatalogueDir, filename), path.join(pinnedDir, filename));
  }

  const validation = validateCatalogueFiles(pinnedDir, { minEntries });
  if (!validation.ok) {
    throw new Error(`Synced catalogue failed validation:\n${validation.errors.join('\n')}`);
  }

  /** @type {Record<string, string>} */
  const files = {};
  for (const filename of CATALOGUE_FILES) {
    files[filename] = sha256File(path.join(pinnedDir, filename));
  }

  const sourceHint = path.relative(REPO_ROOT, sourceSkillDir).split(path.sep).join('/');
  const manifest = {
    skill_package_name: pkg.name || 'cinema-skill',
    catalogue_version: pkg.version,
    synced_at: new Date().toISOString(),
    source_hint: sourceHint || '.',
    file_count: CATALOGUE_FILES.length,
    entry_count: validation.entryCount,
    files,
  };

  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest;
}

function main() {
  const { sourceSkillDir } = parseCliArgs(process.argv.slice(2));
  const manifest = syncCatalogue({ sourceSkillDir });
  console.log(
    `Synced ${manifest.file_count} catalogue files (${manifest.entry_count} entries, v${manifest.catalogue_version})`
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    main();
  } catch (err) {
    console.error(`ERROR: ${err.message}`);
    process.exit(1);
  }
}
