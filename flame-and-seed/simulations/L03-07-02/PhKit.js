/**
 * PhKit - the pH bench the three scenes of L03-07-02 share: Ajji's pen pH meter,
 * beakers and bottles, the cut-away that counts loose hydrogen ions per ten
 * million water molecules, the 0-14 ruler (ten-times, or Kabir's plain count),
 * the two-rooms panel for a strong and a weak acid, and a pour animation.
 *
 * The one number the whole lesson turns on: at pH ph there are 10^(7-ph) loose
 * hydrogen ions for every 550 million water molecules. At pH 7 that is exactly
 * one, and one hydroxide ion with it - pure water. Every step of pH is ten times.
 *
 * Not a scene: no class export here that the harness could mistake for one.
 * Colours from StoryKit's closed palette only.
 */
import {
  rr, ellipse, pill, mix, lighten, darken, alpha, font,
  drawCard, drawWall, drawShelf, mulberry32, sparkle,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';

export { drawKabir };

// -- the numbers ---------------------------------------------------------------------

/** Loose hydrogen ions per 550 million water molecules at pH ph. */
export function countFor(ph) {
  return Math.pow(10, 7 - ph);
}

/** How many times more hydrogen ions pH a carries than pH b (a lower ph wins). */
export function timesBetween(a, b) {
  return Math.pow(10, b - a);
}

function group(intPart) {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** 1000000 -> "1,000,000"; 0.1 -> "0.1"; 0.0032 -> "0.0032". */
export function fmtCount(n) {
  if (!isFinite(n) || n <= 0) return '0';
  if (n >= 100) return group(String(Math.round(n)));
  if (n >= 1) return String(Math.round(n * 10) / 10);
  if (n >= 0.1) return String(Math.round(n * 10) / 10);
  if (n >= 0.01) return String(Math.round(n * 100) / 100);
  return String(Math.round(n * 1000) / 1000);
}

export function fmtTimes(n) {
  const t = n >= 100 ? group(String(Math.round(n))) : String(Math.round(n * 10) / 10);
  return `${t}\u00d7`;
}

/** A pH shown to one decimal, the way Ajji's meter prints it. */
export function fmtPh(ph) {
  return ph.toFixed(1);
}

/** The six samples the lesson has already met (blk-...-s01 and the s05 question). */
export const SAMPLES = {
  acid: { key: 'acid', ph: 1.0, name: "chemist's acid", short: 'acid', col: 'glass', juice: null },
  nimbu: { key: 'nimbu', ph: 2.4, name: 'nimbu', short: 'nimbu', col: 's2', juice: 'lemon' },
  vinegar: { key: 'vinegar', ph: 2.8, name: 'vinegar', short: 'vinegar', col: 's2', juice: null },
  water: { key: 'water', ph: 7.2, name: 'tap water', short: 'tap water', col: 'water', juice: null },
  soap: { key: 'soap', ph: 9.5, name: 'soap water', short: 'soap water', col: 's7', juice: null },
  blood: { key: 'blood', ph: 7.4, name: 'blood', short: 'blood', col: 's6', juice: null },
};
export const SAMPLE_ORDER = ['acid', 'nimbu', 'vinegar', 'water', 'soap'];

/** A liquid's colour: the sample's own colour, pulled toward the surface so it reads as a liquid. */
export function liquidCol(c, key) {
  return mix(c[key], c.bgSurface, 0.42);
}

/** False-colour for a pH scale: red, amber, green at 7, then blue for a base. */
export function phCol(c, ph) {
  const k = Math.max(0, Math.min(14, ph));
  const stops = [[0, c.s6], [4.2, c.warning], [7, c.good], [14, c.water]];
  for (let i = 0; i < stops.length - 1; i++) {
    const [a, ca] = stops[i];
    const [b, cb] = stops[i + 1];
    if (k <= b) return mix(ca, cb, (k - a) / (b - a));
  }
  return c.water;
}

// -- the cut-away: loose hydrogen ions per 550 million water molecules ----------------

const JIT = {};
function jitterFor(n) {
  if (!JIT[n]) {
    const rnd = mulberry32(9001 + n);
    const a = new Array(n * 2);
    for (let i = 0; i < n * 2; i++) a[i] = (rnd() - 0.5) * 0.17;
    JIT[n] = a;
  }
  return JIT[n];
}

/**
 * How many of the field's slots are lit at pH ph. The field is full at pH 1
 * (a million balls), so every step empties a tenth of it.
 */
export function litFor(ph, n) {
  const k = Math.round(n * Math.min(1, Math.pow(10, 1 - ph)));
  if (k < 1 && countFor(ph) >= 0.05) return 1;
  return k;
}

/**
 * The ball field: a box of faint water molecules, with the hydrogen ions lit
 * on top of them. box = {x, y, w, h}; the field is square inside it.
 */
export function drawBallField(ctx, c, box, lit, o = {}) {
  const cols = o.cols ?? 24;
  const rows = o.rows ?? cols;
  const cw = box.w / cols, ch = box.h / rows;
  const r = Math.min(cw, ch) * (o.r ?? 0.36);
  const j = jitterFor(cols * rows);
  const at = (k) => [
    box.x + (Math.floor(k / rows) + 0.5) * cw + j[k * 2],
    box.y + (rows - 1 - (k % rows) + 0.5) * ch + j[k * 2 + 1],
  ];
  rr(ctx, box.x - 7, box.y - 7, box.w + 14, box.h + 14, 10);
  ctx.fillStyle = mix(c.bgDeep, c.water, 0.18);
  ctx.fill();
  ctx.strokeStyle = alpha(c.water, 0.35);
  ctx.lineWidth = 2;
  ctx.stroke();
  const dim = o.dimCol ?? c.water;
  for (let k = 0; k < cols * rows; k++) {
    const [x, y] = at(k);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = alpha(dim, 0.5);
    ctx.fill();
  }
  const col = o.col ?? c.s2;
  const solo = lit === 1 && o.solo !== false;
  const soloR = Math.min(cw, ch) * 1.25;
  const mid = [box.x + box.w / 2, box.y + box.h / 2];
  if (solo) {
    const [x, y] = mid;
    ctx.beginPath();
    ctx.arc(x, y, soloR * 2.1, 0, Math.PI * 2);
    ctx.fillStyle = alpha(col, 0.12);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, soloR * 1.45, 0, Math.PI * 2);
    ctx.fillStyle = alpha(col, 0.22);
    ctx.fill();
  }
  for (let k = 0; k < lit; k++) {
    const [x, y] = solo ? mid : at(k);
    const rr0 = solo ? soloR : r * 0.82;
    ctx.beginPath();
    ctx.arc(x, y + 1.6, rr0, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.42);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, rr0, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    if (!solo) {
      ctx.beginPath();
      ctx.arc(x - rr0 * 0.3, y - rr0 * 0.32, rr0 * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = lighten(col, 0.62);
      ctx.fill();
    }
  }
}

/** The count under a ball field, big: "1,000,000" over its unit caption. */
export function drawCount(ctx, c, cx, cy, ph, o = {}) {
  const size = o.size ?? 25;
  const txt = o.text ?? fmtCount(countFor(ph));
  const pop = o.pop ?? 0;
  ctx.save();
  ctx.fillStyle = o.col ?? c.label;
  ctx.font = font(c, 800, Math.round(size * (1 + pop * 0.12)), true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(txt, cx, cy);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  const lines = o.lines ?? ['hydrogen ions', 'per 550 million', 'water'];
  lines.forEach((ln, i) => ctx.fillText(ln, cx, cy + size * 0.6 + 12 + i * 19));
  ctx.restore();
  return txt;
}

/** Card + title + square ball field + the count, laid out inside panel. */
export function drawCutawayCard(ctx, c, panel, ph, o = {}) {
  const cols = o.cols ?? 24;
  drawCard(ctx, c, panel.x, panel.y, panel.w, panel.h);
  if (o.title) pill(ctx, c, o.title, panel.x + 16, panel.y + 17, { bg: c.s5, size: 14, align: 'left' });
  const top = panel.y + (o.title ? 36 : 14);
  const side = Math.min(panel.h - (top - panel.y) - 22 - (o.foot ? 34 : 0), panel.w * 0.56);
  const field = { x: panel.x + 16, y: top, w: side, h: side };
  drawBallField(ctx, c, field, litFor(ph, cols * cols), { cols, col: o.col, solo: o.solo });
  const cx = panel.x + 16 + side + 12 + (panel.w - 44 - side) / 2;
  drawCount(ctx, c, cx, top + side / 2 - 10, ph, { size: o.size ?? 25, col: o.textCol, pop: o.pop });
  if (o.foot) pill(ctx, c, o.foot, panel.x + panel.w / 2, panel.y + panel.h - 18, { bg: o.footCol ?? c.labelMuted, size: 14 });
  return field;
}

// -- Ajji's pen pH meter -----------------------------------------------------------------

function steel(c) {
  return mix(c.labelMuted, c.bgSurface, 0.18);
}

/** The meter box: a steel case with a green LCD printing pH, popped on a change. */
export function drawPhMeter(ctx, c, x, y, ph, o = {}) {
  const w = o.w ?? 176, h = o.h ?? 76;
  const st = steel(c);
  rr(ctx, x, y + 5, w, h, 10);
  ctx.fillStyle = darken(st, 0.42);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = st;
  ctx.fill();
  rr(ctx, x + 9, y + 6, w - 18, 5, 3);
  ctx.fillStyle = lighten(st, 0.38);
  ctx.fill();
  const dw = w - 26, dh = h - 20;
  rr(ctx, x + 13, y + 10, dw, dh, 7);
  ctx.fillStyle = mix(c.bgDeep, c.good, 0.15);
  ctx.fill();
  const pop = o.pop ?? 0;
  ctx.fillStyle = c.good;
  ctx.font = font(c, 800, Math.round(30 * (1 + pop * 0.15)), true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.text ?? fmtPh(ph), x + 13 + dw / 2, y + 10 + dh / 2);
  ctx.beginPath();
  ctx.arc(x + w - 15, y + h - 13, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = o.lit === false ? darken(st, 0.3) : c.accent;
  ctx.fill();
  return { x, y, w, h };
}

/** The probe itself: a pen with a metal tip, from (x0,y0) down to the tip (x1,y1). */
export function drawProbe(ctx, c, x0, y0, x1, y1, o = {}) {
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const nx = -uy, ny = ux;
  const bodyLen = Math.max(28, len - 24);
  ctx.save();
  ctx.lineCap = 'round';
  // metal tip
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - ux * 22 + nx * 3.5, y1 - uy * 22 + ny * 3.5);
  ctx.lineTo(x1 - ux * 22 - nx * 3.5, y1 - uy * 22 - ny * 3.5);
  ctx.closePath();
  ctx.fillStyle = darken(c.labelMuted, 0.25);
  ctx.fill();
  // body
  const bx = x1 - ux * bodyLen, by = y1 - uy * bodyLen;
  const bw = 15;
  ctx.beginPath();
  ctx.moveTo(bx + nx * bw, by + ny * bw);
  ctx.lineTo(x1 - ux * 20 + nx * bw, y1 - uy * 20 + ny * bw);
  ctx.quadraticCurveTo(x1 - ux * 8 + nx * bw, y1 - uy * 8 + ny * bw, x1 - ux * 8 - nx * bw * 0.6, y1 - uy * 8);
  ctx.lineTo(x1 - ux * 8 + nx * bw * 0.6, y1 - uy * 8);
  ctx.quadraticCurveTo(x1 - ux * 20 - nx * bw, y1 - uy * 20 - ny * bw, bx - nx * bw, by - ny * bw);
  ctx.closePath();
  ctx.fillStyle = darken(c.accent, 0.3);
  ctx.fill();
  ctx.fillStyle = mix(c.accent, c.bgDeep, 0.25);
  ctx.fill();
  // highlight stripe along the barrel
  ctx.beginPath();
  ctx.moveTo(bx + nx * bw * 0.45, by + ny * bw * 0.45);
  ctx.lineTo(x1 - ux * 22 + nx * bw * 0.45, y1 - uy * 22 + ny * bw * 0.45);
  ctx.strokeStyle = alpha(lighten(c.accent, 0.55), 0.8);
  ctx.lineWidth = 3;
  ctx.stroke();
  // the cap end
  ctx.beginPath();
  ctx.arc(bx, by, bw * 0.95, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.accent, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx, by, bw * 0.55, 0, Math.PI * 2);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.restore();
  return { x: bx, y: by };
}

/** A soft cable from the probe's cap to the meter box. */
export function drawCable(ctx, c, ax, ay, bx, by, col) {
  ctx.save();
  ctx.strokeStyle = alpha(col ?? c.waste, 0.9);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.quadraticCurveTo((ax + bx) / 2, Math.min(ay, by) - 34, bx, by);
  ctx.stroke();
  ctx.restore();
}

// -- glassware ---------------------------------------------------------------------------

/**
 * A straight-sided beaker. box = {x0, x1, y0, y1}; o.depth is the liquid depth
 * as a fraction of the height, o.col the liquid colour, o.bubbles how many rise.
 */
export function drawBeaker(ctx, c, box, o = {}) {
  const { x0, x1, y0, y1 } = box;
  const w = x1 - x0, h = y1 - y0;
  const depth = Math.max(0, Math.min(1, o.depth ?? 0));
  const liq = o.col ?? c.water;
  const top = y1 - h * depth - 2;
  if (depth > 0.015) {
    ctx.save();
    rr(ctx, x0 + 2, top, w - 4, y1 - top, 4);
    ctx.clip();
    ctx.fillStyle = mix(liq, c.bgDeep, 0.22);
    ctx.fillRect(x0, top, w, y1 - top);
    ctx.fillStyle = liq;
    ctx.fillRect(x0, top, w, h * depth);
    // cushion at the foot
    ctx.fillStyle = darken(liq, 0.35);
    ctx.fillRect(x0, y1 - 7, w, 7);
    // bubbles, drawn from the clock so nothing in the model ever moves
    const nb = o.bubbles ?? 0;
    for (let i = 0; i < nb; i++) {
      const u = ((o.t ?? 0) * 0.42 + i / nb) % 1;
      const bx = x0 + 12 + ((i * 37) % Math.max(1, w - 24));
      const by = y1 - 8 - u * (y1 - top - 12);
      const br = 1.6 + (i % 3) * 0.7;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fillStyle = alpha(lighten(liq, 0.65), 0.85);
      ctx.fill();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(x0 + 3, top);
    ctx.lineTo(x1 - 3, top);
    ctx.strokeStyle = alpha(lighten(liq, 0.55), 0.95);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  // glass
  rr(ctx, x0, y0, w, h, 8);
  ctx.strokeStyle = alpha(c.glass, 0.92);
  ctx.lineWidth = 3.5;
  ctx.stroke();
  rr(ctx, x0 - 5, y0 - 6, w + 10, 9, 4);
  ctx.fillStyle = alpha(c.glass, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x0 + 10, y0 + 14);
  ctx.lineTo(x0 + 10, y1 - 14);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.7), 0.7);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  return top;
}

/** A labelled bottle or vial. kind: 'jug' | 'vinegar' | 'blood' | 'water'. */
export function drawBottle(ctx, c, x, y, kind, o = {}) {
  const s = o.s ?? 1;
  const tint = kind === 'blood' ? c.s6 : kind === 'jug' || kind === 'water' ? c.water : c.s2;
  const w = (kind === 'jug' ? 62 : 44) * s;
  const h = (kind === 'jug' ? 74 : 96) * s;
  const x0 = x - w / 2, y0 = y - h;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.tilt ?? 0);
  ctx.translate(-x, -y);
  rr(ctx, x0, y0 + 5, w, h, 9);
  ctx.fillStyle = darken(c.glass, 0.3);
  ctx.fill();
  rr(ctx, x0, y0, w, h, 9);
  ctx.fillStyle = alpha(c.glass, 0.22);
  ctx.fill();
  // contents
  if (kind !== 'jug') {
    ctx.save();
    rr(ctx, x0 + 4, y0 + h * 0.34, w - 8, h * 0.66 - 4, 6);
    ctx.clip();
    ctx.fillStyle = mix(tint, c.bgDeep, 0.2);
    ctx.fillRect(x0, y0 + h * 0.34, w, h);
    ctx.fillStyle = tint;
    ctx.fillRect(x0, y0 + h * 0.34, w, h * 0.5);
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(x0 + 4, y0 + h * 0.34);
    ctx.lineTo(x0 + w - 4, y0 + h * 0.34);
    ctx.strokeStyle = alpha(lighten(tint, 0.55), 0.9);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  if (kind === 'jug') {
    ctx.beginPath();
    ctx.arc(x0 + w - 6, y0 + h * 0.4, 13, -Math.PI * 0.45, Math.PI * 0.55);
    ctx.strokeStyle = alpha(c.glass, 0.9);
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  // neck + cap
  const nw = w * 0.36;
  rr(ctx, x - nw / 2, y0 - 16 * s, nw, 20 * s, 4);
  ctx.fillStyle = alpha(c.glass, 0.3);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  rr(ctx, x - nw / 2 - 2, y0 - 22 * s, nw + 4, 12 * s, 4);
  ctx.fillStyle = kind === 'vinegar' ? darken(c.wood, 0.25) : darken(c.accent, 0.1);
  ctx.fill();
  // label
  rr(ctx, x0 + 6, y0 + h * 0.44, w - 12, 26 * s, 5);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x0 + 11, y0 + h * 0.44 + 9);
  ctx.lineTo(x0 + w - 11, y0 + h * 0.44 + 9);
  ctx.moveTo(x0 + 11, y0 + h * 0.44 + 18);
  ctx.lineTo(x0 + w - 18, y0 + h * 0.44 + 18);
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  // highlight
  ctx.beginPath();
  ctx.moveTo(x0 + 8, y0 + 12);
  ctx.lineTo(x0 + 8, y - 12);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.7), 0.7);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** A lemon slice to say nimbu. */
export function drawLemonSlice(ctx, c, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s2, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c.s2, 0.25);
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ellipse(ctx, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.3, r * 0.18, a);
    ctx.fillStyle = c.s2;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, r * 0.14, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c.s2, 0.6);
  ctx.fill();
}

