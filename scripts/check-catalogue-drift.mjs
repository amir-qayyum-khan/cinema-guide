import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { CATALOGUE_FILES, DEFAULT_SKILL_DIR } from '../src/config.mjs';
import { validateCatalogueFiles } from '../src/catalogue.mjs';
import { compareSemver, parseSemver } from '../src/semver.mjs';

const REPO_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

/**
 * Compute SHA-256 hex digest of a file.
 * @param {string} filePath
 * @returns {string}
 */
export function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function parseCliArgs(argv) {
  let sourceSkillDir = process.env.CINEMA_SKILL_DIR || '';
  let strictSource = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--strict-source') {
      strictSource = true;
    } else if (arg === '--source' && argv[i + 1]) {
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
    strictSource,
    upstreamPackageJsonUrl: process.env.CATALOGUE_UPSTREAM_PACKAGE_JSON_URL || '',
  };
}

/**
 * Verify pinned catalogue integrity and compare against upstream cinema-skill repository.
 * @param {{
 *   pinnedDir?: string,
 *   manifestPath?: string,
 *   sourceSkillDir?: string,
 *   upstreamPackageJsonUrl?: string,
 *   strictSource?: boolean,
 *   minEntries?: number
 * }} [options]
 * @returns {Promise<{ ok: boolean, errors: string[], warnings: string[], manifest: object | null }>}
 */
export async function checkCatalogueDrift({
  pinnedDir = path.join(REPO_ROOT, 'data/catalogue'),
  manifestPath = path.join(REPO_ROOT, 'data/catalogue-manifest.json'),
  sourceSkillDir = path.resolve(REPO_ROOT, DEFAULT_SKILL_DIR),
  upstreamPackageJsonUrl = process.env.CATALOGUE_UPSTREAM_PACKAGE_JSON_URL || '',
  strictSource = false,
  minEntries = 0,
} = {}) {
  const errors = [];
  const warnings = [];
  let manifest = null;

  if (!fs.existsSync(manifestPath)) {
    errors.push(`Missing catalogue manifest: ${manifestPath}`);
    return { ok: false, errors, warnings, manifest };
  }

  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch (err) {
    errors.push(`Invalid JSON in catalogue manifest: ${err.message}`);
    return { ok: false, errors, warnings, manifest: null };
  }

  try {
    parseSemver(manifest?.catalogue_version);
  } catch (err) {
    errors.push(`Manifest catalogue_version invalid: ${err.message}`);
  }

  if (manifest?.file_count !== CATALOGUE_FILES.length) {
    errors.push(`Manifest file_count must equal ${CATALOGUE_FILES.length}`);
  }

  if (!Number.isInteger(manifest?.entry_count) || manifest.entry_count < 0) {
    errors.push('Manifest entry_count must be a non-negative integer');
  }

  const manifestFiles = manifest?.files;
  if (!manifestFiles || typeof manifestFiles !== 'object' || Array.isArray(manifestFiles)) {
    errors.push('Manifest files map is missing');
  } else {
    const manifestKeys = Object.keys(manifestFiles).sort();
    const expectedKeys = [...CATALOGUE_FILES].sort();
    if (manifestKeys.length !== expectedKeys.length || manifestKeys.some((k, idx) => k !== expectedKeys[idx])) {
      errors.push('Manifest files map must contain the exact 15 catalogue files');
    }

    for (const filename of CATALOGUE_FILES) {
      const pinnedFilePath = path.join(pinnedDir, filename);
      if (!fs.existsSync(pinnedFilePath)) {
        errors.push(`Missing pinned catalogue file: ${filename}`);
        continue;
      }
      const actualHash = sha256File(pinnedFilePath);
      if (actualHash !== manifestFiles[filename]) {
        errors.push(`Pinned file hash mismatch for ${filename}`);
      }
    }
  }

  const validation = validateCatalogueFiles(pinnedDir, { minEntries });
  if (!validation.ok) {
    errors.push(...validation.errors);
  } else if (Number.isInteger(manifest?.entry_count) && validation.entryCount !== manifest.entry_count) {
    errors.push(
      `Manifest entry_count (${manifest.entry_count}) does not match pinned entry count (${validation.entryCount})`
    );
  }

  if (sourceSkillDir && fs.existsSync(sourceSkillDir)) {
    const pkgPath = path.join(sourceSkillDir, 'package.json');
    if (!fs.existsSync(pkgPath)) {
      errors.push(`Source skill package.json not found at ${pkgPath}`);
    } else {
      let sourceVersion;
      try {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
        parseSemver(pkg?.version);
        sourceVersion = pkg.version;
      } catch (err) {
        errors.push(`Invalid source skill package.json version: ${err.message}`);
      }

      if (sourceVersion && manifest?.catalogue_version) {
        try {
          if (compareSemver(manifest.catalogue_version, sourceVersion) < 0) {
            errors.push(
              `Pinned catalogue_version (${manifest.catalogue_version}) is older than skill repo version (${sourceVersion})`
            );
          }
        } catch {
          // Version error already recorded above.
        }
      }

      const sourceCatalogueDir = path.join(sourceSkillDir, 'catalogue');
      if (!fs.existsSync(sourceCatalogueDir)) {
        errors.push(`Source skill catalogue directory not found: ${sourceCatalogueDir}`);
      } else if (manifestFiles && typeof manifestFiles === 'object') {
        for (const filename of CATALOGUE_FILES) {
          const sourceFilePath = path.join(sourceCatalogueDir, filename);
          if (!fs.existsSync(sourceFilePath)) {
            errors.push(`Missing source skill catalogue file: ${filename}`);
            continue;
          }
          const sourceHash = sha256File(sourceFilePath);
          if (sourceHash !== manifestFiles[filename]) {
            errors.push(`SHA-256 mismatch for ${filename} between pinned manifest and skill repo`);
          }
        }
      }
    }
  } else if (upstreamPackageJsonUrl) {
    try {
      const response = await fetch(upstreamPackageJsonUrl);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const remotePkg = await response.json();
      parseSemver(remotePkg?.version);
      if (manifest?.catalogue_version) {
        try {
          if (compareSemver(manifest.catalogue_version, remotePkg.version) < 0) {
            errors.push(
              `Pinned catalogue_version (${manifest.catalogue_version}) is older than upstream version (${remotePkg.version})`
            );
          }
        } catch {
          // Local manifest version error already recorded above.
        }
      }
    } catch (err) {
      const msg = `Failed to verify upstream package.json at ${upstreamPackageJsonUrl}: ${err.message}`;
      if (strictSource) errors.push(msg);
      else warnings.push(msg);
    }
  } else if (strictSource) {
    errors.push(`Source skill directory does not exist: ${sourceSkillDir}`);
  } else {
    warnings.push(`Source skill directory not found (${sourceSkillDir}); skipped upstream comparison`);
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    manifest,
  };
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  const result = await checkCatalogueDrift(opts);
  for (const warning of result.warnings) {
    console.warn(`WARN: ${warning}`);
  }
  if (!result.ok) {
    for (const err of result.errors) {
      console.error(`ERROR: ${err}`);
    }
    process.exit(1);
  }
  console.log(
    `Catalogue drift check passed (v${result.manifest?.catalogue_version}, ${result.manifest?.entry_count} entries)`
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await main();
}
