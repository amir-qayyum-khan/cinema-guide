import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeHtml,
  escapeAttr,
  techniqueUrl,
  categoryUrl,
  toolUrl,
  formatIsoDate,
  joinHtml,
} from '../src/html.mjs';

describe('html helpers and URL builders', () => {
  it('escapes HTML special characters in text and attributes', () => {
    const raw = `<script>alert("xss" & 'test')</script>`;
    const expected = '&lt;script&gt;alert(&quot;xss&quot; &amp; &#39;test&#39;)&lt;/script&gt;';
    assert.equal(escapeHtml(raw), expected);
    assert.equal(escapeAttr(raw), expected);
    assert.equal(escapeHtml(null), '');
    assert.equal(escapeHtml(undefined), '');
    assert.equal(escapeHtml(42), '42');
  });

  it('builds root-relative category and technique URLs with trailing slashes', () => {
    assert.equal(categoryUrl('lighting'), '/techniques/lighting/');
    assert.equal(
      techniqueUrl({ category: 'lighting', id: 'light-three-point' }),
      '/techniques/lighting/light-three-point/'
    );
    assert.equal(
      techniqueUrl({ category: 'emotions', id: 'emo-tension' }),
      '/emotions/#emo-tension'
    );
    assert.equal(
      techniqueUrl({ category: 'failures', id: 'fail-faces-smear-wide' }),
      '/mistakes/#fail-faces-smear-wide'
    );
  });

  it('builds root-relative tool URLs with trailing slashes', () => {
    assert.equal(toolUrl('kling'), '/tools/kling/');
    assert.equal(toolUrl('flow'), '/tools/flow/');
    assert.equal(toolUrl('runway'), '/tools/runway/');
    assert.equal(toolUrl('general'), '/tools/');
    assert.equal(toolUrl(''), '/tools/');
  });

  it('formats ISO YYYY-MM-DD dates deterministically in UTC and rejects invalid dates', () => {
    assert.equal(formatIsoDate('2026-12-13'), '13 Dec 2026');
    assert.equal(formatIsoDate('2026-01-05'), '5 Jan 2026');
    assert.equal(formatIsoDate('2026-02-30'), '');
    assert.equal(formatIsoDate('not-a-date'), '');
    assert.equal(formatIsoDate(''), '');
  });

  it('joins non-empty HTML fragments cleanly', () => {
    assert.equal(joinHtml(['<p>', null, 'Hello', false, undefined, '</p>']), '<p>Hello</p>');
  });
});