// -- the pH ruler -----------------------------------------------------------------------

/**
 * The 0-14 scale as a bar with a tick every unit. mode 'log' is the real scale
 * (each step is ten times); mode 'plain' is Kabir's linear count, where one
 * full unit is a million hydrogen ions per 550 million water molecules.
 */
export function rulerX(box, ph, mode = 'log') {
  const v = mode === 'plain' ? Math.max(0, Math.min(14, countFor(ph) / 1e6)) : ph;
  return box.x + 1 + (Math.max(0, Math.min(14, v)) / 14) * (box.w - 2);
}

export function drawRuler(ctx, c, box, o = {}) {
  const mode = o.mode ?? 'log';
  const bh = o.h ?? 20;
  const seg = 14;
  for (let i = 0; i < seg; i++) {
    const x = box.x + (i * (box.w - 2)) / seg;
    const w = (box.w - 2) / seg + 0.6;
    rr(ctx, x, box.y, w, bh, 3);
    ctx.fillStyle = phCol(c, (i + 0.5) * (14 / seg));
    ctx.fill();
  }
  rr(ctx, box.x, box.y, box.w, bh, 5);
  ctx.strokeStyle = alpha(c.bgDeep, 0.35);
  ctx.lineWidth = 2;
  ctx.stroke();
  // unit ticks
  ctx.beginPath();
  for (let i = 0; i <= 14; i++) {
    const x = box.x + 1 + (i / 14) * (box.w - 2);
    ctx.moveTo(x, box.y + bh);
    ctx.lineTo(x, box.y + bh + (i % 7 === 0 ? 9 : 5));
  }
  ctx.strokeStyle = alpha(c.labelMuted, 0.85);
  ctx.lineWidth = 2;
  ctx.stroke();
  // the 7 tick, named - Kabir's plain count has no 7 on it
  if (o.seven !== false) {
  const x7 = rulerX(box, 7, mode);
  ctx.beginPath();
  ctx.moveTo(x7, box.y - 9);
  ctx.lineTo(x7, box.y + bh + 12);
  ctx.strokeStyle = c.label;
  ctx.lineWidth = 3;
  ctx.stroke();
  if (o.neutral !== null) pill(ctx, c, o.neutral ?? 'pure water', x7, o.neutralBelow ? box.y + bh + 42 : box.y - 20, { bg: c.good, size: 14 });
  else if (o.drop) {
    // a plain drop of water at 7, before the lesson names it
    ctx.beginPath();
    ctx.moveTo(x7, box.y - 12);
    ctx.quadraticCurveTo(x7 + 9, box.y - 24, x7, box.y - 30);
    ctx.quadraticCurveTo(x7 - 9, box.y - 24, x7, box.y - 12);
    ctx.closePath();
    ctx.fillStyle = c.water;
    ctx.fill();
  }
  }
  if (o.ends !== false) {
    pill(ctx, c, o.leftTag ?? 'acid', box.x + 4, box.y + bh + 42, { bg: c.s6, size: 14, align: 'left' });
    pill(ctx, c, o.rightTag ?? 'base', box.x + box.w - 4, box.y + bh + 42, { bg: c.water, size: 14, align: 'right' });
  }
  if (o.numbers) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const v of [0, 2, 4, 6, 7, 8, 10, 12, 14]) {
      ctx.fillText(String(v), box.x + 1 + (v / 14) * (box.w - 2), box.y + bh + 18);
    }
  }
  if (o.caption) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.caption, box.x + box.w / 2, box.y + bh + 46);
  }
}

