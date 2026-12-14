import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadSiteData } from '../src/catalogue.mjs';
import { TECHNIQUE_CATEGORIES } from '../src/config.mjs';

const REPO_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

const BATCH_1_GROUPS = [
  {
    pair_group: 'compare-shot-sizes',
    title: 'Shot size comparison',
    subject_anchor: 'Lone watchmaker at a wooden workbench lit by a warm brass desk lamp',
    aspect_ratio: '16:9',
    entries: ['extreme-close-up', 'close-up', 'medium-shot', 'wide-shot'],
  },
  {
    pair_group: 'compare-angles',
    title: 'Camera angle comparison',
    subject_anchor: 'Coat-clad detective standing beneath an elevated train overpass at dusk',
    aspect_ratio: '16:9',
    entries: ['low-angle', 'eye-level-angle', 'high-angle', 'dutch-angle'],
  },
  {
    pair_group: 'compare-lenses',
    title: 'Lens focal length and anamorphic comparison',
    subject_anchor: 'Subject standing in the centre of a rain-damp alley with distant neon signage',
    aspect_ratio: '16:9',
    entries: ['lens-24mm', 'lens-50mm', 'lens-85mm', 'lens-anamorphic'],
  },
  {
    pair_group: 'compare-lighting-quality',
    title: 'Hard vs soft light comparison',
    subject_anchor: 'Portrait subject seated beside an interior studio window',
    aspect_ratio: '16:9',
    entries: ['light-hard', 'light-soft'],
  },
  {
    pair_group: 'compare-lighting-key',
    title: 'High-key vs low-key lighting comparison',
    subject_anchor: 'Character seated at a minimalist table in an interior room',
    aspect_ratio: '16:9',
    entries: ['light-high-key', 'light-low-key'],
  },
  {
    pair_group: 'compare-lighting-portrait',
    title: 'Rembrandt vs silhouette lighting comparison',
    subject_anchor: 'Side-turned figure framed in a darkened studio room',
    aspect_ratio: '16:9',
    entries: ['light-rembrandt', 'light-silhouette'],
  },
  {
    pair_group: 'compare-atmosphere-rain',
    title: 'Falling rain intensity progression',
    subject_anchor: 'Wide shot of a man with a black umbrella crossing a neon-lit street on a cool blue night',
    aspect_ratio: '16:9',
    expandIntensity: true,
    entries: ['atm-rain'],
  },
  {
    pair_group: 'compare-atmosphere-fog',
    title: 'Fog density intensity progression',
    subject_anchor: 'Wide shot of a lone lantern-carrying figure on a tree-lined country road',
    aspect_ratio: '16:9',
    expandIntensity: true,
    entries: ['atm-fog'],
  },
  {
    pair_group: 'compare-time-of-day',
    title: 'Time of day natural light comparison',
    subject_anchor: 'Coastal stone lookout overlooking the sea along a quiet cliff path',
    aspect_ratio: '16:9',
    entries: ['tod-golden-hour', 'tod-blue-hour', 'tod-midday', 'tod-night'],
  },
];

function aspectRatioForEntry(entry, defaultAspect = '16:9') {
  return entry.id.includes('anamorphic') ? '21:9' : defaultAspect;
}

/**
 * Build deterministic Google Flow + Nano Banana media generation briefs from pinned catalogue data.
 * @param {import('../src/catalogue.mjs').SiteData} siteData
 */
