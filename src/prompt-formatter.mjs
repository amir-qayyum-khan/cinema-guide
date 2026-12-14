const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const TOOL_LABELS = {
  general: 'General',
  kling: 'Kling',
  flow: 'Flow',
  runway: 'Runway',
};

const TOOL_ORDER = ['general', 'kling', 'flow', 'runway'];

const CAMERA_SPLIT_RE =
  /^([^,]+?)\s+(?:looking\s+(?:up|down)\s+(?:at|on)|looking\s+at|from\s+behind|tilted\s+\d+\s+degrees\s+on|tracking\s+alongside|walking\s+toward|of|on|across|behind|framing|following|matching)\s+(.+)$/i;

const MOTION_CAMERA_MAP = {
  'dolly-in': 'slowly dollies forward',
  'dolly-out': 'slowly dollies backward',
  'push-in': 'smoothly pushes in',
  'pull-out': 'smoothly pulls back',
  'pull-back-reveal': 'pulls back smoothly to reveal the wider scene',
  truck: 'trucks smoothly sideways',
  'lateral-tracking': 'tracks laterally at subject pace',
  'tracking-shot': 'tracks steadily alongside',
  pan: 'pans smoothly across the scene',
  tilt: 'tilts steadily vertically',
  pedestal: 'rises smoothly on a vertical pedestal',
  'crane-shot': 'sweeps smoothly upward on a crane',
  'orbit-arc': 'arcs smoothly in a curved orbit',
  'orbit-360': 'orbits a full 360 degrees',
  handheld: 'moves with responsive handheld energy',
  'steadicam-follow': 'glides smoothly on a Steadicam',
  'gimbal-glide': 'glides smoothly on a stabilized gimbal',
  'fpv-drone': 'flies in a fast continuous FPV sweep',
  'aerial-drone': 'glides high overhead on a stabilized aerial path',
  'dolly-zoom': 'pushes in while zooming wide to warp perspective',
  'whip-pan': 'whip-pans briskly to the next beat',
  'locked-off-static': 'holds steady on a locked-off tripod',
  'rack-focus-pull': 'holds steady while shifting focus cleanly between planes',
  zoom: 'zooms steadily in optical focal length',
  'crash-zoom': 'snaps forward in a rapid optical crash zoom',
  'dutch-roll': 'rolls smoothly along the lens axis',
  'bullet-time': 'sweeps rapidly around a suspended moment',
  snorricam: 'remains locked to the torso in motion',
  'pov-walk': 'walks forward at eye height',
  'reveal-move': 'glides past foreground cover to reveal the subject',
  'speed-ramp': 'tracks steadily before accelerating into crisp motion',
};

function normalizeWhitespace(text) {
  return String(text || '').replace(/\s+/g, ' ').trim();
}

