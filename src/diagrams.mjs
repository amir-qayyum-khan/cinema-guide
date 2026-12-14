import { escapeAttr, escapeHtml } from './html.mjs';

const C = {
  bg: 'var(--bg-code, #121419)',
  surface: 'var(--bg-elevated, #1f2229)',
  border: 'var(--border-strong, #767b89)',
  grid: 'var(--border, #2b2f39)',
  ink: 'var(--ink, #f2efe9)',
  muted: 'var(--ink-muted, #a6a29a)',
  accent: 'var(--accent, #e8a44c)',
  tech: 'var(--technical, #5bc0be)',
  danger: 'var(--danger, #e05a4f)',
};

function sanitizeSvgId(id) {
  return String(id || 'diagram').replace(/[^a-zA-Z0-9_-]/g, '-');
}

function truncateText(text, maxLen = 48) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

function wrapSvg({ id, title, desc, label, body }) {
  const safeId = sanitizeSvgId(id);
  const titleId = `diag-${safeId}-title`;
  const descId = `diag-${safeId}-desc`;
  return (
    `<svg viewBox="0 0 640 360" width="640" height="360" role="img" aria-labelledby="${escapeAttr(titleId)} ${escapeAttr(descId)}" xmlns="http://www.w3.org/2000/svg">` +
    `<title id="${escapeAttr(titleId)}">${escapeHtml(title)}</title>` +
    `<desc id="${escapeAttr(descId)}">${escapeHtml(desc)}</desc>` +
    `<rect x="0" y="0" width="640" height="360" fill="${C.bg}"/>` +
    `<rect x="18" y="18" width="604" height="324" rx="6" fill="none" stroke="${C.grid}" stroke-width="1"/>` +
    `<path d="M18 36V18H36 M604 18H622V36 M18 324V342H36 M604 342H622V324" fill="none" stroke="${C.accent}" stroke-width="2"/>` +
    `<text x="34" y="42" fill="${C.muted}" font-family="ui-monospace, monospace" font-size="11" font-weight="600" letter-spacing="0.06em">${escapeHtml(label)}</text>` +
    body +
    `</svg>`
  );
}

function renderHumanSilhouette(cx, baseY, scale = 1, opacity = 0.72) {
  return (
    `<g transform="translate(${cx} ${baseY}) scale(${scale})" opacity="${opacity}">` +
    `<circle cx="0" cy="-168" r="20" fill="${C.surface}" stroke="${C.border}" stroke-width="1.5"/>` +
    `<path d="M-26,-142 C-26,-148 -14,-150 0,-150 C14,-150 26,-148 26,-142 L34,-78 L22,-76 L18,-122 L15,-122 L20,0 L6,0 L2,-66 L-2,-66 L-6,0 L-20,0 L-15,-122 L-18,-122 L-22,-76 L-34,-78 Z" fill="${C.surface}" stroke="${C.border}" stroke-width="1.5"/>` +
    `</g>`
  );
}

function getShotCropSpec(id) {
  if (/extreme-close-up/.test(id)) return { x: 256, y: 80, w: 128, h: 72, tag: 'ECU · Eyes / Detail', scale: 1.24, cy: 295 };
  if (/close-up/.test(id) && !/medium/.test(id)) return { x: 224, y: 78, w: 192, h: 108, tag: 'CU · Head & Shoulders', scale: 1.15, cy: 295 };
  if (/medium-close-up/.test(id)) return { x: 204, y: 78, w: 232, h: 130, tag: 'MCU · Chest Up', scale: 1.12, cy: 295 };
  if (/cowboy/.test(id)) return { x: 184, y: 78, w: 272, h: 153, tag: 'COWBOY · Mid-Thigh Up', scale: 1.05, cy: 295 };
  if (/medium-wide/.test(id)) return { x: 168, y: 78, w: 304, h: 171, tag: 'MWS · Knees Up', scale: 1.02, cy: 295 };
  if (/medium-shot/.test(id)) return { x: 192, y: 78, w: 256, h: 144, tag: 'MS · Waist Up', scale: 1.1, cy: 295 };
  if (/full-shot/.test(id)) return { x: 160, y: 78, w: 320, h: 180, tag: 'FS · Head to Toe', scale: 0.92, cy: 288 };
  if (/extreme-wide|establishing/.test(id)) return { x: 80, y: 78, w: 480, h: 214, tag: 'EWS · Vast Environment', scale: 0.48, cy: 282 };
  if (/wide-shot/.test(id)) return { x: 112, y: 78, w: 416, h: 210, tag: 'WS · Full Figure + Space', scale: 0.72, cy: 282 };
  if (/insert/.test(id)) return { x: 246, y: 120, w: 148, h: 84, tag: 'INSERT · Isolated Object', scale: 1.1, cy: 295 };
  if (/two-shot|three-shot|over-the-shoulder/.test(id)) {
    return { x: 140, y: 78, w: 360, h: 202, tag: id.replace(/-/g, ' ').toUpperCase(), scale: 0.95, cy: 288 };
  }
  return { x: 184, y: 78, w: 272, h: 153, tag: 'FRAME CROP', scale: 1.05, cy: 290 };
}