/** A pin on the ruler for one sample, with its value printed beside it. */
export function drawRulerMark(ctx, c, box, ph, o = {}) {
  const mode = o.mode ?? 'log';
  const x = rulerX(box, ph, mode);
  const y = box.y + (o.up ? -2 : (o.h ?? 20) + 2) + (o.dy ?? 0);
  ctx.beginPath();
  ctx.moveTo(x, y + (o.up ? 6 : -6));
  ctx.lineTo(x, y - (o.up ? 6 : -6));
  ctx.strokeStyle = o.col ?? c.label;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fillStyle = darken(o.col ?? c.label, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 1, 6, 0, Math.PI * 2);
  ctx.fillStyle = o.col ?? c.label;
  ctx.fill();
  if (o.text) pill(ctx, c, o.text, x, o.up ? box.y - 20 : y + 20, { bg: o.col ?? c.label, size: 14 });
  return x;
}

// -- two rooms: a strong acid and a weak one -----------------------------------------------

/**
 * A room with a door of height door (0..1) in its right wall, `hold` hydrogen
 * balls still inside it and `free` already loose in the water outside. Used for
 * "a strong acid gives everything up, a weak one holds most back".
 */
export function drawRoom(ctx, c, box, o = {}) {
  const rw = o.roomW ?? box.w * 0.6;
  const rx0 = box.x, rx1 = box.x + rw;
  const y0 = box.y;
  const h = box.h;
  const water = mix(c.bgDeep, c.water, 0.18);
  // the water, filling everything the room does not stand in
  rr(ctx, box.x, y0, box.w, h, 10);
  ctx.fillStyle = water;
  ctx.fill();
  // the room itself, with a floor and a wall you can see in both themes
  const wall = mix(c.bgSurface, c.s5, 0.16);
  rr(ctx, rx0, y0, rw, h, 10);
  ctx.fillStyle = darken(wall, 0.3);
  ctx.fill();
  rr(ctx, rx0, y0, rw, h - 5, 10);
  ctx.fillStyle = wall;
  ctx.fill();
  rr(ctx, rx0, y0, rw, h, 10);
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  // the doorway, cut through the right wall
  const dh = Math.max(14, (o.door ?? 1) * h * 0.7);
  const dy = y0 + (h - dh) / 2;
  ctx.fillStyle = water;
  ctx.fillRect(rx1 - 4, dy + 1, 9, dh - 2);
  ctx.beginPath();
  ctx.moveTo(rx1 - 1, dy);
  ctx.lineTo(rx1 - 1, dy + dh);
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  // the floor
  ctx.beginPath();
  ctx.moveTo(rx0 + 10, y0 + h - 12);
  ctx.lineTo(rx1 - 3, y0 + h - 12);
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  // the acid's own body, held against the left wall
  const ax = rx0 + 28, ay = y0 + h * 0.42;
  ctx.beginPath();
  ctx.arc(ax, ay + 2, 16, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s5, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ax, ay, 16, 0, Math.PI * 2);
  ctx.fillStyle = c.s5;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ax - 5, ay - 5, 5, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c.s5, 0.55);
  ctx.fill();
  return { ax, ay, rx0, rx1, rw, dy, dh, y0, y1: y0 + h, doorY: dy + dh / 2 };
}

