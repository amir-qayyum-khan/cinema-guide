import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSiteData } from '../src/catalogue.mjs';
import { buildToolPrompts } from '../src/prompt-formatter.mjs';

const FIXTURE_DIR = fileURLToPath(new URL('./fixtures/valid-catalogue', import.meta.url));
const FIXTURE_MANIFEST = path.join(FIXTURE_DIR, 'catalogue-manifest.json');

const NEGATION_PATTERNS = [/\bno\s+\w+/i, /\bwithout\b/i, /\bdo not\b/i, /\bavoid\b/i];
const TAG_SOUP_PATTERNS = [/\b8k\b/i, /\bmasterpiece\b/i, /\bultra[- ]?realistic\b/i];

const fixtureData = loadSiteData({
  catalogueDir: FIXTURE_DIR,
  manifestPath: FIXTURE_MANIFEST,
});

const realData = loadSiteData({ minEntries: 150 });

function countWords(text) {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

describe('buildToolPrompts', () => {
  it('returns an ordered array of 4 tool prompts with required shape', () => {
    const entry = realData.byId.get('light-three-point');
    const results = buildToolPrompts(entry, realData.tools, {});

    assert.equal(results.length, 4);
    assert.deepEqual(
      results.map((r) => r.key),
      ['general', 'kling', 'flow', 'runway']
    );

    for (const item of results) {
      assert.equal(typeof item.label, 'string');
      assert.ok(item.label.length > 0);
      assert.equal(typeof item.prompt, 'string');
      assert.ok(item.prompt.length > 0);
      assert.equal(item.wordCount, countWords(item.prompt));
      assert.match(item.verifiedOn, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(item.note === null || typeof item.note === 'string');
      assert.ok(item.negativePrompt === null || typeof item.negativePrompt === 'string');
    }
  });

  it('uses entry.example_prompt verbatim (trimmed single paragraph) for general', () => {
    const entry = {
      ...fixtureData.byId.get('shot-close-up'),
      example_prompt: '  Close-up of a watchmaker   adjusting a brass gear,\n  warm lamp light.  ',
    };
    const [general] = buildToolPrompts(entry, fixtureData.tools, {});

    assert.equal(general.key, 'general');
    assert.equal(general.prompt, 'Close-up of a watchmaker adjusting a brass gear, warm lamp light.');
    assert.equal(general.negativePrompt, null);
  });

  it('formats kling with subject & action first, populates negativePrompt when supported, and includes tool_notes', () => {
    const entry = realData.byId.get('light-three-point');
    const results = buildToolPrompts(entry, realData.tools, {});
    const kling = results.find((r) => r.key === 'kling');

    assert.ok(kling);
    assert.ok(kling.wordCount <= realData.tools.kling.max_words);
    assert.ok(typeof kling.negativePrompt === 'string' && kling.negativePrompt.length > 0);
    const scientistIdx = kling.prompt.toLowerCase().indexOf('scientist');
    const mediumIdx = kling.prompt.toLowerCase().indexOf('medium shot');
    assert.ok(scientistIdx >= 0 && mediumIdx >= 0 && scientistIdx < mediumIdx);

    const truckEntry = realData.byId.get('truck');
    const truckKling = buildToolPrompts(truckEntry, realData.tools, {}).find((r) => r.key === 'kling');
    assert.equal(truckKling.note, truckEntry.tool_notes.kling);

    const noNegTools = {
      ...realData.tools,
      kling: { ...realData.tools.kling, negative_prompt: false },
    };
    const klingNoNeg = buildToolPrompts(entry, noNegTools, {}).find((r) => r.key === 'kling');
    assert.equal(klingNoNeg.negativePrompt, null);
  });

  it('formats flow leading with cinematography phrasing and explicit ambient audio cue', () => {
    const entry = realData.byId.get('locked-off-static');
    const results = buildToolPrompts(entry, realData.tools, {});
    const flow = results.find((r) => r.key === 'flow');

    assert.ok(flow);
    assert.ok(flow.wordCount <= realData.tools.flow.max_words);
    assert.equal(flow.negativePrompt, null);
    assert.equal(flow.note, entry.tool_notes.flow);
    assert.ok(
      flow.prompt.toLowerCase().startsWith(entry.phrasing.toLowerCase().slice(0, 18)),
      `Expected flow prompt to lead with phrasing: ${flow.prompt}`
    );
    assert.match(flow.prompt, /\bAudio:\s+\S+/);
  });

  it('formats runway leading with camera/subject motion verb and separating camera move from subject action', () => {
    const dollyEntry = realData.byId.get('dolly-in');
    const dollyRunway = buildToolPrompts(dollyEntry, realData.tools, {}).find((r) => r.key === 'runway');
    assert.ok(dollyRunway);
    assert.ok(dollyRunway.wordCount <= realData.tools.runway.max_words);
    assert.equal(dollyRunway.negativePrompt, null);
    assert.match(dollyRunway.prompt, /^(The\s+)?[Cc]amera\b.*\bas\b/i);

    const staticEntry = realData.byId.get('locked-off-static');
    const staticRunway = buildToolPrompts(staticEntry, realData.tools, {}).find((r) => r.key === 'runway');
    assert.match(staticRunway.prompt, /camera\s+holds\s+steady|locked-off\s+camera/i);

    const noteEntry = realData.allEntries.find((e) => e.tool_notes?.runway);
    if (noteEntry) {
      const withNote = buildToolPrompts(noteEntry, realData.tools, {}).find((r) => r.key === 'runway');
      assert.equal(withNote.note, noteEntry.tool_notes.runway);
    }
  });

  it('respects curated promptOverrides when provided for entry.id and toolKey', () => {
    const entry = fixtureData.byId.get('shot-close-up');
    const overrides = {
      'shot-close-up': {
        kling: 'A lone violin maker inspects spruce grain in a sunlit workshop, close-up framing, warm side key.',
      },
    };
    const results = buildToolPrompts(entry, fixtureData.tools, overrides);
    const kling = results.find((r) => r.key === 'kling');
    assert.equal(kling.prompt, overrides['shot-close-up'].kling);
    assert.equal(kling.wordCount, countWords(overrides['shot-close-up'].kling));
  });

  it('extracts latest verified_on from tool sources and falls back to entry sources', () => {
    const entry = {
      ...fixtureData.byId.get('shot-close-up'),
      sources: [{ url: 'https://example.com/e', title: 'Entry source', verified_on: '2026-11-01' }],
    };
    const customTools = {
      ...fixtureData.tools,
      kling: {
        ...fixtureData.tools.kling,
        sources: [
          { url: 'https://example.com/1', title: 'Older', verified_on: '2026-10-01' },
          { url: 'https://example.com/2', title: 'Newer', verified_on: '2026-12-10' },
        ],
      },
      runway: {
        ...fixtureData.tools.runway,
        sources: [],
      },
    };

    const results = buildToolPrompts(entry, customTools, {});
    assert.equal(results.find((r) => r.key === 'kling').verifiedOn, '2026-12-10');
    assert.equal(results.find((r) => r.key === 'runway').verifiedOn, '2026-11-01');
  });

  it('strips negations and tag-soup filler from synthetic dirty inputs across all 4 prompts', () => {
    const dirtyEntry = {
      id: 'dirty-test',
      name: 'Dirty Test',
      category: 'lighting',
      definition: 'Test',
      effect: 'Test',
      when_to_use: 'Test',
      phrasing: 'soft window light without flicker, avoid shadows',
      example_prompt:
        'Medium shot of a baker kneading flour on a wooden table, no blur, without shake, do not cut, avoid flicker, 8k, masterpiece, ultra realistic, warm window light.',
      mistakes: [],
      sources: [{ url: 'https://example.com', title: 'Ref', verified_on: '2026-12-13' }],
    };

    const results = buildToolPrompts(dirtyEntry, realData.tools, {});
    for (const item of results) {
      for (const re of NEGATION_PATTERNS) {
        assert.equal(re.test(item.prompt), false, `${item.key} matched negation ${re}: ${item.prompt}`);
      }
      for (const re of TAG_SOUP_PATTERNS) {
        assert.equal(re.test(item.prompt), false, `${item.key} matched tag-soup ${re}: ${item.prompt}`);
      }
    }
  });

  it('strips multi-word negation phrases and enforces max_words on non-general overrides', () => {
    const entry = {
      ...fixtureData.byId.get('shot-close-up'),
      example_prompt: 'Close-up of a baker kneading dough, no harsh shadows, warm lamp light.',
    };
    const [general] = buildToolPrompts(entry, fixtureData.tools, {});
    assert.equal(general.prompt.toLowerCase().includes('harsh shadows'), false);
    assert.ok(general.prompt.includes('warm lamp light'));

    const longOverride = Array.from({ length: 80 }, (_, i) => `word${i}`).join(' ');
    const overrides = {
      'shot-close-up': {
        general: longOverride,
        runway: longOverride,
      },
    };
    const results = buildToolPrompts(entry, realData.tools, overrides);
    const generalOverride = results.find((r) => r.key === 'general');
    const runwayOverride = results.find((r) => r.key === 'runway');
    assert.equal(generalOverride.wordCount, 80);
    assert.ok(runwayOverride.wordCount <= realData.tools.runway.max_words);
  });

  it('preserves subjects on camera split and avoids duplicating or contradicting Runway motion', () => {
    for (const [id, expectedSubject] of [
      ['dolly-out', 'a man sitting alone'],
      ['lateral-tracking', 'a runner'],
      ['crane-shot', 'a mourner at a graveside'],
    ]) {
      const entry = realData.byId.get(id);
      const results = buildToolPrompts(entry, realData.tools, {});
      const kling = results.find((r) => r.key === 'kling');
      const runway = results.find((r) => r.key === 'runway');
      assert.ok(
        kling.prompt.toLowerCase().includes(expectedSubject),
        `${id}/kling lost "${expectedSubject}": ${kling.prompt}`
      );
      assert.ok(
        runway.prompt.toLowerCase().includes(expectedSubject),
        `${id}/runway lost "${expectedSubject}": ${runway.prompt}`
      );
    }

    const orbit360 = buildToolPrompts(realData.byId.get('orbit-360'), realData.tools, {}).find((r) => r.key === 'runway');
    assert.equal(orbit360.prompt.toLowerCase().match(/orbits a full 360 degrees/g)?.length || 0, 1);

    const dollyZoom = buildToolPrompts(realData.byId.get('dolly-zoom'), realData.tools, {}).find((r) => r.key === 'runway');
    assert.equal(dollyZoom.prompt.toLowerCase().includes('pushes in while zooming wide'), false);

    const pedestal = buildToolPrompts(realData.byId.get('pedestal'), realData.tools, {}).find((r) => r.key === 'runway');
    assert.equal(pedestal.prompt.toLowerCase().includes('rises smoothly'), false);

    for (const id of ['negative-space', 'triangular-composition', 'balance-satellite']) {
      const entry = realData.byId.get(id);
      const kling = buildToolPrompts(entry, realData.tools, {}).find((r) => r.key === 'kling');
      const firstClause = entry.example_prompt.split(/,\s+/)[0].toLowerCase();
      assert.ok(
        kling.prompt.toLowerCase().startsWith(firstClause),
        `${id}/kling inverted subject: ${kling.prompt}`
      );
    }

    for (const [id, subjectStart, trailingTool] of [
      ['lens-35mm', 'a man waiting', '35mm lens'],
      ['emo-intimacy', 'two people whispering', '85mm lens'],
      ['tripod-fluid-head', 'a priest at a lectern', 'tripod'],
    ]) {
      const entry = realData.byId.get(id);
      const kling = buildToolPrompts(entry, realData.tools, {}).find((r) => r.key === 'kling');
      const lower = kling.prompt.toLowerCase();
      const subjIdx = lower.indexOf(subjectStart);
      const toolIdx = lower.indexOf(trailingTool);
      assert.ok(subjIdx === 0 && toolIdx > subjIdx, `${id}/kling order wrong: ${kling.prompt}`);
    }
  });

  it('matches ambient audio keywords on word boundaries with sandstorm/wind before rain/storm', () => {
    const windowEntry = {
      ...fixtureData.byId.get('shot-close-up'),
      id: 'indoor-window-test',
      category: 'lighting',
      example_prompt: 'Close-up of a mother holding a baby by a large window in a quiet nursery.',
    };
    const windowFlow = buildToolPrompts(windowEntry, realData.tools, {}).find((r) => r.key === 'flow');
    assert.equal(windowFlow.prompt.includes('wind rushing through open air'), false);

    for (const [id, word] of [
      ['grade-film-grain', 'grain'],
      ['grade-desaturated', 'restrained'],
      ['fail-speech-outruns-clip', 'outruns'],
    ]) {
      const entry = realData.byId.get(id);
      const flow = buildToolPrompts(entry, realData.tools, {}).find((r) => r.key === 'flow');
      if (word === 'outruns') {
        assert.equal(flow.prompt.includes('crisp movement sound'), false, `${id} false match: ${flow.prompt}`);
      } else {
        assert.equal(flow.prompt.includes('steady rain on pavement'), false, `${id} false match: ${flow.prompt}`);
      }
    }

    const caravaggioEntry = {
      ...fixtureData.byId.get('shot-close-up'),
      id: 'caravaggio-test',
      category: 'lighting',
      example_prompt: 'Medium shot of a monk in Caravaggio chiaroscuro candlelight.',
    };
    const caravaggioFlow = buildToolPrompts(caravaggioEntry, realData.tools, {}).find((r) => r.key === 'flow');
    assert.equal(caravaggioFlow.prompt.includes('crisp movement sound'), false);

    const sandstormFlow = buildToolPrompts(realData.byId.get('atm-sandstorm'), realData.tools, {}).find(
      (r) => r.key === 'flow'
    );
    assert.ok(sandstormFlow.prompt.includes('wind rushing through open air and fabric'));

    for (const rainId of ['atm-rain', 'lens-macro', 'lens-35mm']) {
      const rainFlow = buildToolPrompts(realData.byId.get(rainId), realData.tools, {}).find((r) => r.key === 'flow');
      assert.ok(
        rainFlow.prompt.includes('steady rain on pavement and distant street hum'),
        `${rainId} should get rain audio: ${rainFlow.prompt}`
      );
    }
  });

  it('satisfies negation, tag-soup, and max_words invariants across the full real pinned catalogue (>= 150 entries)', () => {
    assert.ok(realData.allEntries.length >= 150);
    for (const entry of realData.allEntries) {
      const results = buildToolPrompts(entry, realData.tools, realData.promptOverrides);
      assert.equal(results.length, 4);
      for (const item of results) {
        assert.ok(item.prompt.length > 0, `${entry.id}/${item.key} empty prompt`);
        assert.equal(item.wordCount, countWords(item.prompt), `${entry.id}/${item.key} wordCount mismatch`);
        if (item.key !== 'general') {
          assert.ok(
            item.wordCount <= realData.tools[item.key].max_words,
            `${entry.id}/${item.key} exceeded max_words (${item.wordCount} > ${realData.tools[item.key].max_words})`
          );
        }
        for (const re of NEGATION_PATTERNS) {
          assert.equal(re.test(item.prompt), false, `${entry.id}/${item.key} matched ${re}: ${item.prompt}`);
        }
        for (const re of TAG_SOUP_PATTERNS) {
          assert.equal(re.test(item.prompt), false, `${entry.id}/${item.key} matched ${re}: ${item.prompt}`);
        }
      }
    }
  });
});