function renderShotSizeDiagram(entry) {
  const spec = getShotCropSpec(entry.id);
  const multiFigure = /two-shot|three-shot|over-the-shoulder/.test(entry.id);
  const insertMode = /insert/.test(entry.id);

  let figures = renderHumanSilhouette(320, spec.cy, spec.scale);
  if (multiFigure) {
    figures =
      renderHumanSilhouette(250, spec.cy, spec.scale * 0.95, 0.75) +
      renderHumanSilhouette(390, spec.cy, spec.scale * 0.95, 0.85) +
      (/three-shot/.test(entry.id) ? renderHumanSilhouette(320, spec.cy - 6, spec.scale * 0.86, 0.6) : '');
  } else if (insertMode) {
    figures =
      `<rect x="275" y="138" width="90" height="50" rx="8" fill="${C.surface}" stroke="${C.tech}" stroke-width="2"/>` +
      `<circle cx="320" cy="163" r="14" fill="none" stroke="${C.accent}" stroke-width="2"/>`;
  }

  const body =
    `<line x1="60" y1="296" x2="580" y2="296" stroke="${C.grid}" stroke-width="1"/>` +
    figures +
    `<rect x="${spec.x}" y="${spec.y}" width="${spec.w}" height="${spec.h}" fill="none" stroke="${C.accent}" stroke-width="2.5"/>` +
    `<path d="M${spec.x} ${spec.y + 14}V${spec.y}H${spec.x + 14} M${spec.x + spec.w - 14} ${spec.y}H${spec.x + spec.w}V${spec.y + 14} M${spec.x} ${spec.y + spec.h - 14}V${spec.y + spec.h}H${spec.x + 14} M${spec.x + spec.w - 14} ${spec.y + spec.h}H${spec.x + spec.w}V${spec.y + spec.h - 14}" fill="none" stroke="${C.ink}" stroke-width="2"/>` +
    `<rect x="${spec.x}" y="${Math.max(52, spec.y - 24)}" width="210" height="20" rx="3" fill="${C.surface}" stroke="${C.accent}" stroke-width="1"/>` +
    `<text x="${spec.x + 8}" y="${Math.max(66, spec.y - 10)}" fill="${C.accent}" font-family="ui-monospace, monospace" font-size="11" font-weight="600">${escapeHtml(spec.tag)}</text>` +
    `<text x="34" y="330" fill="${C.muted}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12">${escapeHtml(entry.name)}: active frame boundary (16:9 crop)</text>`;

  return wrapSvg({
    id: entry.id,
    title: `${entry.name} framing diagram`,
    desc: `Viewfinder crop box illustrating ${entry.name} relative to a human figure.`,
    label: `SHOT SIZE · ${entry.name.toUpperCase()}`,
    body,
  });
}

function getAngleSpec(id) {
  if (/worms-eye/.test(id)) return { camX: 140, camY: 294, label: '+60° upward', note: 'Camera near ground looking steeply up' };
  if (/ground-level/.test(id)) return { camX: 120, camY: 292, label: 'Ground level', note: 'Lens resting near surface level' };
  if (/knee-level/.test(id)) return { camX: 128, camY: 254, label: 'Knee height', note: 'Low axis tracking lower stride' };
  if (/hip-level|over-the-hip/.test(id)) return { camX: 128, camY: 216, label: 'Hip height', note: 'Waist-to-holster height axis' };
  if (/low-angle/.test(id)) return { camX: 138, camY: 262, label: '+28° upward', note: 'Below eye line looking up' };
  if (/shoulder-level/.test(id)) return { camX: 128, camY: 162, label: 'Shoulder height', note: 'Slightly below eye line' };
  if (/high-angle/.test(id)) return { camX: 142, camY: 88, label: '-30° downward', note: 'Above eye line looking down' };
  if (/birds-eye|overhead/.test(id)) return { camX: 450, camY: 82, targetX: 450, targetY: 220, label: '-90° overhead', note: 'Directly above subject looking straight down' };
  if (/dutch/.test(id)) return { camX: 132, camY: 150, tilt: 20, label: '20° horizon roll', note: 'Rolled horizon axis relative to subject' };
  if (/pov/.test(id)) return { camX: 438, camY: 146, targetX: 150, targetY: 146, label: '1st-person eye', note: 'Camera occupies character viewpoint' };
  return { camX: 128, camY: 146, label: '0° eye-level', note: 'Neutral camera height aligned to eye line' };
}

