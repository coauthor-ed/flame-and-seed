/**
 * BatteryKit - the voltmeter, the cell rig and the metal ladder for L03-09-02
 * ("Steepness"): six metal strips, one number each, and every pair's reading as
 * the gap between two numbers. Ajji's beaker, the small grey voltmeter with two
 * probes, the ladder the learner builds, and the three real cells the lesson
 * ends on. Shared by the three scenes of this folder. Not a scene: no class
 * export. Colours from StoryKit tokens only.
 */
import {
  rr, ellipse, pill, font, mix, alpha, lighten, darken, sparkle, drawCard, drawFlame,
} from '../shared/StoryKit.js';

/**
 * The six metals, top of the ladder first. h is the metal's own number in volts,
 * with copper at 0 (the slide's own three readings: magnesium - copper 2.7,
 * zinc - copper 1.1, iron - copper 0.8). The rest are the standard metal
 * potentials for these six, rounded to one decimal, so that every pair's
 * reading is exactly the gap between two rungs. Series colours keep six metals
 * apart in both themes; each one always carries its name.
 */
export const METALS = [
  { id: 'magnesium', name: 'magnesium', h: 2.7, key: 's1', n: 2, face: 'eager' },
  { id: 'zinc', name: 'zinc', h: 1.1, key: 's5', n: 2, face: 'willing' },
  { id: 'iron', name: 'iron', h: 0.8, key: 's6', n: 2, face: 'plain' },
  { id: 'lead', name: 'lead', h: 0.5, key: 's3', n: 2, face: 'flat' },
  { id: 'copper', name: 'copper', h: 0.0, key: 's8', n: 2, face: 'calm' },
  { id: 'silver', name: 'silver', h: -0.5, pale: ['label', 'bgSurface', 0.25], n: 1, face: 'tight' },
];

/**
 * What a cell of one metal in two liquids reads. One liquid, or two at the same
 * strength, is the same thing twice: no volts at all. Two liquids at different
 * strengths is a concentration cell - the Nernst gap for a hundredfold step,
 * 0.118 V split by the number of electrons the metal hands over, which is why
 * silver (one electron) reads double what the others do.
 */
export function cellVolts(id, twoLiquids) {
  if (!twoLiquids) return 0;
  return 0.1184 / metalById(id).n;
}

export const METAL_OPTIONS = METALS.map((m) => ({ value: m.id, label: m.name }));
export const METAL_IDS = METALS.map((m) => m.id);

export function metalById(id) {
  return METALS.find((m) => m.id === id) || METALS[METALS.length - 1];
}
/** A metal's colour: its series token, or a pale mix for silver. */
export function metalColour(c, m) {
  return m.pale ? mix(c[m.pale[0]], c[m.pale[1]], m.pale[2]) : c[m.key];
}
export function metalCol(c, id) {
  return metalColour(c, metalById(id));
}

/** Every unordered pair, in ladder order: 6 metals, 15 pairs. */
export const PAIRS = (() => {
  const out = [];
  for (let i = 0; i < METALS.length; i++) {
    for (let j = i + 1; j < METALS.length; j++) out.push([METALS[i].id, METALS[j].id]);
  }
  return out;
})();
/** The three pairs the slide names, in the order it names them. */
export const NAMED_THREE = [['zinc', 'copper'], ['magnesium', 'copper'], ['magnesium', 'zinc']];

export const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
/** pairKey -> [a, b], so a recorded reading can find its own pair back. */
export const PAIR_BY_KEY = {};
for (const [a, b] of PAIRS) PAIR_BY_KEY[pairKey(a, b)] = [a, b];
export const pairName = (a, b) => `${metalById(a).name} \u00b7 ${metalById(b).name}`;

/** The true reading for a pair: the gap between the two numbers. */
export function gap(a, b) {
  return Math.round(Math.abs(metalById(a).h - metalById(b).h) * 10) / 10;
}

export function fmtVolts(v, dp = 1) {
  const f = 10 ** dp;
  return (Math.round(v * f) / f).toFixed(dp);
}
/** The height a metal shows on its rung: 2.7, 0.0, -0.5. */
export function fmtHeight(h) {
  const v = Math.round(h * 10) / 10;
  return (v > 0 ? '+' : v < 0 ? '-' : '') + Math.abs(v).toFixed(1);
}

