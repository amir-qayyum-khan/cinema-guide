import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

const API_KEY_PATTERNS = [
  /AIza[0-9A-Za-z_-]{35}/,
  /\bsk-[A-Za-z0-9]{16,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /api[_-]?key\s*[:=]\s*['"][^'"]{8,}['"]/i,
];

const TRACKER_RE = /\b(?:googletagmanager|google-analytics|plausible\.io|posthog|mixpanel|hotjar)\b|\bgtag\s*\(/i;
const EXTERNAL_FETCH_RE = /\bfetch\s*\(\s*['"`]https?:\/\//i;
const EXTERNAL_SCRIPT_RE = /<script\b[^>]*\bsrc\s*=\s*["']\s*(?:https?:)?\/\/[^"']*["']/i;
const REMOTE_CSS_IMPORT_RE = /@import\s+(?:url\s*\(\s*)?['"]?\s*(?:https?:)?\/\//i;

function collectFiles(dir, predicate, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, predicate, out);
    } else if (entry.isFile() && predicate(entry.name, full)) {
      out.push(full);
    }
  }
  return out;
}

function getAttr(tagHtml, attrName) {
  const re = new RegExp(`\\b${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i');
  const m = tagHtml.match(re);
  if (!m) return null;
  return m[1] ?? m[2] ?? '';
}

function stripAriaHiddenElements(html) {
  let prev;
  let curr = html;
  const re = /<([a-z0-9-]+)\b[^>]*\baria-hidden\s*=\s*(?:"true"|'true')[^>]*>[\s\S]*?<\/\1>/gi;
  do {
    prev = curr;
    curr = curr.replace(re, '');
  } while (curr !== prev);
  return curr;
}

function checkSecurityPatterns(relFile, content, errors, { checkExternalScript = false } = {}) {
  if (checkExternalScript && EXTERNAL_SCRIPT_RE.test(content)) {
    errors.push(`${relFile}: disallowed external <script src="http...">`);
  }
  if (EXTERNAL_FETCH_RE.test(content)) {
    errors.push(`${relFile}: disallowed external fetch("http...") call`);
  }
  for (const re of API_KEY_PATTERNS) {
    if (re.test(content)) {
      errors.push(`${relFile}: potential embedded API key literal detected`);
      break;
    }
  }
  if (TRACKER_RE.test(content)) {
    errors.push(`${relFile}: disallowed third-party analytics or tracking reference`);
  }
}

function checkCssBracesAndImports(relFile, css, errors) {
  if (REMOTE_CSS_IMPORT_RE.test(css)) {
    errors.push(`${relFile}: disallowed remote CSS @import`);
  }

  let depth = 0;
  let inComment = false;
  let quote = null;

  for (let i = 0; i < css.length; i += 1) {
    const ch = css[i];
    const next = css[i + 1];

    if (inComment) {
      if (ch === '*' && next === '/') {
        inComment = false;
        i += 1;
      }
      continue;
    }

    if (quote) {
      if (ch === '\\') {
        i += 1;
        continue;
      }
      if (ch === quote) {
        quote = null;
      }
      continue;
    }

    if (ch === '/' && next === '*') {
      inComment = true;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth < 0) {
        errors.push(`${relFile}: unbalanced braces (unexpected '}')`);
        return;
      }
    }
  }

  if (depth !== 0) {
    errors.push(`${relFile}: unbalanced braces (remaining depth ${depth})`);
  }
}

function checkHtmlFile(relFile, html, errors, stats) {
  if (!/<html\b[^>]*\blang\s*=\s*(?:"en"|'en')/i.test(html)) {
    errors.push(`${relFile}: missing <html lang="en">`);
  }

  const metaTags = html.match(/<meta\b[^>]*>/gi) || [];
  const hasViewport = metaTags.some((tag) => {
    const name = getAttr(tag, 'name');
    const content = getAttr(tag, 'content');
    return (
      name?.toLowerCase() === 'viewport' &&
      Boolean(content && /width\s*=\s*device-width/i.test(content) && /initial-scale\s*=\s*1\b/i.test(content))
    );
  });
  if (!hasViewport) {
    errors.push(`${relFile}: missing mobile viewport meta (width=device-width, initial-scale=1)`);
  }

  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  if (!titleMatch || !titleMatch[1].replace(/<[^>]*>/g, '').trim()) {
    errors.push(`${relFile}: missing or empty <title>`);
  }

  if (!/<a\b[^>]*\bhref\s*=\s*(?:"#main-content"|'#main-content')/i.test(html)) {
    errors.push(`${relFile}: missing skip link to #main-content`);
  }

  if (!/<main\b[^>]*\bid\s*=\s*(?:"main-content"|'main-content')/i.test(html)) {
    errors.push(`${relFile}: missing <main id="main-content"> landmark`);
  }

  const bodyStripped = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');

  const h1Matches = bodyStripped.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) || [];
  if (h1Matches.length !== 1) {
    errors.push(`${relFile}: expected exactly 1 <h1>, found ${h1Matches.length}`);
  } else if (!h1Matches[0].replace(/<[^>]*>/g, '').trim()) {
    errors.push(`${relFile}: empty <h1> heading`);
  }

  const headingLevels = [...bodyStripped.matchAll(/<h([1-6])\b/gi)].map((m) => Number(m[1]));
  for (let i = 1; i < headingLevels.length; i += 1) {
    if (headingLevels[i] > headingLevels[i - 1] + 1) {
      errors.push(
        `${relFile}: skipped heading level (<h${headingLevels[i - 1]}> followed by <h${headingLevels[i]}>)`
      );
      break;
    }
  }

  const imgTags = bodyStripped.match(/<img\b[^>]*>/gi) || [];
  for (const img of imgTags) {
    stats.checkedImages += 1;
    const alt = getAttr(img, 'alt');
    const width = getAttr(img, 'width');
    const height = getAttr(img, 'height');
    if (!alt || !alt.trim()) {
      errors.push(`${relFile}: <img> missing non-empty alt attribute`);
    }
    if (!width || !/^[1-9]\d*$/.test(width.trim())) {
      errors.push(`${relFile}: <img> missing positive numeric width attribute`);
    }
    if (!height || !/^[1-9]\d*$/.test(height.trim())) {
      errors.push(`${relFile}: <img> missing positive numeric height attribute`);
    }
  }

  const svgRe = /<svg\b([^>]*)>([\s\S]*?)<\/svg>/gi;
  let svgMatch;
  while ((svgMatch = svgRe.exec(bodyStripped)) !== null) {
    const svgAttrs = svgMatch[1];
    const svgBody = svgMatch[2];
    const role = getAttr(`<svg ${svgAttrs}>`, 'role');
    if (role?.toLowerCase() === 'img') {
      stats.checkedSvgs += 1;
      const labelledBy = getAttr(`<svg ${svgAttrs}>`, 'aria-labelledby');
      if (!labelledBy || !labelledBy.trim()) {
        errors.push(`${relFile}: <svg role="img"> missing non-empty aria-labelledby`);
      }
      const svgTitle = svgBody.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
      if (!svgTitle || !svgTitle[1].replace(/<[^>]*>/g, '').trim()) {
        errors.push(`${relFile}: <svg role="img"> missing non-empty <title>`);
      }
    }
  }

  const btnRe = /<button\b([^>]*)>([\s\S]*?)<\/button>/gi;
  let btnMatch;
  while ((btnMatch = btnRe.exec(bodyStripped)) !== null) {
    stats.checkedButtons += 1;
    const btnOpen = `<button ${btnMatch[1]}>`;
    const btnType = getAttr(btnOpen, 'type');
    if (btnType !== 'button' && btnType !== 'submit') {
      errors.push(`${relFile}: <button> missing explicit type="button" or type="submit"`);
    }
    const ariaLabel = getAttr(btnOpen, 'aria-label');
    const ariaLabelledBy = getAttr(btnOpen, 'aria-labelledby');
    const visibleText = stripAriaHiddenElements(btnMatch[2]).replace(/<[^>]*>/g, '').trim();
    if (!visibleText && !(ariaLabel && ariaLabel.trim()) && !(ariaLabelledBy && ariaLabelledBy.trim())) {
      errors.push(`${relFile}: <button> missing accessible name`);
    }
  }

  checkSecurityPatterns(relFile, html, errors, { checkExternalScript: true });
}

/**
 * Run static accessibility, mobile meta, CSS brace, and security checks on `dist/`.
 * @param {string} [distDir]
 * @returns {{
 *   ok: boolean,
 *   errors: string[],
 *   stats: {
 *     htmlFiles: number,
 *     jsFiles: number,
 *     cssFiles: number,
 *     checkedImages: number,
 *     checkedSvgs: number,
 *     checkedButtons: number
 *   }
 * }}
 */
export function checkDistA11y(distDir = path.join(REPO_ROOT, 'dist')) {
  const rootDir = path.resolve(distDir);
  /** @type {string[]} */
  const errors = [];
  const stats = {
    htmlFiles: 0,
    jsFiles: 0,
    cssFiles: 0,
    checkedImages: 0,
    checkedSvgs: 0,
    checkedButtons: 0,
  };

  if (!fs.existsSync(rootDir) || !fs.statSync(rootDir).isDirectory()) {
    return { ok: false, errors: [`dist directory not found: ${rootDir}`], stats };
  }

  const htmlFiles = collectFiles(rootDir, (name) => name.toLowerCase().endsWith('.html')).sort();
  const jsFiles = collectFiles(
    rootDir,
    (name) => name.toLowerCase().endsWith('.js') || name.toLowerCase().endsWith('.mjs')
  ).sort();
  const cssFiles = collectFiles(path.join(rootDir, 'css'), (name) => name.toLowerCase().endsWith('.css')).sort();

  stats.htmlFiles = htmlFiles.length;
  stats.jsFiles = jsFiles.length;
  stats.cssFiles = cssFiles.length;

  for (const file of htmlFiles) {
    const relFile = path.relative(rootDir, file) || file;
    const html = fs.readFileSync(file, 'utf8');
    checkHtmlFile(relFile, html, errors, stats);
  }

  for (const file of jsFiles) {
    const relFile = path.relative(rootDir, file) || file;
    const js = fs.readFileSync(file, 'utf8');
    checkSecurityPatterns(relFile, js, errors, { checkExternalScript: false });
  }

  for (const file of cssFiles) {
    const relFile = path.relative(rootDir, file) || file;
    const css = fs.readFileSync(file, 'utf8');
    checkCssBracesAndImports(relFile, css, errors);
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
  const res = checkDistA11y(distDir);
  if (!res.ok) {
    for (const err of res.errors) {
      console.error(`ERROR: ${err}`);
    }
    console.error(`A11y/security check failed with ${res.errors.length} error(s).`);
    process.exit(1);
  }
  console.log(
    `A11y/security check passed: ${res.stats.htmlFiles} HTML, ${res.stats.cssFiles} CSS, ${res.stats.jsFiles} JS (${res.stats.checkedButtons} buttons, ${res.stats.checkedSvgs} SVGs, ${res.stats.checkedImages} images).`
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