/** One hydrogen: a bright ball with a plus. */
export function drawH(ctx, x, y, r, col, t, o = {}) {
  ctx.beginPath();
  ctx.arc(x, y + 1.6, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  if (r > 4) {
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.32, r * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.62);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - r * 0.4, y + r * 0.1);
    ctx.lineTo(x + r * 0.4, y + r * 0.1);
    ctx.moveTo(x, y - r * 0.3);
    ctx.lineTo(x, y + r * 0.5);
    ctx.strokeStyle = darken(col, 0.55);
    ctx.lineWidth = Math.max(1.4, r * 0.18);
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  if (o.halo) {
    ctx.beginPath();
    ctx.arc(x, y, r * 1.9, 0, Math.PI * 2);
    ctx.fillStyle = alpha(col, 0.22);
    ctx.fill();
  }
  if (o.face) {
    ctx.beginPath();
    ctx.arc(x - r * 0.34, y - r * 0.16, r * 0.13, 0, Math.PI * 2);
    ctx.arc(x + r * 0.34, y - r * 0.16, r * 0.13, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.75);
    ctx.fill();
  }
}

/**
 * A grid of hydrogen balls, used for the 63 a weak acid holds back. cells is
 * how many have escaped (0..total); the rest sit in the room.
 */
export function drawHGrid(ctx, c, x0, y0, w, h, total, r) {
  const cols = Math.max(1, Math.round(Math.sqrt((total * w) / h)));
  const rows = Math.ceil(total / cols);
  const cw = w / cols, ch = h / rows;
  for (let i = 0; i < total; i++) {
    const cx = x0 + (i % cols) * cw + cw / 2;
    const cy = y0 + Math.floor(i / cols) * ch + ch / 2;
    drawH(ctx, cx, cy, Math.min(r, cw * 0.4, ch * 0.4), c.s2, 0);
  }
  return { cols, rows };
}