// -- The ladder ----------------------------------------------------------------
export const LADDER = { top: 3.0, bottom: -1.0 };
export function ladderY(h, yTop, yPerV) { return yTop + (LADDER.top - h) * yPerV; }
/** A height dragged to a y, snapped to 0.1 V. */
export function snapHeight(y, yTop, yPerV) {
  const raw = LADDER.top - (y - yTop) / yPerV;
  const v = Math.round(raw * 10) / 10;
  return Math.max(-0.6, Math.min(2.8, v));
}

/** Two rails, half-volt gridlines, whole-volt labels, and copper's zero line. */
export function drawLadderFrame(ctx, c, o) {
  const { x0, x1, yTop, yPerV, labelX } = o;
  const yBot = ladderY(LADDER.bottom, yTop, yPerV);
  const rail = mix(c.labelMuted, c.bgSurface, 0.45);
  for (let v = LADDER.top; v >= LADDER.bottom - 1e-6; v -= 0.5) {
    const y = ladderY(v, yTop, yPerV);
    const whole = Math.abs(v - Math.round(v)) < 1e-6;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.strokeStyle = v === 0 ? alpha(c.accent, 0.75) : alpha(c.stroke, whole ? 0.6 : 0.28);
    ctx.lineWidth = v === 0 ? 3 : 2;
    ctx.stroke();
    if (whole) {
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${Math.round(v)} V`, labelX, y);
    }
  }
  for (const rx of [x0, x1]) {
    rr(ctx, rx - 3, yTop - 10, 6, yBot - yTop + 20, 3);
    ctx.fillStyle = darken(rail, 0.3);
    ctx.fill();
    rr(ctx, rx - 3, yTop - 10, 6, yBot - yTop + 20, 3);
    ctx.fillStyle = rail;
    ctx.fill();
  }
  return { yBot };
}

/**
 * One metal on the ladder: a colour swatch on the rail, a stub, its name and its
 * own number. o: { y, id, swatchX, nameX, valX, hi, h (the learner's height), ghost }
 */
export function drawRungMark(ctx, c, o) {
  const m = metalById(o.id);
  const col = metalColour(c, m);
  const y = o.y;
  const r = 8;
  if (o.ghost) {
    ctx.save();
    ctx.globalAlpha = 0.4;
  }
  if (o.hi) {
    ctx.beginPath();
    ctx.moveTo(o.swatchX - 14, y);
    ctx.lineTo(o.valX + 8, y);
    ctx.strokeStyle = alpha(c.accent, 0.55);
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.beginPath();
  ctx.moveTo(o.swatchX + r + 4, y);
  ctx.lineTo(o.nameX - 8, y);
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ellipse(ctx, o.swatchX, y + 2.5, r, r);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  ellipse(ctx, o.swatchX, y, r, r);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, o.swatchX - r * 0.34, y - r * 0.36, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(m.name, o.nameX, y);
  ctx.font = font(c, 800, 16, true);
  ctx.textAlign = 'right';
  ctx.fillText(`${fmtHeight(o.h ?? m.h)} V`, o.valX, y);
  if (o.ghost) ctx.restore();
}

/**
 * A gap marked on the ladder between two heights: a dashed bracket with end
 * caps. o: { x, yA, yB, yPerV, ok, showPill } - the value chip is left off
 * while fifteen brackets run at once, and the reading goes in the header then.
 */
export function drawGapMark(ctx, c, o) {
  const yTop = Math.min(o.yA, o.yB), yBot = Math.max(o.yA, o.yB);
  const col = o.ok === false ? c.bad : c.good;
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(o.x, yTop);
  ctx.lineTo(o.x, yBot);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const y of [yTop, yBot]) {
    ctx.beginPath();
    ctx.moveTo(o.x - 7, y);
    ctx.lineTo(o.x + 7, y);
    ctx.stroke();
  }
  if (o.showPill) {
    pill(ctx, c, `${fmtVolts(Math.abs(o.yA - o.yB) / o.yPerV)} V`, o.x + 32, (yTop + yBot) / 2, { bg: col, size: 14 });
  }
  ctx.restore();
}

/** A tick or a cross, drawn with strokes so no glyph is needed. */
export function drawMark(ctx, c, x, y, ok, r = 11) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 2, r + 1.5, 0, Math.PI * 2);
  ctx.fillStyle = darken(ok ? c.good : c.bad, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r + 1.5, 0, Math.PI * 2);
  ctx.fillStyle = ok ? c.good : c.bad;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.45, y);
    ctx.lineTo(x - r * 0.1, y + r * 0.38);
    ctx.lineTo(x + r * 0.5, y - r * 0.4);
  } else {
    ctx.moveTo(x - r * 0.36, y - r * 0.36);
    ctx.lineTo(x + r * 0.36, y + r * 0.36);
    ctx.moveTo(x + r * 0.36, y - r * 0.36);
    ctx.lineTo(x - r * 0.36, y + r * 0.36);
  }
  ctx.stroke();
  ctx.restore();
}

// -- Faces ---------------------------------------------------------------------
/** A metal's face: how eagerly it looks at you. mood from METALS[i].face. */
export function drawFace(ctx, c, x, y, r, col, mood, t) {
  const ex = r * 0.44;
  const squint = mood === 'tight';
  for (const s of [-1, 1]) {
    if (squint) {
      ctx.beginPath();
      ctx.moveTo(x + s * ex - r * 0.3, y + r * 0.12);
      ctx.lineTo(x + s * ex + r * 0.3, y - r * 0.08);
      ctx.strokeStyle = darken(col, 0.72);
      ctx.lineWidth = Math.max(2, r * 0.17);
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, x + s * ex, y, r * 0.3, r * 0.33);
      ctx.fillStyle = lighten(col, 0.88);
      ctx.fill();
      ellipse(ctx, x + s * ex + r * 0.1, y + r * 0.07, r * 0.15, r * 0.17);
      ctx.fillStyle = darken(col, 0.7);
      ctx.fill();
    }
  }
  ctx.beginPath();
  const my = y + r * 0.52;
  if (mood === 'eager' || mood === 'willing' || mood === 'calm') {
    const u = mood === 'eager' ? 0.9 : mood === 'willing' ? 0.8 : 0.72;
    ctx.arc(x, my - r * 0.14, r * 0.4, (1 - u) * 0.5 * Math.PI, u * Math.PI + (1 - u) * 0.5 * Math.PI);
  } else if (mood === 'flat') {
    ctx.arc(x, my + r * 0.3, r * 0.36, 1.14 * Math.PI, 1.86 * Math.PI);
  } else {
    ctx.moveTo(x - r * 0.26, my);
    ctx.lineTo(x + r * 0.26, my);
  }
  ctx.strokeStyle = darken(col, 0.72);
  ctx.lineWidth = Math.max(2, r * 0.15);
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.76, y + r * 0.28, r * 0.2, r * 0.12);
    ctx.fillStyle = alpha(lighten(col, 0.15), 0.4);
    ctx.fill();
  }
  if (mood === 'eager') {
    sparkle(ctx, x + ex + r * 0.34, y - r * 0.3, r * 0.16, lighten(col, 0.9));
  }
}

// -- The rig -------------------------------------------------------------------
/** A straight-sided beaker. o: { x (centre), y (base), w, h, tint, fizz }. */
export function drawBeaker(ctx, c, o) {
  const { x, y, w, h } = o;
  const x0 = x - w / 2, y0 = y - h;
  const tint = o.tint || c.water;
  ellipse(ctx, x, y + 5, w * 0.58, 9);
  ctx.fillStyle = alpha(c.bgDeep, 0.4);
  ctx.fill();
  const liqTop = y0 + h * 0.4;
  rr(ctx, x0 + 3, liqTop, w - 6, y - liqTop - 3, 7);
  ctx.fillStyle = mix(c.bgSurface, tint, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x0 + 8, liqTop);
  ctx.lineTo(x0 + w - 8, liqTop);
  ctx.strokeStyle = lighten(mix(c.bgSurface, tint, 0.32), 0.4);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  rr(ctx, x0, y0, w, h, 9);
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 4;
  ctx.stroke();
  rr(ctx, x0 - 5, y0 - 8, w + 10, 11, 5);
  ctx.fillStyle = alpha(c.glass, 0.28);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0 + 13, y0 + 22);
  ctx.lineTo(x0 + 13, y - 26);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.5), 0.75);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  return { x0, x1: x0 + w, y0, y1: y, liqTop };
}

/** A metal strip standing in the liquid, with its face. o: { w, wet, lit }. */
export function drawStrip(ctx, c, x, yTop, yBot, id, o = {}) {
  const m = metalById(id);
  const col = metalColour(c, m);
  const w = o.w ?? 20;
  const h = yBot - yTop;
  rr(ctx, x - w / 2 + 2, yTop + 4, w, h, 5);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x - w / 2, yTop, w, h, 5);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, x - w / 2 + 3, yTop + 5, 4, h - 14, 2);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (o.wet != null && o.wet < yBot - 2) {
    ctx.save();
    rr(ctx, x - w / 2, o.wet, w, yBot - o.wet, 5);
    ctx.clip();
    rr(ctx, x - w / 2, o.wet, w, yBot - o.wet, 5);
    ctx.fillStyle = alpha(c.bgDeep, 0.28);
    ctx.fill();
    ctx.restore();
  }
  if (o.face !== false) drawFace(ctx, c, x, yTop + 22, 9, col, m.face, 0);
  return { x, yTop, yBot };
}

/** A lead running between two points, with a cushion. pts = [[x,y], ...]. */
export function wire(ctx, c, pts, col, w = 4) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = darken(col, 0.4);
  ctx.lineWidth = w + 3;
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.stroke();
  ctx.restore();
}

/** The probe tip that touches a strip. */
export function drawProbe(ctx, c, x, y, col) {
  rr(ctx, x - 4, y - 9, 8, 20, 4);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x - 4, y - 9, 8, 18, 4);
  ctx.fillStyle = c.label;
  ctx.fill();
  rr(ctx, x - 4, y - 9, 8, 7, 3);
  ctx.fillStyle = col;
  ctx.fill();
}

// -- The voltmeter -------------------------------------------------------------
/**
 * Ajji's small grey box with two probes. (x, y) is the top centre; text is the
 * reading already formatted, with its unit. o: { w, h, sweep 0..1, dim }.
 */
export function drawVoltmeter(ctx, c, x, y, text, o = {}) {
  const w = o.w ?? 186, h = o.h ?? 80;
  const x0 = x - w / 2;
  const body = mix(c.labelMuted, c.bgSurface, 0.2);
  rr(ctx, x0, y + 5, w, h, 11);
  ctx.fillStyle = darken(body, 0.4);
  ctx.fill();
  rr(ctx, x0, y, w, h, 11);
  ctx.fillStyle = o.dim ? mix(body, c.bgSurface, 0.45) : body;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x0 + 14, y + 11);
  ctx.lineTo(x0 + w - 14, y + 11);
  ctx.strokeStyle = lighten(body, 0.35);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  const dw = w - 44, dh = h - 30, dx = x0 + 22, dy = y + 16;
  rr(ctx, dx, dy, dw, dh, 8);
  // A backlit screen: c.bgSurface carries a hint of green, c.label reads on it in
  // either theme (bgDeep ink cannot work once the light theme's bgDeep is pale).
  ctx.fillStyle = mix(c.bgSurface, c.good, 0.12);
  ctx.fill();
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 27, true);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  const tx = dx + dw - 22;
  ctx.fillText(text, tx, dy + dh / 2 + 1);
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.fillText('V', tx + 8, dy + dh / 2 + 2);
  if (o.sweep > 0 && o.sweep < 1) {
    const bx = dx + 10, by = dy + dh - 7, bw = dw - 20;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + bw, by);
    ctx.strokeStyle = alpha(c.label, 0.3);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + bw * o.sweep, by);
    ctx.strokeStyle = c.good;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  if (o.pulse) {
    rr(ctx, dx - 4, dy - 4, dw + 8, dh + 8, 11);
    ctx.strokeStyle = alpha(c.accent, 0.45 + 0.4 * Math.sin(o.pulse * 5));
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // two probe sockets on top
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * 46, y + 2, 7, 5);
    ctx.fillStyle = darken(body, 0.5);
    ctx.fill();
  }
  return { x0, y0: y, w, h, dx, dy, dw, dh };
}

/** A big reading in a card, for the one number a beat is about. */
export function drawBigVolts(ctx, c, x, y, w, h, text, o = {}) {
  drawCard(ctx, c, x, y, w, h, o.alpha ?? 1);
  ctx.fillStyle = o.ink || c.label;
  ctx.font = font(c, 800, o.size ?? 30, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
}

// -- Record strip ----------------------------------------------------------------
/** Fifteen small cells, one per pair, filling as each pair is measured. */
export function drawProgressStrip(ctx, c, o) {
  const cell = o.cell ?? 14, gap = 2;
  const x0 = o.x, y0 = o.y;
  rr(ctx, x0 - 8, y0 - 13, cell * 15 + gap * 14 + 16, 26, 9);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.2);
  ctx.fill();
  for (let i = 0; i < 15; i++) {
    const cx = x0 + i * (cell + gap);
    const done = o.done.has(i);
    const col = done ? metalColour(c, metalById(PAIRS[i][0])) : mix(c.bgSurface, c.stroke, 0.5);
    rr(ctx, cx, y0, cell, cell, 4);
    ctx.fillStyle = col;
    ctx.fill();
    if (done) {
      ctx.strokeStyle = c.bgDeep;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + 3.5, y0 + cell / 2);
      ctx.lineTo(cx + cell / 2, y0 + cell - 4);
      ctx.lineTo(cx + cell - 3, y0 + 3.5);
      ctx.stroke();
    } else {
      rr(ctx, cx + 0.5, y0 + 0.5, cell - 1, cell - 1, 4);
      ctx.strokeStyle = alpha(c.stroke, 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

// -- Extras for the what-if and the real cells ------------------------------------
/** A small lamp: dark unless the cell can push hard enough. */
export function drawLamp(ctx, c, x, y, lit, t) {
  if (lit > 0) {
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.22 * lit);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(x - 14, y);
  ctx.lineTo(x - 9, y - 13);
  ctx.lineTo(x + 13, y - 13);
  ctx.lineTo(x + 18, y);
  ctx.lineTo(x + 13, y + 13);
  ctx.lineTo(x - 9, y + 13);
  ctx.closePath();
  ctx.fillStyle = lit > 0 ? c.warning : mix(c.raised, c.labelMuted, 0.4);
  ctx.fill();
  ctx.strokeStyle = darken(c.bgDeep, 0.1);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  if (lit > 0) {
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 5);
    ctx.lineTo(x + 5, y - 5);
    ctx.moveTo(x - 5, y + 1);
    ctx.lineTo(x + 2, y + 1);
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** A wick bridge joining two beakers. o: { x, yTop, yBot, half }. */
export function drawSaltBridge(ctx, c, o) {
  const { x, yTop, yBot, half } = o;
  const wick = mix(c.waste, c.label, 0.3);
  ctx.beginPath();
  ctx.moveTo(x - half, yBot);
  ctx.lineTo(x - half, yTop + 14);
  ctx.quadraticCurveTo(x - half, yTop, x, yTop);
  ctx.quadraticCurveTo(x + half, yTop, x + half, yTop + 14);
  ctx.lineTo(x + half, yBot);
  ctx.strokeStyle = darken(wick, 0.35);
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = wick;
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = lighten(wick, 0.4);
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

/**
 * A small lamp wants about 1.5 V: the torch bulb that runs off the AA cell at
 * the top of this lesson's last panel. Anything less is dark, whatever the
 * meter says. (A red LED is the fussiest load there is and would want nearer
 * 2 V, which is why Book III.9.1 and III.9.3 say about 2; this is a different
 * load, so the two numbers do not have to agree.) No lamp drawn in this lesson
 * reaches the threshold: the lemon is 1.0 V and the concentration cell 0.06 V.
 */
export function lampBrightness(volts) {
  return volts >= 1.5 ? 1 : 0;
}

/** A torch AA cell: zinc can, manganese dioxide rod, 1.5 V. */
export function drawTorchCell(ctx, c, x, y, s = 1) {
  const w = 42 * s, h = 80 * s;
  rr(ctx, x - w / 2 + 3, y - h + 5, w, h, 8);
  ctx.fillStyle = darken(c.s5, 0.4);
  ctx.fill();
  rr(ctx, x - w / 2, y - h, w, h, 8);
  ctx.fillStyle = c.s5;
  ctx.fill();
  rr(ctx, x - w / 2 + 5, y - h + 6, 5, h - 18, 3);
  ctx.fillStyle = lighten(c.s5, 0.5);
  ctx.fill();
  rr(ctx, x - w / 2, y - 16 * s, w, 16 * s, 4);
  ctx.fillStyle = c.s8;
  ctx.fill();
  rr(ctx, x - 9 * s, y - h - 7 * s, 18 * s, 9 * s, 4);
  ctx.fillStyle = darken(c.s8, 0.25);
  ctx.fill();
  drawFace(ctx, c, x, y - 44 * s, 11 * s, c.s5, 'calm', 0);
  // the + goes at the top, by the nub that is the positive end of a real cell
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 15 * s);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('+', x, y - h + 17 * s);
}

/** A lemon cell: a nimbu with a zinc strip and a copper coin pushed into it. */
export function drawNimbuCell(ctx, c, x, y, s = 1) {
  const rx = 48 * s, ry = 38 * s;
  ellipse(ctx, x, y + 4, rx, ry);
  ctx.fillStyle = darken(c.s2, 0.35);
  ctx.fill();
  ellipse(ctx, x, y, rx, ry);
  ctx.fillStyle = c.s2;
  ctx.fill();
  ellipse(ctx, x - rx * 0.3, y - ry * 0.35, rx * 0.36, ry * 0.3, -0.5);
  ctx.fillStyle = lighten(c.s2, 0.45);
  ctx.fill();
  rr(ctx, x - 26 * s, y - ry - 16 * s, 9 * s, 34 * s, 4);
  ctx.fillStyle = darken(c.s1, 0.35);
  ctx.fill();
  rr(ctx, x - 26 * s, y - ry - 16 * s, 9 * s, 31 * s, 4);
  ctx.fillStyle = c.s1;
  ctx.fill();
  rr(ctx, x + 17 * s, y - ry - 12 * s, 9 * s, 30 * s, 4);
  ctx.fillStyle = darken(c.s8, 0.35);
  ctx.fill();
  rr(ctx, x + 17 * s, y - ry - 12 * s, 9 * s, 27 * s, 4);
  ctx.fillStyle = c.s8;
  ctx.fill();
  drawFace(ctx, c, x + 1, y + 3, 12 * s, c.s2, 'eager', 0);
}

/** A car battery: six lead cells in a row, 12 V. */
export function drawCarBattery(ctx, c, x, y, s = 1) {
  const w = 108 * s, h = 62 * s;
  rr(ctx, x - w / 2 + 3, y - h + 5, w, h, 9);
  ctx.fillStyle = darken(c.raised, 0.4);
  ctx.fill();
  const shell = mix(c.raised, c.stroke, 0.22);
  rr(ctx, x - w / 2, y - h, w, h, 9);
  ctx.fillStyle = shell;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const cw = (w - 20 * s) / 6;
  for (let i = 0; i < 6; i++) {
    const cx = x - w / 2 + 10 * s + cw * (i + 0.5);
    rr(ctx, cx - cw * 0.36, y - h + 12 * s, cw * 0.72, 26 * s, 4);
    ctx.fillStyle = mix(shell, c.s6, 0.6);
    ctx.fill();
    rr(ctx, cx - cw * 0.2, y - h + 7 * s, cw * 0.4, 6 * s, 2);
    ctx.fillStyle = c.s8;
    ctx.fill();
  }
  drawFace(ctx, c, x, y - 12 * s, 12 * s, shell, 'plain', 0);
  for (const sgn of [-1, 1]) {
    ellipse(ctx, x + sgn * (w / 2 - 14 * s), y - h - 3 * s, 6 * s, 4 * s);
    ctx.fillStyle = sgn < 0 ? c.s6 : c.s5;
    ctx.fill();
  }
}

/** A flame above a burning strip, for the reactivity beat; s scales how big. */
export function drawBurnMark(ctx, c, x, y, s, t) {
  drawFlame(ctx, c, x, y, s, t);
}