function renderAngleDiagram(entry) {
  const spec = getAngleSpec(entry.id);
  const subjX = 450;
  const eyeY = 146;
  const targetX = spec.targetX ?? subjX;
  const targetY = spec.targetY ?? eyeY;
  const dx = targetX - spec.camX;
  const dy = targetY - spec.camY;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  const px = -uy;
  const py = ux;
  const aimDeg = spec.tilt ?? Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
  const camRotate = aimDeg !== 0 ? ` transform="rotate(${aimDeg} ${spec.camX} ${spec.camY})"` : '';
  const fovDist = Math.max(40, dist - 28);
  const fovHalf = 34;
  const fx = spec.camX + ux * fovDist;
  const fy = spec.camY + uy * fovDist;
  const f1x = Math.round(fx + px * fovHalf);
  const f1y = Math.round(fy + py * fovHalf);
  const f2x = Math.round(fx - px * fovHalf);
  const f2y = Math.round(fy - py * fovHalf);

  const body =
    `<line x1="64" y1="296" x2="576" y2="296" stroke="${C.border}" stroke-width="1.5"/>` +
    `<line x1="90" y1="${eyeY}" x2="${subjX}" y2="${eyeY}" stroke="${C.grid}" stroke-dasharray="5 5" stroke-width="1.5"/>` +
    `<text x="90" y="${eyeY - 8}" fill="${C.muted}" font-family="ui-monospace, monospace" font-size="11">EYE LINE</text>` +
    renderHumanSilhouette(subjX, 296, 0.92, 0.85) +
    `<line x1="${spec.camX}" y1="${spec.camY}" x2="${targetX}" y2="${targetY}" stroke="${C.accent}" stroke-width="2.5"/>` +
    `<path d="M${spec.camX} ${spec.camY} L${f1x} ${f1y} L${f2x} ${f2y} Z" fill="${C.accent}" fill-opacity="0.1"/>` +
    `<g${camRotate}>` +
    `<rect x="${spec.camX - 22}" y="${spec.camY - 14}" width="36" height="28" rx="4" fill="${C.surface}" stroke="${C.tech}" stroke-width="2"/>` +
    `<polygon points="${spec.camX + 14},${spec.camY - 8} ${spec.camX + 26},${spec.camY - 13} ${spec.camX + 26},${spec.camY + 13} ${spec.camX + 14},${spec.camY + 8}" fill="${C.tech}"/>` +
    `</g>` +
    `<rect x="440" y="28" width="166" height="24" rx="4" fill="${C.surface}" stroke="${C.accent}" stroke-width="1"/>` +
    `<text x="450" y="44" fill="${C.accent}" font-family="ui-monospace, monospace" font-size="12" font-weight="600">${escapeHtml(spec.label)}</text>` +
    `<text x="34" y="330" fill="${C.muted}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12">${escapeHtml(spec.note)}</text>`;

  return wrapSvg({
    id: entry.id,
    title: `${entry.name} camera angle diagram`,
    desc: `Elevation and sightline diagram showing ${entry.name} (${spec.label}) relative to the subject eye line.`,
    label: `ANGLE · ${entry.name.toUpperCase()}`,
    body,
  });
}

