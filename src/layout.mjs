import { SITE_TITLE, SITE_URL, SKILL_REPO_URL, TECHNIQUE_CATEGORIES } from './config.mjs';
import { categoryUrl, escapeAttr, escapeHtml } from './html.mjs';

export const NAV_ITEMS = [
  { key: 'techniques', label: 'Techniques', href: '/techniques/' },
  { key: 'tools', label: 'Tools', href: '/tools/' },
  { key: 'emotions', label: 'Emotion Map', href: '/emotions/' },
  { key: 'mistakes', label: 'Mistakes', href: '/mistakes/' },
  { key: 'multi-shot', label: 'Multi-Shot', href: '/multi-shot/' },
  { key: 'glossary', label: 'Glossary', href: '/glossary/' },
  { key: 'skill', label: '/cinema Skill', href: '/skill/' },
];

function renderBrandMark() {
  return (
    '<svg class="brand-mark" viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">' +
    '<rect width="32" height="32" rx="6" fill="#0E0F12"/>' +
    '<path d="M7 11V7H11M21 7H25V11M7 21V25H11M21 25H25V21" fill="none" stroke="#E8A44C" stroke-width="2" stroke-linecap="square"/>' +
    '<circle cx="16" cy="16" r="4" fill="none" stroke="#5BC0BE" stroke-width="1.6"/>' +
    '</svg>'
  );
}

function renderBreadcrumbs(breadcrumbs) {
  if (!Array.isArray(breadcrumbs) || breadcrumbs.length === 0) {
    return '';
  }
  const items = breadcrumbs
    .map((crumb, idx) => {
      const isLast = idx === breadcrumbs.length - 1;
      if (!isLast && crumb.href) {
        return `<li><a href="${escapeAttr(crumb.href)}">${escapeHtml(crumb.label)}</a></li>`;
      }
      return `<li><span aria-current="page">${escapeHtml(crumb.label)}</span></li>`;
    })
    .join('');

  return (
    '<div class="container">' +
    '<nav class="breadcrumbs" aria-label="Breadcrumb">' +
    `<ol class="breadcrumb-list">${items}</ol>` +
    '</nav>' +
    '</div>'
  );
}

function buildBreadcrumbSchema(breadcrumbs, canonicalUrl) {
  if (!Array.isArray(breadcrumbs) || breadcrumbs.length === 0) {
    return null;
  }
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs.map((crumb, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: crumb.label,
      item: crumb.href
        ? `${SITE_URL}${crumb.href.startsWith('/') ? crumb.href : `/${crumb.href}`}`
        : canonicalUrl,
    })),
  };
}

function renderJsonLdScripts(items) {
  const list = Array.isArray(items) ? items : items ? [items] : [];
  return list
    .filter(Boolean)
    .map((item) => `<script type="application/ld+json">${JSON.stringify(item).replace(/</g, '\\u003c')}</script>`)
    .join('');
}

