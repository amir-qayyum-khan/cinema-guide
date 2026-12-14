import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadSiteData } from '../src/catalogue.mjs';
import { renderEntryDiagram } from '../src/diagrams.mjs';

const realData = loadSiteData({ minEntries: 150 });
const DIAGRAM_CATEGORIES = new Set([
  'shot-sizes',
  'angles',
  'movements',
  'lenses',
  'lighting',
  'atmosphere',
  'composition',
]);

function assertAccessibleSvg(svg, entryId) {
  assert.equal(typeof svg, 'string', `${entryId}: expected SVG string`);
  assert.match(svg, /^<svg\b[^>]*viewBox="0 0 640 360"/, `${entryId}: missing viewBox="0 0 640 360"`);
  assert.match(svg, /\brole="img"/, `${entryId}: missing role="img"`);
  const labelledMatch = /\baria-labelledby="([^"]+)"/.exec(svg);
  assert.ok(labelledMatch, `${entryId}: missing aria-labelledby`);
  const labelIds = labelledMatch[1].split(/\s+/).filter(Boolean);
  assert.ok(labelIds.length >= 2, `${entryId}: aria-labelledby should reference title and desc`);
  for (const labelId of labelIds) {
    assert.ok(svg.includes(`id="${labelId}"`), `${entryId}: missing element with id="${labelId}"`);
  }
  assert.match(svg, /<title\b[^>]*>[\s\S]+?<\/title>/, `${entryId}: missing <title>`);
  assert.match(svg, /<desc\b[^>]*>[\s\S]+?<\/desc>/, `${entryId}: missing <desc>`);
  assert.match(svg, /<\/svg>$/, `${entryId}: missing closing </svg>`);
}

