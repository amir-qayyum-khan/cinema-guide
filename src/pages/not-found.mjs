import { renderPage } from '../layout.mjs';

/**
 * Render the 404 Not Found page (`/404.html`).
 * @param {import('../catalogue.mjs').SiteData} siteData
 * @returns {string}
 */
export function renderNotFoundPage(siteData) {
  const bodyHtml =
    '<div class="container">' +
    '<section class="not-found" aria-labelledby="not-found-heading">' +
    '<span class="badge badge-conflict">404 · Frame Missing</span>' +
    '<h1 id="not-found-heading">Page not found</h1>' +
    '<p class="page-lead">That path is outside the frame. Jump back to the home guide, browse all cinematography categories, or search the alphabetical glossary.</p>' +
    '<div class="hero-actions">' +
    '<a class="btn btn-primary" href="/">Go to Home</a>' +
    '<a class="btn btn-secondary" href="/techniques/">Browse Techniques</a>' +
    '<a class="btn btn-ghost" href="/glossary/">Open Glossary</a>' +
    '</div>' +
    '</section>' +
    '</div>';

  return renderPage({
    title: 'Page Not Found',
    description: 'The requested page could not be found in Cinema for AI Creators.',
    canonicalPath: '/404.html',
    activeNav: '',
    bodyHtml,
    siteData,
  });
}