function renderMovementDiagram(entry) {
  const safeId = sanitizeSvgId(entry.id);
  const markerId = `arrow-${safeId}`;
  const id = entry.id;

  let pathHtml = `<line x1="180" y1="240" x2="320" y2="176" stroke="${C.accent}" stroke-width="3" marker-end="url(#${markerId})"/>`;
  let camPos = { x: 180, y: 240 };
  let moveTag = 'CAMERA PATH';

  if (/locked-off|static/.test(id)) {
    pathHtml =
      `<circle cx="200" cy="220" r="24" fill="none" stroke="${C.tech}" stroke-dasharray="4 4" stroke-width="2"/>` +
      `<line x1="224" y1="220" x2="430" y2="164" stroke="${C.accent}" stroke-dasharray="6 4" stroke-width="2"/>`;
    camPos = { x: 200, y: 220 };
    moveTag = 'LOCKED-OFF · ZERO CAMERA TRAVEL';
  } else if (/pull-out|dolly-out|pull-back/.test(id)) {
    pathHtml = `<line x1="340" y1="188" x2="150" y2="254" stroke="${C.accent}" stroke-width="3" marker-end="url(#${markerId})"/>`;
    camPos = { x: 340, y: 188 };
    moveTag = 'TRAVEL AWAY FROM SUBJECT';
  } else if (/truck|lateral|tracking/.test(id)) {
    pathHtml = `<line x1="150" y1="242" x2="490" y2="242" stroke="${C.accent}" stroke-width="3" marker-end="url(#${markerId})"/>`;
    camPos = { x: 150, y: 242 };
    moveTag = 'LATERAL TRACK PARALLEL TO SUBJECT';
  } else if (/orbit|bullet-time/.test(id)) {
    pathHtml =
      `<path d="M 190 210 A 130 78 0 1 1 450 210" fill="none" stroke="${C.accent}" stroke-width="3" marker-end="url(#${markerId})"/>` +
      `<path d="M 450 210 A 130 78 0 0 1 190 210" fill="none" stroke="${C.grid}" stroke-dasharray="5 5" stroke-width="1.5"/>`;
    camPos = { x: 190, y: 210 };
    moveTag = 'CURVED ORBIT AROUND SUBJECT';
  } else if (/pan|whip-pan/.test(id)) {
    pathHtml =
      `<path d="M 270 214 L 460 120" fill="none" stroke="${C.grid}" stroke-dasharray="4 4" stroke-width="1.5"/>` +
      `<path d="M 270 214 L 460 220" fill="none" stroke="${C.tech}" stroke-width="2"/>` +
      `<path d="M 390 132 A 110 110 0 0 1 416 218" fill="none" stroke="${C.accent}" stroke-width="3" marker-end="url(#${markerId})"/>`;
    camPos = { x: 260, y: 214 };
    moveTag = 'HORIZONTAL PIVOT ON AXIS';
  } else if (/tilt|crane|pedestal/.test(id)) {
    pathHtml = `<line x1="190" y1="264" x2="190" y2="106" stroke="${C.accent}" stroke-width="3" marker-end="url(#${markerId})"/>`;
    camPos = { x: 190, y: 264 };
    moveTag = 'VERTICAL ELEVATION / TILT AXIS';
  } else if (/handheld|pov-walk|snorricam/.test(id)) {
    pathHtml = `<path d="M 150 232 Q 195 212 235 234 T 320 218 T 400 228" fill="none" stroke="${C.accent}" stroke-width="3" marker-end="url(#${markerId})"/>`;
    camPos = { x: 150, y: 232 };
    moveTag = 'ORGANIC HANDHELD MOTION';
  } else if (/dolly-zoom/.test(id)) {
    pathHtml =
      `<line x1="160" y1="224" x2="310" y2="176" stroke="${C.accent}" stroke-width="3" marker-end="url(#${markerId})"/>` +
      `<line x1="480" y1="126" x2="380" y2="152" stroke="${C.tech}" stroke-dasharray="5 4" stroke-width="2.5"/>`;
    camPos = { x: 160, y: 224 };
    moveTag = 'DOLLY IN + ZOOM WIDE COUNTER-MOVE';
  } else if (/zoom|crash-zoom|rack-focus/.test(id)) {
    pathHtml =
      `<polygon points="210,214 450,118 450,270" fill="${C.grid}" fill-opacity="0.35" stroke="${C.grid}" stroke-width="1"/>` +
      `<polygon points="210,214 450,152 450,236" fill="${C.accent}" fill-opacity="0.16" stroke="${C.accent}" stroke-width="2.5"/>`;
    camPos = { x: 200, y: 214 };
    moveTag = 'OPTICAL / FOCUS SHIFT (CAMERA STATIONARY)';
  }

  const body =
    `<defs><marker id="${escapeAttr(markerId)}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="${C.accent}"/></marker></defs>` +
    `<circle cx="448" cy="164" r="22" fill="${C.surface}" stroke="${C.tech}" stroke-width="2"/>` +
    `<text x="448" y="168" text-anchor="middle" fill="${C.ink}" font-family="ui-monospace, monospace" font-size="11" font-weight="600">SUBJ</text>` +
    pathHtml +
    `<rect x="${camPos.x - 16}" y="${camPos.y - 12}" width="32" height="24" rx="4" fill="${C.surface}" stroke="${C.ink}" stroke-width="2"/>` +
    `<text x="${camPos.x}" y="${camPos.y + 4}" text-anchor="middle" fill="${C.ink}" font-family="ui-monospace, monospace" font-size="10" font-weight="600">CAM</text>` +
    `<text x="34" y="330" fill="${C.muted}" font-family="ui-monospace, monospace" font-size="12">${escapeHtml(moveTag)}</text>`;

  return wrapSvg({
    id: entry.id,
    title: `${entry.name} camera movement path`,
    desc: `Schematic path diagram showing camera motion for ${entry.name}.`,
    label: `MOVEMENT · ${entry.name.toUpperCase()}`,
    body,
  });
}

