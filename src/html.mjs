const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Escape HTML special characters for safe text interpolation.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Escape HTML attribute values safely.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeAttr(value) {
  return escapeHtml(value);
}

/**
 * Build root-relative category index URL with trailing slash.
 * @param {string} slug
 * @returns {string}
 */
export function categoryUrl(slug) {
  return `/techniques/${encodeURIComponent(slug)}/`;
}

/**
 * Build root-relative URL for any catalogue entry (technique, emotion, or failure).
 * @param {{ category: string, id: string }} entry
 * @returns {string}
 */
export function techniqueUrl(entry) {
  if (entry.category === 'emotions') {
    return `/emotions/#${encodeURIComponent(entry.id)}`;
  }
  if (entry.category === 'failures') {
    return `/mistakes/#${encodeURIComponent(entry.id)}`;
  }
  return `/techniques/${encodeURIComponent(entry.category)}/${encodeURIComponent(entry.id)}/`;
}

/**
 * Build root-relative URL for a tool guide page.
 * @param {string} toolKey
 * @returns {string}
 */
export function toolUrl(toolKey) {
  if (!toolKey || toolKey === 'general') {
    return '/tools/';
  }
  return `/tools/${encodeURIComponent(toolKey)}/`;
}

/**
 * Format a YYYY-MM-DD date deterministically in UTC (e.g. "13 Dec 2026").
 * @param {string} iso
 * @returns {string}
 */
export function formatIsoDate(iso) {
  if (typeof iso !== 'string') return '';
  const match = ISO_DATE_RE.exec(iso.trim());
  if (!match) return '';

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return '';

  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return '';
  }

  return `${day} ${MONTHS_SHORT[month - 1]} ${year}`;
}

/**
 * Concatenate non-empty HTML fragment strings.
 * @param {Array<string | null | undefined | false>} parts
 * @returns {string}
 */
export function joinHtml(parts) {
  return parts.filter((part) => typeof part === 'string' && part.length > 0).join('');
}