function resolveOgImageUrl(ogImage) {
  const pathOrUrl = ogImage || '/assets/og-default.png';
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  return `${SITE_URL}${pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`}`;
}

function renderTechniquesDropdown(siteData, activeNav, normalizedPath) {
  const totalTechniques = [...(siteData?.categories?.values() || [])].reduce(
    (sum, list) => sum + list.length,
    0
  );
  const isActive = activeNav === 'techniques' || activeNav === 'movements';
  const categoryItems = TECHNIQUE_CATEGORIES.map((cat) => {
    const href = categoryUrl(cat.slug);
    const count = siteData?.categories?.get(cat.slug)?.length || 0;
    const current = normalizedPath === href ? ' aria-current="page"' : '';
    return (
      '<li>' +
      `<a class="nav-dropdown-item" href="${escapeAttr(href)}"${current}>` +
      `<span>${escapeHtml(cat.title)}</span>` +
      `<span class="nav-dropdown-count">${count}</span>` +
      '</a>' +
      '</li>'
    );
  }).join('');

  return (
    '<li>' +
    '<details class="nav-dropdown">' +
    `<summary class="nav-link nav-dropdown-toggle"${isActive ? ' data-active="true"' : ''}>` +
    '<span>Techniques</span>' +
    '<svg class="nav-caret" viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">' +
    '<path d="M3 4.5 6 7.5 9 4.5" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>' +
    '</summary>' +
    '<div class="nav-dropdown-panel">' +
    '<div class="nav-dropdown-featured">' +
    `<a class="nav-dropdown-item nav-dropdown-item--featured" href="/techniques/"${normalizedPath === '/techniques/' ? ' aria-current="page"' : ''}>` +
    '<span>All Techniques</span>' +
    `<span class="nav-dropdown-count">${totalTechniques}</span>` +
    '</a>' +
    `<a class="nav-dropdown-item nav-dropdown-item--featured" href="/movements/"${normalizedPath === '/movements/' ? ' aria-current="page"' : ''}>` +
    '<span>Movement Field Guide</span>' +
    '<span class="nav-dropdown-count">Guide</span>' +
    '</a>' +
    '</div>' +
    `<ul class="nav-dropdown-list">${categoryItems}</ul>` +
    '</div>' +
    '</details>' +
    '</li>'
  );
}

function renderMobileTechniquesSubmenu(siteData, activeNav, normalizedPath) {
  const totalTechniques = [...(siteData?.categories?.values() || [])].reduce(
    (sum, list) => sum + list.length,
    0
  );
  const isActive = activeNav === 'techniques' || activeNav === 'movements';
  const categoryItems = TECHNIQUE_CATEGORIES.map((cat) => {
    const href = categoryUrl(cat.slug);
    const count = siteData?.categories?.get(cat.slug)?.length || 0;
    const current = normalizedPath === href ? ' aria-current="page"' : '';
    return (
      '<li>' +
      `<a href="${escapeAttr(href)}"${current}>` +
      `<span>${escapeHtml(cat.title)}</span>` +
      `<span class="nav-dropdown-count">${count}</span>` +
      '</a>' +
      '</li>'
    );
  }).join('');

  return (
    '<li>' +
    `<details class="nav-drawer-sub"${isActive ? ' open' : ''}>` +
    `<summary class="nav-drawer-sub-toggle"${isActive ? ' data-active="true"' : ''}>` +
    '<span>Techniques</span>' +
    '<svg class="nav-caret" viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">' +
    '<path d="M3 4.5 6 7.5 9 4.5" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>' +
    '</summary>' +
    '<ul class="nav-drawer-sub-list">' +
    `<li><a href="/techniques/"${normalizedPath === '/techniques/' ? ' aria-current="page"' : ''}><span>All Techniques</span><span class="nav-dropdown-count">${totalTechniques}</span></a></li>` +
    `<li><a href="/movements/"${normalizedPath === '/movements/' ? ' aria-current="page"' : ''}><span>Movement Field Guide</span><span class="nav-dropdown-count">Guide</span></a></li>` +
    categoryItems +
    '</ul>' +
    '</details>' +
    '</li>'
  );
}

/**
 * Render the shared accessible HTML page shell.
 * @param {{
 *   title: string,
 *   rawTitle?: string,
 *   description: string,
 *   canonicalPath?: string,
 *   activeNav?: string,
 *   ogType?: string,
 *   ogImage?: string,
 *   jsonLd?: object | object[],
 *   breadcrumbs?: Array<{ label: string, href?: string }>,
 *   bodyHtml: string,
 *   siteData: import('./catalogue.mjs').SiteData
 * }} options
 * @returns {string}
 */
export function renderPage({
  title,
  rawTitle = '',
  description,
  canonicalPath = '/',
  activeNav = '',
  ogType = 'website',
  ogImage = '',
  jsonLd = [],
  breadcrumbs = [],
  bodyHtml = '',
  siteData,
}) {
  const fullTitle = rawTitle || (title ? `${title} — ${SITE_TITLE}` : SITE_TITLE);
  const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`;
  const canonicalUrl = `${SITE_URL}${normalizedPath}`;
  const ogImageUrl = resolveOgImageUrl(ogImage);
  const version = siteData?.manifest?.catalogue_version || '0.1.0';
  const breadcrumbSchema = buildBreadcrumbSchema(breadcrumbs, canonicalUrl);
  const pageSchemas = Array.isArray(jsonLd) ? jsonLd : jsonLd ? [jsonLd] : [];
  const allSchemas = breadcrumbSchema ? [breadcrumbSchema, ...pageSchemas] : pageSchemas;
  const jsonLdHtml = renderJsonLdScripts(allSchemas);

  const desktopLinks = NAV_ITEMS.map((item) => {
    if (item.key === 'techniques') {
      return renderTechniquesDropdown(siteData, activeNav, normalizedPath);
    }
    const current = item.key === activeNav ? ' aria-current="page"' : '';
    return `<li><a class="nav-link" href="${escapeAttr(item.href)}"${current}>${escapeHtml(item.label)}</a></li>`;
  }).join('');

  const mobileLinks = NAV_ITEMS.map((item) => {
    if (item.key === 'techniques') {
      return renderMobileTechniquesSubmenu(siteData, activeNav, normalizedPath);
    }
    const current = item.key === activeNav ? ' aria-current="page"' : '';
    return `<li><a href="${escapeAttr(item.href)}"${current}>${escapeHtml(item.label)}</a></li>`;
  }).join('');

  return (
    '<!DOCTYPE html><html lang="en">' +
    '<head>' +
    '<meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    `<title>${escapeHtml(fullTitle)}</title>` +
    `<meta name="description" content="${escapeAttr(description)}">` +
    `<link rel="canonical" href="${escapeAttr(canonicalUrl)}">` +
    `<meta property="og:title" content="${escapeAttr(fullTitle)}">` +
    `<meta property="og:description" content="${escapeAttr(description)}">` +
    `<meta property="og:type" content="${escapeAttr(ogType)}">` +
    `<meta property="og:site_name" content="${escapeAttr(SITE_TITLE)}">` +
    `<meta property="og:url" content="${escapeAttr(canonicalUrl)}">` +
    `<meta property="og:image" content="${escapeAttr(ogImageUrl)}">` +
    '<meta name="twitter:card" content="summary_large_image">' +
    `<meta name="twitter:title" content="${escapeAttr(fullTitle)}">` +
    `<meta name="twitter:description" content="${escapeAttr(description)}">` +
    `<meta name="twitter:image" content="${escapeAttr(ogImageUrl)}">` +
    '<meta name="theme-color" content="#0E0F12">' +
    '<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">' +
    '<link rel="icon" href="/assets/favicon-48.png" sizes="48x48" type="image/png">' +
    '<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png" sizes="180x180">' +
    '<link rel="manifest" href="/manifest.webmanifest">' +
    jsonLdHtml +
    "<script>\ntry{var t=localStorage.getItem('cinema-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;}catch(e){}\n</script>" +
    '<link rel="stylesheet" href="/css/tokens.css">' +
    '<link rel="stylesheet" href="/css/base.css">' +
    '<link rel="stylesheet" href="/css/components.css">' +
    '</head>' +
    '<body>' +
    '<a class="skip-link" href="#main-content">Skip to main content</a>' +
    '<header class="site-header">' +
    '<div class="container nav-inner">' +
    `<a class="site-brand" href="/">${renderBrandMark()}<span>${escapeHtml(SITE_TITLE)}</span></a>` +
    '<nav class="nav-primary" aria-label="Primary">' +
    `<ul class="nav-links">${desktopLinks}</ul>` +
    '</nav>' +
    '<div class="nav-actions">' +
    `<a class="btn btn-ghost nav-github" href="${escapeAttr(SKILL_REPO_URL)}" target="_blank" rel="noopener noreferrer">GitHub</a>` +
    '<button type="button" class="theme-toggle" data-theme-toggle aria-pressed="false" aria-label="Light theme">' +
    '<svg class="theme-icon theme-icon-sun" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">' +
    '<circle cx="8" cy="8" r="3"/>' +
    '<path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" stroke-linecap="round"/>' +
    '</svg>' +
    '<svg class="theme-icon theme-icon-moon" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">' +
    '<path d="M13.5 9.8A5.8 5.8 0 0 1 6.2 2.5a5.8 5.8 0 1 0 7.3 7.3Z" stroke-linejoin="round"/>' +
    '</svg>' +
    '<span class="theme-toggle-label">Theme</span>' +
    '</button>' +
    '<details class="nav-drawer">' +
    '<summary class="nav-drawer-toggle">Menu</summary>' +
    '<div class="nav-drawer-panel">' +
    `<nav aria-label="Mobile navigation"><ul class="nav-drawer-list">${mobileLinks}` +
    `<li><a href="${escapeAttr(SKILL_REPO_URL)}" target="_blank" rel="noopener noreferrer">GitHub Skill Repo</a></li>` +
    '</ul></nav>' +
    '</div>' +
    '</details>' +
    '</div>' +
    '</div>' +
    '</header>' +
    `<main id="main-content" tabindex="-1" class="page-shell">${renderBreadcrumbs(breadcrumbs)}${bodyHtml}</main>` +
    '<div id="copy-status" role="status" aria-live="polite" class="sr-only"></div>' +
    '<footer class="site-footer">' +
    '<div class="container footer-inner">' +
    `<div class="footer-links"><span>Catalogue <code>v${escapeHtml(version)}</code></span>` +
    `<a href="${escapeAttr(SKILL_REPO_URL)}" target="_blank" rel="noopener noreferrer">cinema-skill repository</a>` +
    '<a href="/skill/">/cinema Skill</a></div>' +
    '<div class="license-badges">' +
    '<span class="license-badge">Code: MIT</span>' +
    '<span class="license-badge">Content: CC BY 4.0</span>' +
    '</div>' +
    '</div>' +
    '</footer>' +
    '<script type="module" src="/js/site.js"></script>' +
    '</body>' +
    '</html>'
  );
}