function getLensSpec(id) {
  if (/14mm|ultra-wide|fisheye/.test(id)) return { halfSpread: 126, focal: '14 mm · ~104° FOV', note: 'Extreme foreground stretch & deep space' };
  if (/24mm|wide/.test(id)) return { halfSpread: 96, focal: '24 mm · ~74° FOV', note: 'Broad spatial context & energetic perspective' };
  if (/35mm/.test(id)) return { halfSpread: 74, focal: '35 mm · ~54° FOV', note: 'Natural environmental storytelling FOV' };
  if (/50mm|normal/.test(id)) return { halfSpread: 54, focal: '50 mm · ~40° FOV', note: 'Neutral human-eye perspective' };
  if (/85mm|short-tele/.test(id)) return { halfSpread: 34, focal: '85 mm · ~24° FOV', note: 'Flattering portrait compression & creamy blur' };
  if (/135mm|telephoto/.test(id)) return { halfSpread: 22, focal: '135 mm · ~15° FOV', note: 'Strong background compression & shallow focus' };
  if (/macro/.test(id)) return { halfSpread: 28, focal: 'Macro · Close Focus', note: 'Razor-thin plane on miniature detail' };
  if (/anamorphic/.test(id)) return { halfSpread: 64, focal: 'Anamorphic · 2.39:1', note: 'Wide horizontal scope & oval bokeh', anamorphic: true };
  if (/dof-shallow/.test(id)) return { halfSpread: 40, focal: 'f/1.4 · Shallow DoF', note: 'Subject crisp, background melted' };
  if (/dof-deep/.test(id)) return { halfSpread: 72, focal: 'f/11 · Deep Focus', note: 'Foreground to horizon sharp' };
  return { halfSpread: 56, focal: 'Optical Field of View', note: 'Lens geometry & focal compression' };
}

function renderLensDiagram(entry) {
  const spec = getLensSpec(entry.id);
  const originX = 110;
  const originY = 180;
  const endX = 530;
  const topY = originY - spec.halfSpread;
  const botY = originY + spec.halfSpread;

  const scopeBars = spec.anamorphic
    ? `<rect x="34" y="54" width="572" height="24" fill="${C.bg}" stroke="${C.grid}" stroke-width="1"/>` +
      `<rect x="34" y="282" width="572" height="24" fill="${C.bg}" stroke="${C.grid}" stroke-width="1"/>` +
      `<text x="588" y="70" text-anchor="end" fill="${C.accent}" font-family="ui-monospace, monospace" font-size="11" font-weight="600">2.39:1 SCOPE</text>`
    : '';

  const body =
    `<polygon points="${originX},${originY} ${endX},${topY} ${endX},${botY}" fill="${C.accent}" fill-opacity="0.14" stroke="${C.accent}" stroke-width="2"/>` +
    `<line x1="${originX}" y1="${originY}" x2="${endX}" y2="${originY}" stroke="${C.grid}" stroke-dasharray="4 4" stroke-width="1.5"/>` +
    `<rect x="78" y="${originY - 18}" width="32" height="36" rx="4" fill="${C.surface}" stroke="${C.tech}" stroke-width="2"/>` +
    `<circle cx="380" cy="${originY}" r="18" fill="${C.surface}" stroke="${C.ink}" stroke-width="2"/>` +
    `<rect x="498" y="${originY - 46}" width="18" height="92" rx="3" fill="${C.surface}" stroke="${C.border}" stroke-width="1.5"/>` +
    scopeBars +
    `<text x="128" y="84" fill="${C.accent}" font-family="ui-monospace, monospace" font-size="13" font-weight="600">${escapeHtml(spec.focal)}</text>` +
    `<text x="34" y="330" fill="${C.muted}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12">${escapeHtml(spec.note)}</text>`;

  return wrapSvg({
    id: entry.id,
    title: `${entry.name} field of view diagram`,
    desc: `Horizontal field-of-view cone showing ${entry.name} (${spec.focal}).`,
    label: `LENS · ${entry.name.toUpperCase()}`,
    body,
  });
}

