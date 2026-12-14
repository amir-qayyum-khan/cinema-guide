import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATALOGUE_FILES, REQUIRED_TOOLS, TECHNIQUE_CATEGORIES } from './config.mjs';

const REPO_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const KEBAB_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const REQUIRED_TEXT_FIELDS = ['name', 'definition', 'effect', 'when_to_use', 'phrasing', 'example_prompt'];
const TECHNIQUE_SLUGS = new Set(TECHNIQUE_CATEGORIES.map((c) => c.slug));
const NANO_BANANA_RE = /nano\s*banana/i;
const FILM_STILL_RE =
  /\b(film\s+stills?|movie\s+stills?|movie\s+frames?|still\s+from|screenshot\s+from|courtesy\s+of|copyright(?:ed)?\s+(?:film|movie|frame|still))\b|©/i;

/**
 * @typedef {{ url: string, title: string, verified_on: string }} SourceRef
 *
 * @typedef {{ level: string, phrasing: string }} IntensityLevel
 *
 * @typedef {{ question: string, options: string[] }} AskPrompt
 *
 * @typedef {{
 *   id: string,
 *   name: string,
 *   category: string,
 *   definition: string,
 *   effect: string,
 *   when_to_use: string,
 *   phrasing: string,
 *   tool_notes?: { kling?: string, flow?: string, runway?: string },
 *   mistakes: string[],
 *   intensity?: IntensityLevel[],
 *   ask?: AskPrompt,
 *   example_prompt: string,
 *   sources: SourceRef[]
 * }} CatalogueEntry
 *
 * @typedef {{ a: string, b: string, reason: string, fix: string }} ConflictEntry
 *
 * @typedef {{
 *   order: string[],
 *   max_words: number,
 *   negative_prompt: boolean,
 *   durations: Record<string, string> | string,
 *   aspects: string[],
 *   special_controls: string[],
 *   models?: string[],
 *   notes: string[],
 *   sources: SourceRef[]
 * }} ToolSpec
 *
 * @typedef {{
 *   skill_package_name: string,
 *   catalogue_version: string,
 *   synced_at: string,
 *   source_hint: string,
 *   file_count: number,
 *   entry_count: number,
 *   files: Record<string, string>
 * }} CatalogueManifest
 *
 * @typedef {{
 *   id: string,
 *   entry_id: string,
 *   variant_label: string,
 *   pair_group?: string,
 *   prompt_used: string,
 *   file: string,
 *   width: number,
 *   height: number,
 *   alt: string,
 *   model: string,
 *   generated_on: string
 * }} MediaManifestEntry
 *
 * @typedef {{
 *   manifest: CatalogueManifest,
 *   categories: Map<string, CatalogueEntry[]>,
 *   allEntries: CatalogueEntry[],
 *   byId: Map<string, CatalogueEntry>,
 *   emotions: CatalogueEntry[],
 *   failures: CatalogueEntry[],
 *   conflicts: ConflictEntry[],
 *   conflictsById: Map<string, Array<{ other: CatalogueEntry, reason: string, fix: string }>>,
 *   tools: { kling: ToolSpec, flow: ToolSpec, runway: ToolSpec, general: ToolSpec },
 *   mediaByEntryId: Map<string, MediaManifestEntry[]>,
 *   promptOverrides: Record<string, Partial<Record<'general' | 'kling' | 'flow' | 'runway', string>>>
 * }} SiteData
 */

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isStringArray(value) {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === value;
}

function validateSources(label, sources, errors) {
  if (!Array.isArray(sources) || sources.length === 0) {
    errors.push(`${label}: sources missing (need >= 1)`);
    return;
  }
  for (const src of sources) {
    if (!src || typeof src !== 'object') {
      errors.push(`${label}: source must be an object`);
      continue;
    }
    if (!isNonEmptyString(src.url) || !/^https?:\/\//.test(src.url) || !isNonEmptyString(src.title)) {
      errors.push(`${label}: source needs valid http(s) url and title`);
    }
    if (!isValidIsoDate(src.verified_on)) {
      errors.push(`${label}: source verified_on must be valid YYYY-MM-DD`);
    }
  }
}