// -- a reading list ------------------------------------------------------------------------

/**
 * A card of rows: left text and a right value, used for every "your numbers"
 * record in this folder. rows = [{ l, r, col }].
 */
export function drawRows(ctx, c, box, title, rows, o = {}) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  if (title) pill(ctx, c, title, box.x + 16, box.y + 18, { bg: o.titleCol ?? c.s5, size: 14, align: 'left' });
  const top = box.y + (title ? 38 : 14);
  const rh = o.rh ?? 21;
  const n = Math.min(rows.length, Math.floor((box.y + box.h - 10 - top) / rh));
  for (let i = 0; i < n; i++) {
    const r = rows[i];
    const y = top + i * rh + rh / 2;
    if (r.col) {
      ctx.beginPath();
      ctx.arc(box.x + 20, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = r.col;
      ctx.fill();
    }
    ctx.fillStyle = r.col && !o.dimLeft ? c.label : c.labelMuted;
    ctx.font = font(c, 700, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.l, box.x + (r.col ? 32 : 18), y);
    ctx.fillStyle = r.col ?? c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'right';
    ctx.fillText(r.r, box.x + box.w - 16, y);
  }
  if (rows.length > n) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`+${rows.length - n} more`, box.x + box.w - 16, top + n * rh + 4);
  }
  return n;
}