function getLightFixtures(id) {
  if (/silhouette/.test(id)) {
    return [{ x: 320, y: 72, tag: 'BACK', color: C.accent }];
  }
  if (/rembrandt|split/.test(id)) {
    return [
      { x: 164, y: 120, tag: 'KEY 45°', color: C.accent },
      { x: 472, y: 210, tag: 'SHADOW', color: C.border },
    ];
  }
  if (/butterfly/.test(id)) {
    return [{ x: 320, y: 256, tag: 'HIGH KEY', color: C.accent }];
  }
  if (/rim|back/.test(id)) {
    return [
      { x: 240, y: 80, tag: 'RIM / BACK', color: C.accent },
      { x: 420, y: 230, tag: 'SOFT FILL', color: C.tech },
    ];
  }
  if (/high-key/.test(id)) {
    return [
      { x: 185, y: 225, tag: 'KEY', color: C.accent },
      { x: 455, y: 225, tag: 'BRIGHT FILL', color: C.tech },
      { x: 320, y: 78, tag: 'BG WASH', color: C.tech },
    ];
  }
  if (/low-key|chiaroscuro|negative-fill/.test(id)) {
    return [
      { x: 170, y: 136, tag: 'HARD KEY', color: C.accent },
      { x: 472, y: 180, tag: 'NEG FILL', color: C.danger },
    ];
  }
  return [
    { x: 186, y: 236, tag: 'KEY 45°', color: C.accent },
    { x: 454, y: 236, tag: 'FILL', color: C.tech },
    { x: 232, y: 84, tag: 'BACK / RIM', color: C.accent },
  ];
}

function renderLightingDiagram(entry) {
  const fixtures = getLightFixtures(entry.id);
  const subjX = 320;
  const subjY = 166;

  const lamps = fixtures
    .map(
      (f) =>
        `<polygon points="${f.x},${f.y} ${subjX - 24},${subjY - 12} ${subjX + 24},${subjY + 12}" fill="${f.color}" fill-opacity="0.14"/>` +
        `<line x1="${f.x}" y1="${f.y}" x2="${subjX}" y2="${subjY}" stroke="${f.color}" stroke-width="2" stroke-dasharray="4 3"/>` +
        `<circle cx="${f.x}" cy="${f.y}" r="14" fill="${C.surface}" stroke="${f.color}" stroke-width="2"/>` +
        `<text x="${f.x}" y="${f.y - 20}" text-anchor="middle" fill="${f.color}" font-family="ui-monospace, monospace" font-size="11" font-weight="600">${escapeHtml(f.tag)}</text>`
    )
    .join('');

  const body =
    `<circle cx="${subjX}" cy="${subjY}" r="118" fill="none" stroke="${C.grid}" stroke-dasharray="4 6" stroke-width="1"/>` +
    lamps +
    `<circle cx="${subjX}" cy="${subjY}" r="22" fill="${C.surface}" stroke="${C.ink}" stroke-width="2"/>` +
    `<text x="${subjX}" y="${subjY + 4}" text-anchor="middle" fill="${C.ink}" font-family="ui-monospace, monospace" font-size="11" font-weight="600">SUBJ</text>` +
    `<rect x="302" y="286" width="36" height="22" rx="4" fill="${C.surface}" stroke="${C.tech}" stroke-width="2"/>` +
    `<text x="320" y="301" text-anchor="middle" fill="${C.tech}" font-family="ui-monospace, monospace" font-size="10" font-weight="600">CAM</text>` +
    `<text x="34" y="330" fill="${C.muted}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12">Overhead lighting floor plan · ${escapeHtml(entry.name)}</text>`;

  return wrapSvg({
    id: entry.id,
    title: `${entry.name} lighting floor plan`,
    desc: `Overhead diagram showing subject, camera, and light positions for ${entry.name}.`,
    label: `LIGHTING · ${entry.name.toUpperCase()}`,
    body,
  });
}