export function buildMediaBriefs(siteData) {
  const batch1 = [];
  const coveredBatch1Ids = new Set();

  for (const group of BATCH_1_GROUPS) {
    for (const entryId of group.entries) {
      const entry = siteData.byId.get(entryId);
      if (!entry) {
        throw new Error(`Batch 1 media brief references unknown catalogue id: "${entryId}"`);
      }
      coveredBatch1Ids.add(entry.id);

      const aspectRatio = aspectRatioForEntry(entry, group.aspect_ratio);

      const anchor = group.subject_anchor.trim().replace(/\.+$/, '');

      if (group.expandIntensity && Array.isArray(entry.intensity) && entry.intensity.length > 0) {
        for (const step of entry.intensity) {
          const phrasing = step.phrasing.trim().replace(/\.+$/, '');
          batch1.push({
            id: `${entry.id}-${step.level}`,
            entry_id: entry.id,
            category: entry.category,
            pair_group: group.pair_group,
            group_title: group.title,
            variant_label: `${entry.name} (${step.level})`,
            intensity_level: step.level,
            subject_anchor: group.subject_anchor,
            aspect_ratio: aspectRatio,
            target_file: `/assets/examples/${entry.id}-${step.level}.webp`,
            prompt: `${anchor}, ${phrasing}.`,
          });
        }
      } else {
        const phrasing = entry.phrasing.trim().replace(/\.+$/, '');
        batch1.push({
          id: entry.id,
          entry_id: entry.id,
          category: entry.category,
          pair_group: group.pair_group,
          group_title: group.title,
          variant_label: entry.name,
          subject_anchor: group.subject_anchor,
          aspect_ratio: aspectRatio,
          target_file: `/assets/examples/${entry.id}.webp`,
          prompt: `${anchor}, ${phrasing}.`,
        });
      }
    }
  }

  const batch2 = [];
  for (const categoryMeta of TECHNIQUE_CATEGORIES) {
    const entries = siteData.categories.get(categoryMeta.slug) || [];
    for (const entry of entries) {
      if (coveredBatch1Ids.has(entry.id)) continue;
      batch2.push({
        id: entry.id,
        entry_id: entry.id,
        category: entry.category,
        variant_label: entry.name,
        aspect_ratio: aspectRatioForEntry(entry, '16:9'),
        target_file: `/assets/examples/${entry.id}.webp`,
        prompt: entry.example_prompt.trim(),
      });
    }
  }

  return {
    version: 1,
    catalogue_version: siteData.manifest?.catalogue_version || '0.0.0',
    model_policy: 'Google Flow newest Nano Banana image model (0 credits)',
    batch1_count: batch1.length,
    batch2_count: batch2.length,
    total_count: batch1.length + batch2.length,
    batch1,
    batch2,
  };
}

/**
 * Load site data, build media briefs, and write JSON queue to disk.
 * @param {{
 *   catalogueDir?: string,
 *   manifestPath?: string,
 *   outPath?: string
 * }} [options]
 */
export function writeMediaBriefs({
  catalogueDir = path.join(REPO_ROOT, 'data/catalogue'),
  manifestPath = path.join(REPO_ROOT, 'data/catalogue-manifest.json'),
  outPath = path.join(REPO_ROOT, 'data/media-briefs.json'),
} = {}) {
  const siteData = loadSiteData({ catalogueDir, manifestPath });
  const briefs = buildMediaBriefs(siteData);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, `${JSON.stringify(briefs, null, 2)}\n`, 'utf8');
  return briefs;
}

function parseCliArgs(argv) {
  let outPath = path.join(REPO_ROOT, 'data/media-briefs.json');
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--out' && argv[i + 1]) {
      outPath = path.resolve(process.cwd(), argv[i + 1]);
      i += 1;
    } else if (arg.startsWith('--out=')) {
      outPath = path.resolve(process.cwd(), arg.slice('--out='.length));
    }
  }
  return { outPath };
}

function main() {
  const { outPath } = parseCliArgs(process.argv.slice(2));
  const briefs = writeMediaBriefs({ outPath });
  console.log(
    `Wrote ${briefs.total_count} media briefs (Batch 1: ${briefs.batch1_count}, Batch 2: ${briefs.batch2_count}, catalogue v${briefs.catalogue_version}) to ${path.relative(REPO_ROOT, outPath) || outPath}`
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