function capitalizeFirst(text) {
  const clean = normalizeWhitespace(text);
  if (!clean) return '';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function lowerFirst(text) {
  const clean = normalizeWhitespace(text);
  if (!clean) return '';
  if (/^(I|POV|FPV|IMAX|ARRI|LED|RGB)\b/.test(clean)) return clean;
  return clean.charAt(0).toLowerCase() + clean.slice(1);
}

function ensurePeriod(text) {
  const clean = normalizeWhitespace(text)
    .replace(/,\s*\./g, '.')
    .replace(/\.\s*\./g, '.')
    .replace(/,\s*$/g, '');
  if (!clean) return '';
  return /[.!?]$/.test(clean) ? clean : `${clean}.`;
}

function cleanPunctuation(text) {
  return normalizeWhitespace(text)
    .replace(/\s+([,.;!?])/g, '$1')
    .replace(/,\s*,+/g, ',')
    .replace(/,\s*\./g, '.')
    .replace(/^\s*[,;.]+\s*/g, '')
    .trim();
}

/**
 * Strip tag-soup filler and rewrite negation phrases positively.
 * @param {string} text
 * @returns {string}
 */
function sanitizePositivePrompt(text) {
  let result = normalizeWhitespace(text);
  if (!result) return '';

  // Remove tag-soup hype words
  result = result
    .replace(/\b8k\b/gi, '')
    .replace(/\bmasterpiece\b/gi, '')
    .replace(/\bultra[- ]?realistic\b/gi, '');

  // Positive rewrites for common cinematic negations
  result = result
    .replace(/\bno\s+(?:camera\s+)?(?:movement|motion|shake)\b/gi, 'locked-off stillness')
    .replace(/\bno\s+visible\s+cuts?\b/gi, 'one continuous take')
    .replace(/\bno\s+cuts?\b/gi, 'one continuous take')
    .replace(/\bno\s+blur\b/gi, 'crisp sharp focus')
    .replace(/\bno\s+subtitles\b/gi, 'clean unobstructed frame')
    .replace(/\bno\s+\w+\b/gi, '')
    .replace(/\bwithout\s+[^,.;]+/gi, '')
    .replace(/\bwithout\b/gi, '')
    .replace(/\bdo not\s+[^,.;]+/gi, '')
    .replace(/\bdo not\b/gi, '')
    .replace(/\bavoid\s+[^,.;]+/gi, '')
    .replace(/\bavoid\b/gi, '');

  result = cleanPunctuation(result);
  return ensurePeriod(result);
}

function countWords(text) {
  const clean = normalizeWhitespace(text);
  return clean ? clean.split(/\s+/).length : 0;
}

function enforceMaxWords(text, maxWords) {
  const clean = ensurePeriod(cleanPunctuation(text));
  if (!maxWords || maxWords <= 0) return clean;
  const words = clean.split(/\s+/);
  if (words.length <= maxWords) return clean;

  const sliced = words.slice(0, maxWords).join(' ');
  const trimmed = sliced.replace(/[,;:\-]+$/g, '').trim();
  return ensurePeriod(trimmed);
}

function latestVerifiedOn(toolSpec, entry) {
  const toolDates = (toolSpec?.sources || [])
    .map((s) => s?.verified_on)
    .filter((d) => typeof d === 'string' && ISO_DATE_RE.test(d));
  if (toolDates.length > 0) {
    return toolDates.sort().at(-1);
  }
  const entryDates = (entry?.sources || [])
    .map((s) => s?.verified_on)
    .filter((d) => typeof d === 'string' && ISO_DATE_RE.test(d));
  return entryDates.length > 0 ? entryDates.sort().at(-1) : '2026-12-13';
}

function splitFirstClause(examplePrompt) {
  const clean = sanitizePositivePrompt(examplePrompt).replace(/\.$/, '');
  const parts = clean.split(/,\s+/).map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) {
    return { cameraLead: '', subjectAction: '', tailClauses: [] };
  }

  const first = parts[0];
  const rest = parts.slice(1);
  const match = CAMERA_SPLIT_RE.exec(first);
  if (match) {
    return {
      cameraLead: match[1].trim(),
      subjectAction: match[2].trim(),
      tailClauses: rest,
    };
  }

  // Fallback when first clause is purely camera/angle label and second clause has subject
  if (rest.length > 0 && /^(eye-level|low angle|high angle|dutch|wide shot|medium shot|close-up)/i.test(first)) {
    return {
      cameraLead: first,
      subjectAction: rest[0],
      tailClauses: rest.slice(1),
    };
  }

  return {
    cameraLead: '',
    subjectAction: first,
    tailClauses: rest,
  };
}

function buildKlingPrompt(entry, toolSpec) {
  const { cameraLead, subjectAction, tailClauses } = splitFirstClause(entry.example_prompt);
  const subjectPart = capitalizeFirst(subjectAction || entry.example_prompt);
  const cameraClauses = [];

  if (cameraLead) {
    cameraClauses.push(lowerFirst(cameraLead));
  }
  for (const clause of tailClauses) {
    cameraClauses.push(lowerFirst(clause));
  }

  let body = subjectPart.replace(/\.$/, '');
  if (cameraClauses.length > 0) {
    body = `${body}, ${cameraClauses.join(', ')}`;
  }

  const sanitized = sanitizePositivePrompt(body);
  return enforceMaxWords(sanitized, toolSpec?.max_words ?? 120);
}

function buildKlingNegativePrompt(entry, toolSpec) {
  if (toolSpec?.negative_prompt !== true) return null;
  const base = ['blur', 'distortion', 'warped faces', 'extra limbs', 'flicker', 'subtitles', 'watermark'];
  if (entry.id === 'locked-off-static' || entry.category === 'rigs') {
    base.push('camera shake', 'jitter');
  } else if (entry.category === 'lighting') {
    base.push('blown highlights', 'muddy shadows');
  } else if (entry.category === 'atmosphere') {
    base.push('plastic particles', 'flat air');
  }
  return base.join(', ');
}