describe('renderEntryDiagram', () => {
  it('renders bespoke accessible SVG diagrams for all 7 supported categories', () => {
    const samples = [
      'extreme-close-up',
      'close-up',
      'medium-shot',
      'wide-shot',
      'extreme-wide-shot',
      'two-shot',
      'over-the-shoulder-shot',
      'worms-eye-view',
      'low-angle',
      'eye-level-angle',
      'high-angle',
      'birds-eye-view',
      'dutch-angle',
      'pov-shot',
      'dolly-in',
      'pull-out',
      'truck',
      'pan',
      'tilt',
      'orbit-arc',
      'crane-shot',
      'handheld',
      'locked-off-static',
      'dolly-zoom',
      'lens-14mm',
      'lens-wide',
      'lens-50mm',
      'lens-85mm',
      'lens-telephoto',
      'lens-macro',
      'lens-anamorphic',
      'dof-shallow',
      'light-three-point',
      'light-rembrandt',
      'light-silhouette',
      'light-butterfly',
      'light-split',
      'light-high-key',
      'light-low-key',
      'atm-rain',
      'rule-of-thirds',
      'golden-ratio',
      'leading-lines',
      'symmetrical-center',
      'frame-within-frame',
      'lead-room',
      'negative-space',
    ];

    for (const id of samples) {
      const entry = realData.byId.get(id);
      assert.ok(entry, `Missing sample entry ${id}`);
      const svg = renderEntryDiagram(entry);
      assertAccessibleSvg(svg, id);
    }
  });

  it('renders intensity levels inside atmosphere diagrams and returns null when intensity is missing', () => {
    const rain = realData.byId.get('atm-rain');
    const svg = renderEntryDiagram(rain);
    assertAccessibleSvg(svg, rain.id);
    for (const step of rain.intensity) {
      assert.ok(
        svg.toLowerCase().includes(step.level.toLowerCase()),
        `Expected intensity level "${step.level}" in atmosphere SVG`
      );
    }

    const noIntensity = { ...rain, intensity: [] };
    assert.equal(renderEntryDiagram(noIntensity), null);
  });

  it('renders anamorphic 2.39:1 bars for lens-anamorphic', () => {
    const anamorphic = realData.byId.get('lens-anamorphic');
    const svg = renderEntryDiagram(anamorphic);
    assertAccessibleSvg(svg, anamorphic.id);
    assert.match(svg, /2\.39:1/);
  });

  it('returns null cleanly for categories without a geometric diagram', () => {
    for (const cat of ['gear-looks', 'grades', 'rigs', 'time-of-day']) {
      const entry = realData.categories.get(cat)?.[0];
      assert.ok(entry);
      assert.equal(renderEntryDiagram(entry), null);
    }
    assert.equal(renderEntryDiagram(realData.emotions[0]), null);
    assert.equal(renderEntryDiagram(realData.failures[0]), null);
    assert.equal(renderEntryDiagram(null), null);
  });

  it('escapes unsafe HTML characters in entry titles, ids, and intensity labels', () => {
    const unsafeAngle = {
      id: 'low-"unsafe"<angle>',
      name: 'Low <Angle> & "Tilt"',
      category: 'angles',
      definition: 'Camera angled upward <script>alert(1)</script>',
    };
    const angleSvg = renderEntryDiagram(unsafeAngle);
    assertAccessibleSvg(angleSvg, 'unsafe-angle');
    assert.equal(angleSvg.includes('<Angle>'), false);
    assert.equal(angleSvg.includes('<script>'), false);
    assert.ok(angleSvg.includes('&lt;Angle&gt;'));

    const unsafeAtm = {
      id: 'atm-unsafe',
      name: 'Smoke & <Ash>',
      category: 'atmosphere',
      intensity: [
        { level: 'light <1>', phrasing: 'thin <haze> & "wisps"' },
        { level: 'medium', phrasing: 'steady smoke' },
        { level: 'heavy', phrasing: 'dense smoke' },
      ],
    };
    const atmSvg = renderEntryDiagram(unsafeAtm);
    assertAccessibleSvg(atmSvg, 'unsafe-atm');
    assert.equal(atmSvg.includes('<1>'), false);
    assert.equal(atmSvg.includes('<haze>'), false);
    assert.ok(atmSvg.includes('&lt;1&gt;'));
  });

  it('aims overhead/POV cameras along sightline and avoids badge/crop overlaps', () => {
    for (const id of ['birds-eye-view', 'overhead-top-down']) {
      const svg = renderEntryDiagram(realData.byId.get(id));
      assert.match(svg, /<g transform="rotate\(90 /);
      const fovMatch = /<path d="M(\d+) (\d+) L(\d+) (\d+) L(\d+) (\d+) Z"/.exec(svg);
      assert.ok(fovMatch, `${id}: missing FOV path`);
      const camY = Number(fovMatch[2]);
      assert.ok(Number(fovMatch[4]) > camY && Number(fovMatch[6]) > camY, `${id}: FOV must point downward`);
    }

    const povSvg = renderEntryDiagram(realData.byId.get('pov-shot'));
    assert.match(povSvg, /<g transform="rotate\(180 /);
    const povFov = /<path d="M(\d+) (\d+) L(\d+) (\d+) L(\d+) (\d+) Z"/.exec(povSvg);
    assert.ok(povFov, 'pov-shot: missing FOV path');
    const povCamX = Number(povFov[1]);
    assert.ok(Number(povFov[3]) < povCamX && Number(povFov[5]) < povCamX, 'pov-shot: FOV must point leftward');

    const highAngleSvg = renderEntryDiagram(realData.byId.get('high-angle'));
    assert.match(highAngleSvg, /<rect x="440" y="28" width="166" height="24"/);

    for (const id of ['close-up', 'medium-close-up', 'full-shot']) {
      const svg = renderEntryDiagram(realData.byId.get(id));
      const cropMatch = /<rect x="\d+" y="(\d+)" width="\d+" height="\d+" fill="none"/.exec(svg);
      const tagMatch = /<rect x="\d+" y="(\d+)" width="210" height="20"/.exec(svg);
      assert.ok(cropMatch && tagMatch, `${id}: missing crop or tag rect`);
      const cropY = Number(cropMatch[1]);
      const tagY = Number(tagMatch[1]);
      assert.ok(tagY + 20 <= cropY, `${id}: tag box (${tagY}..${tagY + 20}) overlaps crop box (${cropY})`);
    }
  });

  it('renders valid accessible SVGs across every entry in all 7 supported real catalogue categories', () => {
    for (const cat of DIAGRAM_CATEGORIES) {
      const entries = realData.categories.get(cat) || [];
      assert.ok(entries.length > 0);
      for (const entry of entries) {
        const svg = renderEntryDiagram(entry);
        assertAccessibleSvg(svg, entry.id);
      }
    }
  });
});