function renderAtmosphereDiagram(entry) {
  if (!Array.isArray(entry.intensity) || entry.intensity.length === 0) {
    return null;
  }

  const levels = entry.intensity.slice(0, 4);
  const startY = 82;
  const rowGap = 62;
  const maxBarW = 360;

  const rows = levels
    .map((step, index) => {
      const y = startY + index * rowGap;
      const ratio = (index + 1) / levels.length;
      const barW = Math.round(maxBarW * ratio);
      const shortPhrasing = truncateText(step.phrasing, 56);
      return (
        `<text x="48" y="${y}" fill="${C.accent}" font-family="ui-monospace, monospace" font-size="13" font-weight="600">${escapeHtml(String(step.level).toUpperCase())}</text>` +
        `<rect x="190" y="${y - 14}" width="${maxBarW}" height="16" rx="8" fill="${C.surface}" stroke="${C.grid}" stroke-width="1"/>` +
        `<rect x="190" y="${y - 14}" width="${barW}" height="16" rx="8" fill="${C.accent}" fill-opacity="${(0.45 + ratio * 0.55).toFixed(2)}"/>` +
        `<text x="190" y="${y + 20}" fill="${C.muted}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12">${escapeHtml(shortPhrasing)}</text>`
      );
    })
    .join('');

  const body =
    rows +
    `<text x="34" y="330" fill="${C.muted}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12">Specify intensity explicitly so particles and visibility stay controlled</text>`;

  return wrapSvg({
    id: entry.id,
    title: `${entry.name} intensity scale`,
    desc: `Graduated intensity bar chart for ${entry.name}: ${levels.map((l) => l.level).join(', ')}.`,
    label: `ATMOSPHERE · ${entry.name.toUpperCase()}`,
    body,
  });
}