// -- the pour ---------------------------------------------------------------------------------

/**
 * A jug (or a vinegar bottle) lifted off the bench, tipped, and poured. The
 * jug is only in the air while busy(); at rest the scene draws it on the bench.
 * One pour at a time: begin() starts it, fill is 0..1 through the pour.
 */
export class Pour {
  constructor() {
    this.reset();
  }

  reset() {
    this.t = -1;
    this.dur = 1.3;
  }

  begin() {
    this.t = 0;
  }

  update(d) {
    if (this.t < 0) return;
    this.t += d;
    if (this.t > this.dur) this.t = -1;
  }

  get busy() { return this.t >= 0; }
  /** 0..1 through the pour. */
  get u() { return this.t < 0 ? 1 : Math.min(1, this.t / this.dur); }
  /** 0..1: how far the jug has lifted and tipped over. */
  get lift() {
    if (this.t < 0) return 0;
    const u = this.u;
    if (u < 0.2) return u / 0.2;
    if (u < 0.74) return 1;
    return Math.max(0, 1 - (u - 0.74) / 0.26);
  }
  /** 0..1: how far the level in the target beaker has climbed. */
  get fill() { return Math.max(0, Math.min(1, (this.u - 0.2) / 0.54)); }

  /**
   * o = { kind, s, rest:[x,y], air:[x,y], tx, surfY, t, col }
   * rest - the jug's foot on the bench; air - where it is held to pour.
   */
  draw(ctx, c, o) {
    const k = this.lift;
    if (k <= 0.01) return;
    const s = o.s ?? 0.85;
    const x = o.rest[0] + (o.air[0] - o.rest[0]) * k;
    const y = o.rest[1] + (o.air[1] - o.rest[1]) * k;
    drawBottle(ctx, c, x, y, o.kind ?? 'jug', { s, tilt: -0.52 * k });
    // the spout, once the jug is over the beaker
    const lipX = x - 30 * s * k;
    const lipY = y - 64 * s;
    if (this.fill > 0.02) {
      const col = o.col ?? c.water;
      ctx.save();
      ctx.strokeStyle = alpha(col, 0.9);
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lipX, lipY + 6);
      ctx.quadraticCurveTo(lipX - 12, (lipY + o.surfY) / 2, o.tx, o.surfY - 2);
      ctx.stroke();
      ctx.strokeStyle = alpha(lighten(col, 0.6), 0.85);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + (o.t ?? 0) * 4;
        const rr0 = 2.4 + (i % 2) * 1.2;
        ctx.beginPath();
        ctx.arc(o.tx + Math.cos(a) * 13, o.surfY - 4 + Math.sin(a) * 5, rr0, 0, Math.PI * 2);
        ctx.fillStyle = alpha(lighten(col, 0.6), 0.8);
        ctx.fill();
      }
    }
  }
}