function validateEntry(entry, fileStem, seenIds, errors) {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    errors.push(`${fileStem}: entry must be an object`);
    return;
  }

  const label = isNonEmptyString(entry.id) ? entry.id : `(${fileStem} entry)`;
  if (!isNonEmptyString(entry.id) || !KEBAB_RE.test(entry.id)) {
    errors.push(`${label}: id must be kebab-case`);
  } else if (seenIds.has(entry.id)) {
    errors.push(`${label}: duplicate id`);
  } else {
    seenIds.add(entry.id);
  }

  if (entry.category !== fileStem) {
    errors.push(`${label}: category "${entry.category}" must equal file name "${fileStem}"`);
  }

  for (const field of REQUIRED_TEXT_FIELDS) {
    if (!isNonEmptyString(entry[field])) {
      errors.push(`${label}: ${field} missing`);
    }
  }

  if (!isStringArray(entry.mistakes)) {
    errors.push(`${label}: mistakes must be an array of strings`);
  }

  if (entry.tool_notes !== undefined) {
    if (!entry.tool_notes || typeof entry.tool_notes !== 'object' || Array.isArray(entry.tool_notes)) {
      errors.push(`${label}: tool_notes must be an object`);
    } else {
      for (const [toolKey, note] of Object.entries(entry.tool_notes)) {
        if (!isNonEmptyString(note)) {
          errors.push(`${label}: tool_notes.${toolKey} must be a non-empty string`);
        }
      }
    }
  }

  if (entry.category === 'atmosphere' || entry.intensity !== undefined) {
    const validIntensity =
      Array.isArray(entry.intensity) &&
      entry.intensity.length >= 3 &&
      entry.intensity.every((item) => item && isNonEmptyString(item.level) && isNonEmptyString(item.phrasing));
    if (!validIntensity) {
      errors.push(`${label}: intensity needs >= 3 levels with level and phrasing`);
    }
  }

  if (entry.ask !== undefined) {
    const options = entry.ask?.options;
    const validAsk =
      entry.ask &&
      isNonEmptyString(entry.ask.question) &&
      Array.isArray(options) &&
      options.length >= 2 &&
      options.length <= 4 &&
      options.every((opt) => isNonEmptyString(opt));
    if (!validAsk) {
      errors.push(`${label}: ask needs question and 2-4 string options`);
    }
  }

  validateSources(label, entry.sources, errors);
}

function validateTools(tools, errors) {
  if (!tools || typeof tools !== 'object' || Array.isArray(tools)) {
    errors.push('tools.json: root must be an object');
    return;
  }

  for (const toolName of REQUIRED_TOOLS) {
    if (!Object.hasOwn(tools, toolName) || !tools[toolName] || typeof tools[toolName] !== 'object') {
      errors.push(`tools.json: missing required tool "${toolName}"`);
      continue;
    }
    const spec = tools[toolName];
    const label = `tools.${toolName}`;
    if (!Array.isArray(spec.order) || spec.order.length === 0 || !spec.order.every(isNonEmptyString)) {
      errors.push(`${label}: order must be a non-empty string array`);
    }
    if (typeof spec.max_words !== 'number' || !Number.isFinite(spec.max_words) || spec.max_words <= 0) {
      errors.push(`${label}: max_words must be a positive number`);
    }
    if (typeof spec.negative_prompt !== 'boolean') {
      errors.push(`${label}: negative_prompt must be a boolean`);
    }
    const validDurations =
      isNonEmptyString(spec.durations) ||
      (spec.durations !== null &&
        typeof spec.durations === 'object' &&
        !Array.isArray(spec.durations) &&
        Object.keys(spec.durations).length > 0);
    if (!validDurations) {
      errors.push(`${label}: durations must be a non-empty string or object`);
    }
    if (!isStringArray(spec.aspects)) {
      errors.push(`${label}: aspects must be an array of strings`);
    }
    if (!isStringArray(spec.special_controls)) {
      errors.push(`${label}: special_controls must be an array of strings`);
    }
    if (spec.models !== undefined && !isStringArray(spec.models)) {
      errors.push(`${label}: models must be an array of strings`);
    }
    if (!isStringArray(spec.notes)) {
      errors.push(`${label}: notes must be an array of strings`);
    }
    validateSources(label, spec.sources, errors);
  }
}

function validateConflicts(conflicts, byId, errors) {
  if (!Array.isArray(conflicts)) {
    errors.push('conflicts.json: root must be an array');
    return;
  }
  for (const conflict of conflicts) {
    if (!conflict || typeof conflict !== 'object') {
      errors.push('conflicts.json: entry must be an object');
      continue;
    }
    for (const side of ['a', 'b']) {
      if (!isNonEmptyString(conflict[side]) || !byId.has(conflict[side])) {
        errors.push(`conflict ${conflict.a}/${conflict.b}: unknown id "${conflict[side]}"`);
      }
    }
    if (conflict.a && conflict.b && conflict.a === conflict.b) {
      errors.push(`conflict ${conflict.a}/${conflict.b}: a and b cannot be identical`);
    }
    if (!isNonEmptyString(conflict.reason) || !isNonEmptyString(conflict.fix)) {
      errors.push(`conflict ${conflict.a}/${conflict.b}: reason and fix required`);
    }
  }
}

