import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SITE_DOMAIN } from '../src/config.mjs';

const REPO_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const REQUIRED_ROOT_FILES = [
  'CNAME',
  '.nojekyll',
  '404.html',
  'robots.txt',
  'sitemap.xml',
  'llms.txt',
  'llms-full.txt',
  'catalogue.json',
  'manifest.webmanifest',
];
const EXTERNAL_SCHEME_RE = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

function collectFiles(dir, extFilter, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, extFilter, out);
    } else if (entry.isFile() && (!extFilter || entry.name.toLowerCase().endsWith(extFilter))) {
      out.push(full);
    }
  }
  return out;
}

function stripNonHtmlBodies(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<style\b([^>]*)>[\s\S]*?<\/style>/gi, '<style$1></style>')
    .replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi, '<script$1></script>');
}

function decodeHtmlAttr(val) {
  return val
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function extractAttr(tagHtml, attrName) {
  const re = new RegExp(`\\b${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i');
  const m = tagHtml.match(re);
  if (!m) return null;
  return decodeHtmlAttr(m[1] ?? m[2] ?? '');
}

function extractIds(cleanedHtml) {
  const ids = new Set();
  const re = /\bid\s*=\s*(?:"([^"]+)"|'([^']+)')/gi;
  let match;
  while ((match = re.exec(cleanedHtml)) !== null) {
    ids.add(decodeHtmlAttr(match[1] ?? match[2]));
  }
  return ids;
}

function resolveTargetFile(rootDir, fromHtmlFile, refPath) {
  let cleanPath = refPath;
  try {
    cleanPath = decodeURIComponent(refPath);
  } catch {
    // Keep raw path if percent-encoding is malformed; fs check will report if missing
  }

  let candidate;
  if (cleanPath.startsWith('/')) {
    candidate = path.resolve(rootDir, cleanPath.replace(/^\/+/, ''));
  } else {
    candidate = path.resolve(path.dirname(fromHtmlFile), cleanPath);
  }

  if (candidate !== rootDir && !candidate.startsWith(`${rootDir}${path.sep}`)) {
    return null;
  }

  if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    candidate = path.join(candidate, 'index.html');
  }

  return candidate;
}

/**
 * Crawl built `dist/` HTML files for broken internal links, missing `#fragment` anchors,
 * missing local assets, and required GitHub Pages root artifacts.
 * @param {string} [distDir]
 * @returns {{
 *   ok: boolean,
 *   errors: string[],
 *   stats: { htmlFiles: number, checkedLinks: number, checkedAnchors: number, checkedAssets: number }
 * }}
 */
export function checkDistLinks(distDir = path.join(REPO_ROOT, 'dist')) {
  const rootDir = path.resolve(distDir);
  /** @type {string[]} */
  const errors = [];
  const stats = { htmlFiles: 0, checkedLinks: 0, checkedAnchors: 0, checkedAssets: 0 };

  if (!fs.existsSync(rootDir) || !fs.statSync(rootDir).isDirectory()) {
    return { ok: false, errors: [`dist directory not found: ${rootDir}`], stats };
  }

  for (const filename of REQUIRED_ROOT_FILES) {
    const full = path.join(rootDir, filename);
    if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
      errors.push(`Missing required GitHub Pages root file: ${filename}`);
    }
  }

  const cnamePath = path.join(rootDir, 'CNAME');
  if (fs.existsSync(cnamePath) && fs.statSync(cnamePath).isFile()) {
    const actualCname = fs.readFileSync(cnamePath, 'utf8').trim();
    if (actualCname !== SITE_DOMAIN) {
      errors.push(`Invalid CNAME content: expected "${SITE_DOMAIN}", got "${actualCname}"`);
    }
  }

  const htmlFiles = collectFiles(rootDir, '.html').sort();
  stats.htmlFiles = htmlFiles.length;

  /** @type {Map<string, string>} */
  const cleanedByFile = new Map();
  /** @type {Map<string, Set<string>>} */
  const idsByFile = new Map();

  for (const file of htmlFiles) {
    const raw = fs.readFileSync(file, 'utf8');
    const cleaned = stripNonHtmlBodies(raw);
    cleanedByFile.set(file, cleaned);
    idsByFile.set(file, extractIds(cleaned));
  }

  for (const file of htmlFiles) {
    const relFile = path.relative(rootDir, file) || file;
    const cleaned = cleanedByFile.get(file);
    const tagRe = /<(a|link|area|img|script|source|video|audio|iframe)\b[^>]*>/gi;
    let tagMatch;

    while ((tagMatch = tagRe.exec(cleaned)) !== null) {
      const tagName = tagMatch[1].toLowerCase();
      const tagHtml = tagMatch[0];

      const refs = [];
      if (tagName === 'a' || tagName === 'area' || tagName === 'link') {
        const href = extractAttr(tagHtml, 'href');
        if (href !== null) refs.push({ attr: 'href', value: href, isAsset: tagName === 'link' });
      }
      if (tagName === 'img' || tagName === 'script' || tagName === 'source' || tagName === 'video' || tagName === 'audio' || tagName === 'iframe') {
        const src = extractAttr(tagHtml, 'src');
        if (src !== null) refs.push({ attr: 'src', value: src, isAsset: true });
      }
      if (tagName === 'video') {
        const poster = extractAttr(tagHtml, 'poster');
        if (poster !== null) refs.push({ attr: 'poster', value: poster, isAsset: true });
      }

      for (const ref of refs) {
        const rawRef = ref.value.trim();
        if (!rawRef || EXTERNAL_SCHEME_RE.test(rawRef)) {
          continue;
        }

        if (ref.isAsset) {
          stats.checkedAssets += 1;
        } else {
          stats.checkedLinks += 1;
        }

        const hashIdx = rawRef.indexOf('#');
        const beforeHash = hashIdx === -1 ? rawRef : rawRef.slice(0, hashIdx);
        const fragmentRaw = hashIdx === -1 ? '' : rawRef.slice(hashIdx + 1);
        const pathOnly = beforeHash.split('?')[0];

        const targetFile = pathOnly === '' ? file : resolveTargetFile(rootDir, file, pathOnly);
        if (!targetFile) {
          errors.push(`${relFile}: ${ref.attr}="${rawRef}" escapes dist directory`);
          continue;
        }

        if (!fs.existsSync(targetFile) || !fs.statSync(targetFile).isFile()) {
          errors.push(`${relFile}: broken ${ref.attr}="${rawRef}" (missing ${path.relative(rootDir, targetFile)})`);
          continue;
        }

        if (fragmentRaw !== '') {
          stats.checkedAnchors += 1;
          let fragment = fragmentRaw;
          try {
            fragment = decodeURIComponent(fragmentRaw);
          } catch {
            // Fall back to literal fragment
          }
          const targetIds = idsByFile.get(targetFile);
          if (!targetIds || !targetIds.has(fragment)) {
            errors.push(`${relFile}: broken fragment ${ref.attr}="${rawRef}" (missing id="${fragment}")`);
          }
        }
      }
    }
  }

  return { ok: errors.length === 0, errors, stats };
}

function parseCliArgs(argv) {
  let distDir = path.join(REPO_ROOT, 'dist');
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dist' && argv[i + 1]) {
      distDir = path.resolve(process.cwd(), argv[i + 1]);
      i += 1;
    } else if (arg.startsWith('--dist=')) {
      distDir = path.resolve(process.cwd(), arg.slice('--dist='.length));
    }
  }
  return { distDir };
}

function main() {
  const { distDir } = parseCliArgs(process.argv.slice(2));
  const res = checkDistLinks(distDir);
  if (!res.ok) {
    for (const err of res.errors) {
      console.error(`ERROR: ${err}`);
    }
    console.error(`Link check failed with ${res.errors.length} error(s) across ${res.stats.htmlFiles} HTML files.`);
    process.exit(1);
  }
  console.log(
    `Link check passed: ${res.stats.htmlFiles} HTML files, ${res.stats.checkedLinks} links, ${res.stats.checkedAnchors} anchors, ${res.stats.checkedAssets} assets.`
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