// -- the vertical ladder (the same 0-14 scale, stood up) -----------------------------------

/** box = {x, y, w, h}: a 0-14 bar running bottom (acid) to top (base). */
export function drawLadder(ctx, c, box, o = {}) {
  const seg = 14;
  for (let i = 0; i < seg; i++) {
    const hh = (box.h - 4) / seg;
    const y = box.y + box.h - 2 - (i + 1) * hh;
    rr(ctx, box.x, y, box.w, hh + 0.6, 3);
    ctx.fillStyle = phCol(c, (i + 0.5) * (14 / seg));
    ctx.fill();
  }
  rr(ctx, box.x, box.y, box.w, box.h, 5);
  ctx.strokeStyle = alpha(c.bgDeep, 0.35);
  ctx.lineWidth = 2;
  ctx.stroke();
  // 0, 7 and 14 only, so the labels never crowd
  for (const v of [0, 7, 14]) {
    const y = box.y + box.h - (v / 14) * box.h;
    ctx.beginPath();
    ctx.moveTo(box.x + box.w, y);
    ctx.lineTo(box.x + box.w + (v === 7 ? 9 : 5), y);
    ctx.strokeStyle = v === 7 ? c.label : alpha(c.labelMuted, 0.9);
    ctx.lineWidth = v === 7 ? 3 : 2;
    ctx.stroke();
    ctx.fillStyle = v === 7 ? c.label : c.labelMuted;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(v), box.x + box.w + 12, y);
  }
  if (o.neutral) pill(ctx, c, o.neutral, box.x - 2, box.y + box.h / 2, { bg: c.good, size: 14, align: 'right' });
  return { x: box.x, y: box.y, w: box.w, h: box.h, at: (v) => box.y + box.h - (v / 14) * box.h };
}