/**
 * Validate all 15 catalogue JSON files in `catalogueDir` and build indexed collections.
 * @param {string} catalogueDir
 * @param {{ minEntries?: number }} [options]
 */
export function validateCatalogueFiles(catalogueDir, { minEntries = 0 } = {}) {
  const errors = [];
  const categories = new Map(TECHNIQUE_CATEGORIES.map((cat) => [cat.slug, []]));
  const allEntries = [];
  const byId = new Map();
  const seenIds = new Set();
  /** @type {CatalogueEntry[]} */
  let emotions = [];
  /** @type {CatalogueEntry[]} */
  let failures = [];
  /** @type {ConflictEntry[]} */
  let conflicts = [];
  let tools = {};

  for (const filename of CATALOGUE_FILES) {
    const filePath = path.join(catalogueDir, filename);
    const stem = path.basename(filename, '.json');
    if (!fs.existsSync(filePath)) {
      errors.push(`Missing catalogue file: ${filename}`);
      continue;
    }

    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (err) {
      errors.push(`${filename}: invalid JSON (${err.message})`);
      continue;
    }

    if (stem === 'conflicts') {
      conflicts = parsed;
      continue;
    }
    if (stem === 'tools') {
      tools = parsed;
      continue;
    }

    if (!Array.isArray(parsed)) {
      errors.push(`${filename}: expected JSON array`);
      continue;
    }

    for (const entry of parsed) {
      validateEntry(entry, stem, seenIds, errors);
      if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
        allEntries.push(entry);
        if (isNonEmptyString(entry.id) && !byId.has(entry.id)) {
          byId.set(entry.id, entry);
        }
        if (TECHNIQUE_SLUGS.has(stem)) {
          categories.get(stem).push(entry);
        } else if (stem === 'emotions') {
          emotions.push(entry);
        } else if (stem === 'failures') {
          failures.push(entry);
        }
      }
    }
  }

  validateConflicts(conflicts, byId, errors);
  validateTools(tools, errors);

  if (allEntries.length < minEntries) {
    errors.push(`Total entries ${allEntries.length} < required ${minEntries}`);
  }

  const conflictsById = new Map();
  if (Array.isArray(conflicts)) {
    for (const conflict of conflicts) {
      if (!conflict || !byId.has(conflict.a) || !byId.has(conflict.b)) continue;
      const entryA = byId.get(conflict.a);
      const entryB = byId.get(conflict.b);
      if (!conflictsById.has(conflict.a)) conflictsById.set(conflict.a, []);
      if (!conflictsById.has(conflict.b)) conflictsById.set(conflict.b, []);
      conflictsById.get(conflict.a).push({ other: entryB, reason: conflict.reason, fix: conflict.fix });
      conflictsById.get(conflict.b).push({ other: entryA, reason: conflict.reason, fix: conflict.fix });
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    entryCount: allEntries.length,
    categories,
    allEntries,
    byId,
    emotions,
    failures,
    conflicts,
    conflictsById,
    tools,
  };
}

/**
 * Load and validate the full site data bundle from pinned catalogue and manifests.
 * @param {{
 *   catalogueDir?: string,
 *   manifestPath?: string,
 *   mediaManifestPath?: string,
 *   overridesPath?: string,
 *   minEntries?: number
 * }} [options]
 * @returns {SiteData}
 */