function renderCompositionDiagram(entry) {
  const id = entry.id;
  const fx = 110;
  const fy = 66;
  const fw = 420;
  const fh = 236;

  let overlay = '';
  if (/golden-ratio/.test(id)) {
    const x1 = fx + Math.round(fw * 0.382);
    const x2 = fx + Math.round(fw * 0.618);
    const y1 = fy + Math.round(fh * 0.382);
    const y2 = fy + Math.round(fh * 0.618);
    overlay =
      `<line x1="${x1}" y1="${fy}" x2="${x1}" y2="${fy + fh}" stroke="${C.accent}" stroke-width="1.5"/>` +
      `<line x1="${x2}" y1="${fy}" x2="${x2}" y2="${fy + fh}" stroke="${C.grid}" stroke-width="1"/>` +
      `<line x1="${fx}" y1="${y1}" x2="${fx + fw}" y2="${y1}" stroke="${C.accent}" stroke-width="1.5"/>` +
      `<line x1="${fx}" y1="${y2}" x2="${fx + fw}" y2="${y2}" stroke="${C.grid}" stroke-width="1"/>` +
      `<circle cx="${x1}" cy="${y1}" r="10" fill="${C.accent}"/>`;
  } else if (/leading-lines/.test(id)) {
    overlay =
      `<line x1="${fx}" y1="${fy + fh}" x2="${fx + 210}" y2="${fy + 90}" stroke="${C.accent}" stroke-width="2.5"/>` +
      `<line x1="${fx + fw}" y1="${fy + fh}" x2="${fx + 210}" y2="${fy + 90}" stroke="${C.accent}" stroke-width="2.5"/>` +
      `<circle cx="${fx + 210}" cy="${fy + 90}" r="12" fill="${C.tech}"/>`;
  } else if (/symmetrical/.test(id)) {
    overlay =
      `<line x1="${fx + fw / 2}" y1="${fy}" x2="${fx + fw / 2}" y2="${fy + fh}" stroke="${C.accent}" stroke-dasharray="6 4" stroke-width="2"/>` +
      `<rect x="${fx + 70}" y="${fy + 46}" width="70" height="140" fill="${C.surface}" stroke="${C.tech}" stroke-width="1.5"/>` +
      `<rect x="${fx + fw - 140}" y="${fy + 46}" width="70" height="140" fill="${C.surface}" stroke="${C.tech}" stroke-width="1.5"/>` +
      `<circle cx="${fx + fw / 2}" cy="${fy + fh / 2}" r="14" fill="${C.accent}"/>`;
  } else if (/frame-within-frame/.test(id)) {
    overlay =
      `<rect x="${fx + 86}" y="${fy + 32}" width="${fw - 172}" height="${fh - 64}" fill="none" stroke="${C.accent}" stroke-width="3"/>` +
      `<circle cx="${fx + fw / 2}" cy="${fy + fh / 2}" r="14" fill="${C.tech}"/>`;
  } else if (/lead-room/.test(id)) {
    overlay =
      `<circle cx="${fx + 100}" cy="${fy + fh / 2}" r="16" fill="${C.accent}"/>` +
      `<line x1="${fx + 128}" y1="${fy + fh / 2}" x2="${fx + fw - 44}" y2="${fy + fh / 2}" stroke="${C.tech}" stroke-dasharray="6 4" stroke-width="2"/>` +
      `<text x="${fx + 250}" y="${fy + fh / 2 - 12}" fill="${C.tech}" font-family="ui-monospace, monospace" font-size="11">OPEN LEAD SPACE →</text>`;
  } else if (/negative-space/.test(id)) {
    overlay =
      `<circle cx="${fx + fw - 66}" cy="${fy + fh - 48}" r="12" fill="${C.accent}"/>` +
      `<text x="${fx + 48}" y="${fy + 84}" fill="${C.muted}" font-family="ui-monospace, monospace" font-size="11">OPEN NEGATIVE SPACE</text>`;
  } else if (/diagonal/.test(id)) {
    overlay =
      `<line x1="${fx + 24}" y1="${fy + fh - 20}" x2="${fx + fw - 24}" y2="${fy + 20}" stroke="${C.accent}" stroke-width="2.5"/>` +
      `<circle cx="${fx + fw / 2}" cy="${fy + fh / 2}" r="12" fill="${C.tech}"/>`;
  } else if (/triangular/.test(id)) {
    overlay =
      `<polygon points="${fx + fw / 2},${fy + 42} ${fx + 96},${fy + fh - 36} ${fx + fw - 96},${fy + fh - 36}" fill="${C.accent}" fill-opacity="0.12" stroke="${C.accent}" stroke-width="2"/>`;
  } else {
    const x1 = fx + Math.round(fw / 3);
    const x2 = fx + Math.round((fw * 2) / 3);
    const y1 = fy + Math.round(fh / 3);
    const y2 = fy + Math.round((fh * 2) / 3);
    overlay =
      `<line x1="${x1}" y1="${fy}" x2="${x1}" y2="${fy + fh}" stroke="${C.grid}" stroke-width="1.5"/>` +
      `<line x1="${x2}" y1="${fy}" x2="${x2}" y2="${fy + fh}" stroke="${C.grid}" stroke-width="1.5"/>` +
      `<line x1="${fx}" y1="${y1}" x2="${fx + fw}" y2="${y1}" stroke="${C.grid}" stroke-width="1.5"/>` +
      `<line x1="${fx}" y1="${y2}" x2="${fx + fw}" y2="${y2}" stroke="${C.grid}" stroke-width="1.5"/>` +
      `<circle cx="${x1}" cy="${y1}" r="10" fill="${C.accent}"/>`;
  }

  const body =
    `<rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="4" fill="${C.surface}" stroke="${C.border}" stroke-width="1.5"/>` +
    overlay +
    `<text x="34" y="330" fill="${C.muted}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12">16:9 composition geometry · ${escapeHtml(entry.name)}</text>`;

  return wrapSvg({
    id: entry.id,
    title: `${entry.name} composition diagram`,
    desc: `16:9 viewfinder composition guide illustrating ${entry.name}.`,
    label: `COMPOSITION · ${entry.name.toUpperCase()}`,
    body,
  });
}

/**
 * Render an accessible inline SVG cinematography diagram for supported entry categories.
 * Returns `null` cleanly for categories without a geometric schematic.
 * @param {import('./catalogue.mjs').CatalogueEntry | null | undefined} entry
 * @returns {string | null}
 */
export function renderEntryDiagram(entry) {
  if (!entry || typeof entry !== 'object') return null;

  switch (entry.category) {
    case 'shot-sizes':
      return renderShotSizeDiagram(entry);
    case 'angles':
      return renderAngleDiagram(entry);
    case 'movements':
      return renderMovementDiagram(entry);
    case 'lenses':
      return renderLensDiagram(entry);
    case 'lighting':
      return renderLightingDiagram(entry);
    case 'atmosphere':
      return renderAtmosphereDiagram(entry);
    case 'composition':
      return renderCompositionDiagram(entry);
    default:
      return null;
  }
}