function selectAmbientAudioCue(entry) {
  const hay = `${entry.id} ${entry.category} ${entry.example_prompt}`.toLowerCase();
  if (/rain|puddle|umbrella|storm/.test(hay)) return 'steady rain on pavement and distant street hum';
  if (/wind|cliff|storm|sandstorm/.test(hay)) return 'wind rushing through open air and fabric';
  if (/snow|forest|dawn|lake|mist|fog/.test(hay)) return 'quiet natural air and soft distant breeze';
  if (/neon|city|street|market|traffic|club/.test(hay)) return 'soft city ambience and footsteps';
  if (/kitchen|table|room|lab|corridor|office|workshop/.test(hay)) return 'subtle room tone and natural movement sounds';
  if (/ocean|beach|sea|water/.test(hay)) return 'gentle surf and coastal breeze';
  if (/sprint|run|horse|car|truck|highway/.test(hay)) return 'crisp movement sound and ambient environment';
  return 'clean natural room tone matching the setting';
}

function buildFlowPrompt(entry, toolSpec) {
  const phrasingClean = sanitizePositivePrompt(entry.phrasing).replace(/\.$/, '');
  const exampleClean = sanitizePositivePrompt(entry.example_prompt).replace(/\.$/, '');

  const leadPrefix = phrasingClean.slice(0, Math.min(18, phrasingClean.length)).toLowerCase();
  const startsWithPhrasing = leadPrefix.length > 0 && exampleClean.toLowerCase().startsWith(leadPrefix);

  let sceneBody;
  if (startsWithPhrasing) {
    sceneBody = capitalizeFirst(exampleClean);
  } else if (phrasingClean) {
    sceneBody = `${capitalizeFirst(phrasingClean)}; ${lowerFirst(exampleClean)}`;
  } else {
    sceneBody = capitalizeFirst(exampleClean);
  }

  const audioLine = `Audio: ${selectAmbientAudioCue(entry)}.`;
  const maxWords = toolSpec?.max_words ?? 100;
  const audioWordCount = countWords(audioLine);
  const sceneBudget = Math.max(12, maxWords - audioWordCount);
  const trimmedScene = enforceMaxWords(sceneBody, sceneBudget);

  return enforceMaxWords(`${trimmedScene} ${audioLine}`, maxWords);
}

function buildRunwayPrompt(entry, toolSpec) {
  const { cameraLead, subjectAction, tailClauses } = splitFirstClause(entry.example_prompt);
  const motionPhrase = MOTION_CAMERA_MAP[entry.id];

  let lead;
  const subjectText = lowerFirst(subjectAction || entry.example_prompt).replace(/\.$/, '');
  if (motionPhrase) {
    lead = `The camera ${motionPhrase} as ${subjectText}`;
  } else if (/pan|tilt|dolly|track|orbit|crane|push|pull|handheld|gimbal|steadicam|drone|zoom/i.test(cameraLead)) {
    lead = `The camera moves in ${lowerFirst(cameraLead)} as ${subjectText}`;
  } else {
    const framing = cameraLead ? ` in ${lowerFirst(cameraLead)}` : '';
    lead = `The camera holds steady${framing} as ${subjectText}`;
  }

  const tail = tailClauses.length > 0 ? `, ${tailClauses.map(lowerFirst).join(', ')}` : '';
  const combined = sanitizePositivePrompt(`${lead}${tail}`);
  return enforceMaxWords(combined, toolSpec?.max_words ?? 60);
}

/**
 * Build deterministic General, Kling, Flow, and Runway prompts for a catalogue entry.
 * @param {import('./catalogue.mjs').CatalogueEntry} entry
 * @param {import('./catalogue.mjs').SiteData['tools']} tools
 * @param {Record<string, Partial<Record<'general' | 'kling' | 'flow' | 'runway', string>>>} [promptOverrides]
 */
export function buildToolPrompts(entry, tools, promptOverrides = {}) {
  const entryOverrides = promptOverrides?.[entry.id] || {};

  return TOOL_ORDER.map((key) => {
    const toolSpec = tools?.[key];
    const override = typeof entryOverrides[key] === 'string' && entryOverrides[key].trim()
      ? sanitizePositivePrompt(entryOverrides[key])
      : null;

    let prompt;
    if (override) {
      prompt = override;
    } else if (key === 'general') {
      prompt = sanitizePositivePrompt(entry.example_prompt);
    } else if (key === 'kling') {
      prompt = buildKlingPrompt(entry, toolSpec);
    } else if (key === 'flow') {
      prompt = buildFlowPrompt(entry, toolSpec);
    } else {
      prompt = buildRunwayPrompt(entry, toolSpec);
    }

    const negativePrompt = key === 'kling' ? buildKlingNegativePrompt(entry, toolSpec) : null;
    const note = key === 'general' ? null : entry.tool_notes?.[key] || null;
    const verifiedOn = latestVerifiedOn(toolSpec, entry);

    return {
      key,
      label: TOOL_LABELS[key],
      prompt,
      negativePrompt,
      note,
      verifiedOn,
      wordCount: countWords(prompt),
    };
  });
}