/** A labelled marker on the ladder. label sits to the right of the bar. */
export function drawLadderMark(ctx, c, lad, ph, o = {}) {
  const y = lad.at(ph);
  const col = o.col ?? c.label;
  ctx.beginPath();
  ctx.moveTo(lad.x - 4, y);
  ctx.lineTo(lad.x + lad.w + 4, y);
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(lad.x + lad.w / 2, y, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(lad.x + lad.w / 2, y - 1, 6.5, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  if (o.label) pill(ctx, c, o.label, lad.x + lad.w + 20, y, { bg: col, size: 14, align: 'left' });
  return y;
}

// -- small shared pieces ------------------------------------------------------------------------

/** A soft sparkle burst, for the moment an acid's count lands. */
export function twinkle(ctx, x, y, t, col, k = 1) {
  const s = (0.6 + 0.4 * Math.sin(t * 4)) * k;
  sparkle(ctx, x, y, 9 * s, alpha(col, 0.9));
  sparkle(ctx, x - 16 * s, y + 8 * s, 5 * s, alpha(col, 0.7));
  sparkle(ctx, x + 15 * s, y + 6 * s, 6 * s, alpha(col, 0.7));
}

/** The bench every scene stands on. */
export function drawBench(ctx, c, y = 462, x1 = 672) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 8, x1, y);
}
