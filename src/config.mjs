export const SITE_TITLE = 'Cinema for AI Creators';
export const SITE_DOMAIN = 'cinema.swiftwf.com';
export const SITE_URL = 'https://cinema.swiftwf.com';
export const SKILL_REPO_URL = 'https://github.com/amir-qayyum-khan/cinema-skill';
export const DEFAULT_SKILL_DIR = '../cenima-skill';

export const REQUIRED_TOOLS = ['kling', 'flow', 'runway', 'general'];

export const TECHNIQUE_CATEGORIES = [
  {
    slug: 'shot-sizes',
    title: 'Shot Sizes',
    shortTitle: 'Shot Sizes',
    description: 'How much of the subject and surroundings fill the frame, from extreme close-ups to wide establishing views.',
    group: 'Framing & Camera',
  },
  {
    slug: 'angles',
    title: 'Camera Angles',
    shortTitle: 'Angles',
    description: 'Camera height, tilt, and vantage point relative to the subject eye line.',
    group: 'Framing & Camera',
  },
  {
    slug: 'movements',
    title: 'Camera Movements',
    shortTitle: 'Movements',
    description: 'Motivated camera motion through space or across an axis, from locked-off stillness to dollying and orbits.',
    group: 'Framing & Camera',
  },
  {
    slug: 'rigs',
    title: 'Rigs & Supports',
    shortTitle: 'Rigs',
    description: 'Physical camera supports and stabilization systems that shape texture, smoothness, and motion feel.',
    group: 'Framing & Camera',
  },
  {
    slug: 'lenses',
    title: 'Lenses & Focus',
    shortTitle: 'Lenses',
    description: 'Focal lengths, depth of field, and optical behaviour that control perspective compression and background blur.',
    group: 'Optics & Look',
  },
  {
    slug: 'gear-looks',
    title: 'Real Gear Looks',
    shortTitle: 'Gear Looks',
    description: 'Recognisable camera bodies, cinema lens families, and film stocks used as stylistic anchors.',
    group: 'Optics & Look',
  },
  {
    slug: 'lighting',
    title: 'Lighting',
    shortTitle: 'Lighting',
    description: 'Light direction, quality, key-to-fill ratios, and motivated sources that sculpt dimension and mood.',
    group: 'Light & Atmosphere',
  },
  {
    slug: 'atmosphere',
    title: 'Atmosphere & Weather',
    shortTitle: 'Atmosphere',
    description: 'Rain, fog, smoke, wind, and airborne particles graded across clear intensity levels.',
    group: 'Light & Atmosphere',
  },
  {
    slug: 'time-of-day',
    title: 'Time of Day',
    shortTitle: 'Time of Day',
    description: 'Natural solar elevation, ambient sky colour, and night lighting conditions.',
    group: 'Light & Atmosphere',
  },
  {
    slug: 'grades',
    title: 'Colour & Grades',
    shortTitle: 'Grades',
    description: 'Palette choices, contrast curves, and colour grading treatments.',
    group: 'Colour & Framing',
  },
  {
    slug: 'composition',
    title: 'Composition',
    shortTitle: 'Composition',
    description: 'Frame geometry, visual balance, headroom, and spatial layering.',
    group: 'Colour & Framing',
  },
];

export const CATALOGUE_FILES = [
  'angles.json',
  'atmosphere.json',
  'composition.json',
  'conflicts.json',
  'emotions.json',
  'failures.json',
  'gear-looks.json',
  'grades.json',
  'lenses.json',
  'lighting.json',
  'movements.json',
  'rigs.json',
  'shot-sizes.json',
  'time-of-day.json',
  'tools.json',
];