export function loadSiteData({
  catalogueDir = path.join(REPO_ROOT, 'data/catalogue'),
  manifestPath = path.join(REPO_ROOT, 'data/catalogue-manifest.json'),
  mediaManifestPath = path.join(REPO_ROOT, 'data/media-manifest.json'),
  overridesPath = path.join(REPO_ROOT, 'data/prompt-overrides.json'),
  minEntries = 0,
} = {}) {
  const result = validateCatalogueFiles(catalogueDir, { minEntries });
  if (!result.ok) {
    throw new Error(`Invalid catalogue:\n${result.errors.join('\n')}`);
  }

  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Missing catalogue manifest: ${manifestPath}`);
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  const mediaByEntryId = new Map();
  if (fs.existsSync(mediaManifestPath)) {
    const mediaManifest = JSON.parse(fs.readFileSync(mediaManifestPath, 'utf8'));
    const items = Array.isArray(mediaManifest?.items) ? mediaManifest.items : [];
    for (const item of items) {
      if (!item || !isNonEmptyString(item.entry_id)) continue;
      if (!mediaByEntryId.has(item.entry_id)) {
        mediaByEntryId.set(item.entry_id, []);
      }
      mediaByEntryId.get(item.entry_id).push(item);
    }
  }

  let promptOverrides = {};
  if (fs.existsSync(overridesPath)) {
    promptOverrides = JSON.parse(fs.readFileSync(overridesPath, 'utf8'));
  }

  return {
    manifest,
    categories: result.categories,
    allEntries: result.allEntries,
    byId: result.byId,
    emotions: result.emotions,
    failures: result.failures,
    conflicts: result.conflicts,
    conflictsById: result.conflictsById,
    tools: /** @type {SiteData['tools']} */ (result.tools),
    mediaByEntryId,
    promptOverrides,
  };
}

/**
 * Validate `data/media-manifest.json` entries against the pinned catalogue and local static assets.
 * @param {unknown} mediaManifest
 * @param {Map<string, CatalogueEntry>} byId
 * @param {string} [staticDir]
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validateMediaManifest(mediaManifest, byId, staticDir = path.join(REPO_ROOT, 'static')) {
  const errors = [];

  if (!mediaManifest || typeof mediaManifest !== 'object' || Array.isArray(mediaManifest)) {
    return { ok: false, errors: ['media-manifest.json: root must be an object'] };
  }

  const items = /** @type {{ items?: unknown }} */ (mediaManifest).items;
  if (!Array.isArray(items)) {
    return { ok: false, errors: ['media-manifest.json: items must be an array'] };
  }

  const resolvedStaticDir = path.resolve(staticDir);
  const seenIds = new Set();

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      errors.push(`media item[${i}]: must be an object`);
      continue;
    }

    const label = isNonEmptyString(item.id) ? item.id : `media item[${i}]`;
    if (!isNonEmptyString(item.id)) {
      errors.push(`${label}: id must be a non-empty string`);
    } else if (seenIds.has(item.id)) {
      errors.push(`${label}: duplicate id`);
    } else {
      seenIds.add(item.id);
    }

    if (!isNonEmptyString(item.variant_label)) {
      errors.push(`${label}: variant_label must be a non-empty string`);
    }

    if (!isNonEmptyString(item.entry_id) || !byId.has(item.entry_id)) {
      errors.push(`${label}: unknown entry_id "${item.entry_id}"`);
    }

    if (!isNonEmptyString(item.file)) {
      errors.push(`${label}: file must be a non-empty string`);
    } else {
      const fileStr = item.file.trim();
      if (/https?:\/\//i.test(fileStr) || fileStr.startsWith('//')) {
        errors.push(`${label}: external URL not allowed in file "${fileStr}"`);
      } else if (!fileStr.startsWith('/assets/examples/')) {
        errors.push(`${label}: file must start with "/assets/examples/" (got "${fileStr}")`);
      } else if (fileStr.includes('..') || fileStr.includes('\\')) {
        errors.push(`${label}: path traversal not allowed in file "${fileStr}"`);
      } else {
        const relPath = fileStr.replace(/^\/+/, '');
        const fullPath = path.resolve(resolvedStaticDir, relPath);
        if (!fullPath.startsWith(resolvedStaticDir + path.sep)) {
          errors.push(`${label}: file escapes static directory "${fileStr}"`);
        } else if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
          errors.push(`${label}: file missing on disk at ${fullPath}`);
        }
      }
    }

    if (typeof item.width !== 'number' || !Number.isFinite(item.width) || item.width <= 0) {
      errors.push(`${label}: width must be a positive number`);
    }
    if (typeof item.height !== 'number' || !Number.isFinite(item.height) || item.height <= 0) {
      errors.push(`${label}: height must be a positive number`);
    }

    if (!isNonEmptyString(item.alt)) {
      errors.push(`${label}: alt must be a non-empty string`);
    }
    if (!isNonEmptyString(item.prompt_used)) {
      errors.push(`${label}: prompt_used must be a non-empty string`);
    }
    if (!isNonEmptyString(item.model) || !NANO_BANANA_RE.test(item.model)) {
      errors.push(`${label}: model must match Nano Banana (got "${item.model}")`);
    }
    if (!isValidIsoDate(item.generated_on)) {
      errors.push(`${label}: generated_on must be valid YYYY-MM-DD`);
    }

    for (const fieldName of ['alt', 'prompt_used', 'variant_label', 'model', 'attribution', 'source', 'credit']) {
      const val = item[fieldName];
      if (typeof val === 'string' && FILM_STILL_RE.test(val)) {
        errors.push(`${label}: film-still or copyrighted attribution disallowed in ${fieldName}`);
      }
    }
  }

  return { ok: errors.length === 0, errors };
}
