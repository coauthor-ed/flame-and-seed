/**
 * LeafColourKit - the Flame and the Seed, L05-09-02 "Green panels": the family
 * that answers "why is a leaf green?". One kit for the three LeafColourScene
 * scenes: the plant on the bench, the record of what the leaf absorbs and
 * throws back, the absorption plot, the zoom from the leaf down to one
 * chlorophyll, the electron's fixed rungs, and the smooth ladder of Kabir's
 * what-if world. No scene class lives here.
 *
 * Coordinates are the shared 680 x 520 design space. Reused, not redrawn: the
 * spectrum strip, photons and ticks come from L01-03-04/ShellLadderKit.js (the
 * rungs are I.3's rungs, so they must look like I.3's rungs); the marble, the
 * arrow, the energy bars and the thermometer come from shared/HillKit.js.
 *
 * Model numbers (the scene's own; the shapes are the real ones):
 *   six bands the torch can shine, in wavelength order:
 *     violet 400 nm, blue 430, green 550, yellow 580, orange 600, red 662
 *   chlorophyll's three allowed jumps, in eV above the resting electron:
 *     1.873 (red, 662 nm), 2.884 (blue, 430 nm), 3.100 (violet, 400 nm).
 *     E * lambda = 1240 eV nm, so every arrow and every rung below comes out of
 *     the same arithmetic. The ladder is drawn to 3.4 eV.
 *   a photon lifts an electron only when its energy is one of those three
 *     (within 0.03 eV). Green (2.25 eV), yellow (2.14) and orange (2.07) fall
 *     in the gap between rungs one and two, and pass.
 *   the leaf's absorbed fraction, rounded from measured green leaves: a whole
 *     leaf catches most of every colour, because light bounces many times inside
 *     it and helper pigments add their own bands; green is caught least.
 *     the leaf - violet 90, blue 92, green 75, yellow 79, orange 86, red 91 per cent.
 *     one molecule alone - the same two bands, narrower (28 and 26 nm) over a
 *     3% floor, so its dip is deeper and its bands are taller:
 *     violet 38, blue 87, green 3, yellow 4, orange 10, red 83 per cent.
 *     (The real third jump, the one at 400 nm, is folded into the width of
 *     the blue band rather than given a band of its own.)
 *   the what-if run: eight photons, violet blue green red orange blue yellow
 *     red, the same order in both worlds, so only the dial differs. Five of
 *     them fit a rung. The leaf starts at 27 C and climbs about 1.2 C per
 *     photon that slides back down as heat, to 36 C.
 */
import {
  rr, ellipse, blob, sparkle, pill, popAt, leader, font,
  mix, alpha, lighten, darken, mulberry32, outBack, drawShelf, drawCard,
} from '../shared/StoryKit.js';
import {
  EV_NM, NM_LO, NM_HI, uOf, spectrumCol, drawPhoton, drawTick, whiteish,
} from '../L01-03-04/ShellLadderKit.js';
import { drawMarble, arrow, drawThermo, levelLine } from '../shared/HillKit.js';

export { EV_NM, NM_LO, NM_HI, uOf, spectrumCol, drawPhoton, drawTick, whiteish };

// -- the bands ------------------------------------------------------------------

/** The six colours the torch can shine, violet first: the order of the strip. */
export const BANDS = [
  { key: 'violet', name: 'violet', nm: 400 },
  { key: 'blue', name: 'blue', nm: 430 },
  { key: 'green', name: 'green', nm: 550 },
  { key: 'yellow', name: 'yellow', nm: 580 },
  { key: 'orange', name: 'orange', nm: 600 },
  { key: 'red', name: 'red', nm: 662 },
];
export const bandOf = (k) => BANDS.find((b) => b.key === k) || BANDS[0];
/** The colour of a wavelength, out of the same seven palette hues I.3 uses. */
export const bandCol = (c, nm) => spectrumCol(c, uOf(nm));
export const bandColOf = (c, key) => bandCol(c, bandOf(key).nm);

/** chlorophyll's three allowed jumps: eV, and the band whose arrow lands there. */
export const RUNGS = [
  { ev: 1.873, key: 'red' },
  { ev: 2.884, key: 'blue' },
  { ev: 3.100, key: 'violet' },
];
/** The two bands that carry the absorptance curve, in nm with their widths. */
const ABS_BANDS = [
  { nm: 662, w: 40, amp: 0.80, sharp: 28 },
  { nm: 435, w: 46, amp: 0.86, sharp: 26 },
];
const FLOOR = { leaf: 0.06, mol: 0.03 };
export const LADDER_EV_MAX = 3.4;
export const RUNG_TOL = 0.03;
/** eV of a wavelength, the same arithmetic as I.3's 1240 / dE. */
export const evOf = (nm) => EV_NM / nm;
/** The rung a photon of this wavelength lifts an electron to, or -1 for none. */
export function rungOf(nm) {
  const e = evOf(nm);
  let best = -1, bd = RUNG_TOL;
  RUNGS.forEach((r, i) => { const d = Math.abs(r.ev - e); if (d < bd) { bd = d; best = i; } });
  return best;
}
export const fitsRung = (nm) => rungOf(nm) >= 0;

/** A whole leaf, per band, in per cent (see the header). */
const LEAF_ABS = { 400: 90, 430: 92, 550: 75, 580: 79, 600: 86, 662: 91 };

/** What fraction of a photon of this colour a leaf, or one molecule, absorbs. */
export function absorbed(kind, nm) {
  const one = kind === 'mol';
  if (!one && LEAF_ABS[nm] != null) return LEAF_ABS[nm];
  let a = one ? FLOOR.mol : FLOOR.leaf;
  for (const b of ABS_BANDS) {
    const u = (nm - b.nm) / (one ? b.sharp : b.w);
    a += b.amp * Math.exp(-0.5 * u * u);
  }
  return Math.max(0, Math.min(96, Math.round(a * 100)));
}
export const thrownBack = (kind, nm) => 100 - absorbed(kind, nm);
/** The six numbers of a record, in strip order. */
export function curve(kind) {
  return BANDS.map((b) => ({ ...b, abs: absorbed(kind, b.nm), back: 100 - absorbed(kind, b.nm) }));
}

// -- layout ---------------------------------------------------------------------

export const LAY = {
  stateY: 30,
  view: { x: 24, y: 56, w: 396, h: 368 },
  panel: { x: 440, y: 56, w: 216, h: 368 },
  plot: { x: 24, y: 214, w: 632, h: 286 },
  leaf: { x: 250, y: 268, rx: 152, ry: 86 },
  pot: { x: 250, baseY: 440, w: 78, h: 58 },
  bench: 440,
  torch: { x: 52, y: 96, s: 1.5, rot: 0.55 },
  /** Where a photon leaves the torch, and where it lands on the blade. */
  from: { x: 95, y: 108 },
  hit: { x: 150, y: 214 },
};
/** The zoom ladder of the "go inside" beat, outside to inside. */
export const ZOOMS = [
  { key: 'leaf', name: 'leaf', mag: '1' },
  { key: 'cell', name: 'cell', mag: '100' },
  { key: 'chloroplast', name: 'chloroplast', mag: '10 000' },
  { key: 'thylakoid', name: 'thylakoid', mag: '200 000' },
  { key: 'chlorophyll', name: 'chlorophyll', mag: '2 000 000' },
];
export const zoomHit = (p, x, y) => p.x > x - 108 && p.x < x + 108 && p.y > y - 17 && p.y < y + 17;

// -- the plant ------------------------------------------------------------------

/**
 * Half-width of the blade at depth d from its middle. The blade is a lens: two
 * curves from tip to tip, so it comes to a point at both ends.
 */
function halfWidth(o, d) {
  return o.rx * Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(d) / o.ry)));
}
/** Depth of the upper surface at fraction s along the blade (-1 .. 1). */
const surf = (o, s) => o.ry * (1 - s * s);
function blade(ctx, o, k = 1) {
  const rx = o.rx * k, ry = o.ry * k;
  ctx.beginPath();
  ctx.moveTo(o.x - rx, o.y);
  ctx.quadraticCurveTo(o.x, o.y - 2 * ry, o.x + rx, o.y);
  ctx.quadraticCurveTo(o.x, o.y + 2 * ry, o.x - rx, o.y);
  ctx.closePath();
}

/**
 * The blade of a leaf: cushion, flat fill, two softer middles, midrib and
 * veins as strokes, a rim and one highlight. o: { k 0..1 (1 green, 0 black),
 * t, face, mood, alpha } - k is what the what-if dial turns.
 */
export function drawLeaf(ctx, c, o = {}) {
  const k = o.k ?? 1;
  // k = 0 is Kabir's dead leaf: it has to read as dark in BOTH themes, so it is
  // the theme's own deepest tone pushed down rather than a mix towards green
  const black = 1 - k;
  const rim = mix(darken(c.bgDeep, 0.3), c.mold, 0.3 + 0.7 * k);
  const body = darken(mix(c.bgDeep, c.mold, k), black * 0.5);
  const mid = darken(mix(c.bgDeep, c.mold, 0.16 + 0.84 * k), black * 0.5);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.save();
  ctx.translate(0, 7);
  blade(ctx, o);
  ctx.fillStyle = darken(body, 0.4);
  ctx.fill();
  ctx.restore();
  blade(ctx, o);
  ctx.fillStyle = body;
  ctx.fill();
  blade(ctx, o, 0.9);
  ctx.fillStyle = mix(mid, body, 0.55);
  ctx.fill();
  blade(ctx, o, 0.68);
  ctx.fillStyle = mix(mid, body, 0.1);
  ctx.fill();
  ctx.strokeStyle = alpha(rim, 0.6);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(o.x - o.rx * 0.94, o.y);
  ctx.quadraticCurveTo(o.x, o.y - o.ry * 0.3, o.x + o.rx * 0.94, o.y);
  ctx.stroke();
  ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const u = i * 0.24;
    const bx = o.x + o.rx * 0.8 * u;
    const by = o.y + o.ry * 0.16;
    for (const s of [-1, 1]) {
      const tipS = u + 0.3 * s;
      const tipX = o.x + o.rx * tipS;
      const tipY = o.y - surf(o, tipS) * 0.72;
      if (Math.abs(tipX - o.x) > halfWidth(o, tipY - o.y) - 12) continue;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + 22 * s, by - 16, tipX, tipY);
      ctx.stroke();
    }
  }
  blade(ctx, o);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = alpha(lighten(rim, 0.45), 0.45);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(o.x - o.rx * 0.72, o.y - o.ry * 0.22);
  ctx.quadraticCurveTo(o.x - o.rx * 0.1, o.y - o.ry * 0.82, o.x + o.rx * 0.7, o.y - o.ry * 0.3);
  ctx.stroke();
  if (o.face) drawLeafFace(ctx, c, o, k);
  ctx.restore();
}

/** A leaf that is a character: eyes, a mouth, a blush. k fades the face out. */
function drawLeafFace(ctx, c, o, k) {
  const ink = darken(c.bgDeep, 0.05);
  const ex = Math.min(40, o.rx * 0.34), ey = o.y - 10;
  for (const s of [-1, 1]) {
    ellipse(ctx, o.x + s * ex, ey, 9, 11);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, o.x + s * ex + 3, ey + 1, 4.5, 5.5);
    ctx.fillStyle = ink;
    ctx.fill();
    ellipse(ctx, o.x + s * ex - 2, ey - 3, 2, 2);
    ctx.fillStyle = mix(c.label, c.bgDeep, 0.2);
    ctx.fill();
  }
  ctx.beginPath();
  const my = o.y + Math.min(30, o.ry * 0.42);
  if (o.mood === 'hot') ctx.arc(o.x, my + 8, 14, 1.1 * Math.PI, 1.9 * Math.PI);
  else if (o.mood === 'sad') ctx.arc(o.x, my + 16, 13, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(o.x, my, 14, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const s of [-1, 1]) {
    ellipse(ctx, o.x + s * (ex + 24), o.y + 16, 12, 6);
    ctx.fillStyle = alpha(lighten(c.s6, 0.1), 0.3 + 0.2 * k);
    ctx.fill();
  }
}

/** A pot with a stem, standing on the bench. */
export function drawPot(ctx, c, o = {}) {
  const p = o.pot ?? LAY.pot;
  const top = p.baseY - p.h;
  ctx.beginPath();
  ctx.moveTo(p.x - 4, top + 6);
  ctx.quadraticCurveTo(p.x - 2, top - (o.stem ?? 30), p.x, top - (o.stem ?? 30));
  ctx.quadraticCurveTo(p.x + 2, top - (o.stem ?? 30), p.x + 4, top + 6);
  ctx.strokeStyle = darken(c.mold, 0.4);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ellipse(ctx, p.x, p.baseY + 3, p.w / 2 + 5, 8);
  ctx.fillStyle = darken(c.bgDeep, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(p.x - p.w / 2, top);
  ctx.lineTo(p.x + p.w / 2, top);
  ctx.lineTo(p.x + p.w / 2 - 11, p.baseY);
  ctx.lineTo(p.x - p.w / 2 + 11, p.baseY);
  ctx.closePath();
  ctx.fillStyle = darken(c.s8, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(p.x - p.w / 2, top + 5);
  ctx.lineTo(p.x + p.w / 2, top + 5);
  ctx.lineTo(p.x + p.w / 2 - 11, p.baseY);
  ctx.lineTo(p.x - p.w / 2 + 11, p.baseY);
  ctx.closePath();
  ctx.fillStyle = c.s8;
  ctx.fill();
  ellipse(ctx, p.x, p.baseY - (o.stem ?? 30) - 2, 7, 5);
  ctx.fillStyle = c.mold;
  ctx.fill();
  rr(ctx, p.x - p.w / 2 - 5, top - 9, p.w + 10, 15, 6);
  ctx.fillStyle = darken(c.s8, 0.2);
  ctx.fill();
  rr(ctx, p.x - p.w / 2 - 5, top - 13, p.w + 10, 15, 6);
  ctx.fillStyle = c.s8;
  ctx.fill();
  ctx.strokeStyle = alpha(lighten(c.s8, 0.5), 0.7);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x - p.w / 2 + 4, top - 9);
  ctx.lineTo(p.x - p.w / 2 + 18, top - 9);
  ctx.stroke();
}

/** Kabir's torch: a barrel, a coloured lens and a lit wick. */
export function drawTorch(ctx, c, o = {}) {
  const p = o.torch ?? LAY.torch;
  const col = o.col ?? c.s2;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(o.rot ?? 0.55);
  ctx.scale(o.s ?? 1.5, o.s ?? 1.5);
  ellipse(ctx, 0, 4, 30, 8);
  ctx.fillStyle = darken(c.bgDeep, 0.4);
  ctx.fill();
  rr(ctx, -34, -9, 58, 18, 6);
  ctx.fillStyle = darken(c.labelMuted, 0.45);
  ctx.fill();
  rr(ctx, -34, -13, 58, 18, 6);
  ctx.fillStyle = mix(c.labelMuted, c.bgDeep, 0.28);
  ctx.fill();
  rr(ctx, 12, -17, 16, 26, 6);
  ctx.fillStyle = darken(c.s8, 0.3);
  ctx.fill();
  rr(ctx, 12, -21, 16, 26, 6);
  ctx.fillStyle = c.s8;
  ctx.fill();
  if (o.on !== false) {
    ellipse(ctx, 28, -8, 11, 11);
    ctx.fillStyle = alpha(col, 0.25);
    ctx.fill();
    ellipse(ctx, 28, -8, 7, 7);
    ctx.fillStyle = col;
    ctx.fill();
    sparkle(ctx, 25, -12, 4, alpha(lighten(col, 0.6), 0.9));
  } else {
    ellipse(ctx, 28, -8, 6, 6);
    ctx.fillStyle = mix(c.labelMuted, c.bgDeep, 0.5);
    ctx.fill();
  }
  ctx.restore();
}

/** Where a torch of this size and angle puts its lens, in design coordinates. */
export function torchMouth(torch, s = 1.5, rot = 0.55) {
  const lx = 28 * s, ly = -8 * s;
  return { x: torch.x + lx * Math.cos(rot) - ly * Math.sin(rot), y: torch.y + lx * Math.sin(rot) + ly * Math.cos(rot) };
}

/** The beam of light itself: literal light, so it earns a soft gradient. */
export function drawBeam(ctx, c, x0, y0, x1, y1, col, o = {}) {
  const w0 = o.w0 ?? 12, w1 = o.w1 ?? 46;
  const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a);
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, alpha(lighten(col, 0.3), 0.3 * (o.k ?? 1)));
  g.addColorStop(1, alpha(col, 0.05 * (o.k ?? 1)));
  ctx.save();
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x0 + nx * w0, y0 + ny * w0);
  ctx.lineTo(x1 + nx * w1, y1 + ny * w1);
  ctx.lineTo(x1 - nx * w1, y1 - ny * w1);
  ctx.lineTo(x0 - nx * w0, y0 - ny * w0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// -- the record and the plot ----------------------------------------------------

/**
 * A card of six rows: a swatch of the colour, its name, how much of it the
 * leaf absorbed as a bar, and the number. rows: curve(kind) or null entries
 * for the colours not shone yet. o: { title, done, kind }
 */
export function drawAbsPanel(ctx, c, box, rows, o = {}) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  let px = box.x + 14;
  px += pill(ctx, c, o.title || 'your record', px, box.y + 22, { bg: c.labelMuted, size: 14, align: 'left' }).w + 8;
  if (o.done != null && o.done > 0) {
    pill(ctx, c, `${o.done}/6`, box.x + box.w - 14, box.y + 22, { bg: c.good, size: 14, align: 'right' });
  }
  const rowH = (box.h - 58) / 6;
  rows.forEach((r, i) => {
    const ry = box.y + 46 + rowH * (i + 0.5);
    const col = bandCol(c, r.nm);
    const done = r.abs != null;
    ellipse(ctx, box.x + 22, ry, 8, 8);
    ctx.fillStyle = done ? col : mix(c.raised, c.bgDeep, 0.35);
    ctx.fill();
    if (done) {
      ellipse(ctx, box.x + 20, ry - 2.5, 2.6, 2.6);
      ctx.fillStyle = alpha(lighten(col, 0.6), 0.8);
      ctx.fill();
    }
    ctx.fillStyle = done ? c.label : mix(c.label, c.bgSurface, 0.45);
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.name, box.x + 36, ry);
    const bx = box.x + 92, bw = box.w - 92 - 42;
    rr(ctx, bx, ry - 7, bw, 14, 7);
    ctx.fillStyle = mix(c.raised, c.bgSurface, 0.5);
    ctx.fill();
    if (done) {
      rr(ctx, bx, ry - 7, Math.max(14, bw * r.abs / 100), 14, 7);
      ctx.fillStyle = col;
      ctx.fill();
    }
    ctx.fillStyle = done ? c.label : mix(c.label, c.bgSurface, 0.55);
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'right';
    ctx.fillText(done ? `${r.abs}%` : '--', box.x + box.w - 12, ry);
  });
}

/**
 * The plot: absorbed fraction against colour, one bar per band on the
 * spectrum it came from, with the two peaks ticked and the dip named.
 * rows: curve(kind) with abs != null only for the colours already shone.
 */
export function drawAbsPlot(ctx, c, box, rows, o = {}) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  let px = box.x + 16;
  px += pill(ctx, c, o.title || 'absorbed', px, box.y + 24, { bg: c.labelMuted, size: 14, align: 'left' }).w + 8;
  if (o.done != null) {
    pill(ctx, c, o.done >= 6 ? 'all six' : `${o.done} of 6`, box.x + box.w - 16, box.y + 24,
      { bg: o.done >= 6 ? c.good : c.accent, size: 14, align: 'right' });
  }
  const x0 = box.x + 40, x1 = box.x + box.w - 24;
  const base = box.y + box.h - 40, top = box.y + 62;
  const n = rows.length;
  const slot = (x1 - x0) / n;
  for (const g of [0, 50, 100]) {
    const gy = base - (base - top) * g / 100;
    ctx.beginPath();
    ctx.moveTo(x0 - 8, gy);
    ctx.lineTo(x1, gy);
    ctx.strokeStyle = alpha(c.stroke, g === 0 ? 0.9 : 0.45);
    ctx.lineWidth = g === 0 ? 3 : 2;
    ctx.stroke();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${g}`, x0 - 14, gy);
  }
  rows.forEach((r, i) => {
    const cx = x0 + slot * (i + 0.5);
    const bw = Math.min(46, slot - 12);
    rr(ctx, cx - bw / 2, base - (base - top) * 0.012, bw, (base - top) * 0.012, 4);
    ctx.fillStyle = alpha(bandCol(c, r.nm), 0.22);
    ctx.fill();
    if (r.abs != null) {
      const h = Math.max(6, (base - top) * r.abs / 100);
      rr(ctx, cx - bw / 2 + 3, base - h + 3, bw - 6, h, 5);
      ctx.fillStyle = darken(bandCol(c, r.nm), 0.3);
      ctx.fill();
      rr(ctx, cx - bw / 2, base - h, bw, h, 5);
      ctx.fillStyle = bandCol(c, r.nm);
      ctx.fill();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'center';
      ctx.fillText(`${r.abs}`, cx, base - h - 12);
    }
    rr(ctx, cx - bw / 2, base + 4, bw, 7, 3);
    ctx.fillStyle = bandCol(c, r.nm);
    ctx.fill();
    ctx.fillStyle = r.abs != null ? c.label : mix(c.label, c.bgSurface, 0.5);
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.name, cx, base + 24);
  });
}

/** A row of chips naming the six colours, chained by measured width. */
export function drawBandChips(ctx, c, x, y, o = {}) {
  let px = x;
  for (const b of o.bands ?? BANDS) {
    const sel = b.key === o.selected;
    const p = pill(ctx, c, b.name, px, y, {
      bg: sel ? bandCol(c, b.nm) : c.labelMuted,
      size: 14, align: 'left',
    });
    px += p.w + 8;
  }
  return px - 8;
}
/** The width one of those chips takes, so a tap can be hit-tested to match. */
export const bandChipW = (name) => name.length * 14 * 0.55 + 24;

// -- inside the leaf ------------------------------------------------------------

/** The cell's open room, like the mitochondrion tour's room. */
export function drawCellRoom(ctx, c, box, o = {}) {
  rr(ctx, box.x, box.y + 5, box.w, box.h, 16);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 16);
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.07);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  const rnd = mulberry32(4);
  for (let i = 0; i < 16; i++) {
    const x = box.x + 20 + rnd() * (box.w - 40);
    const y = box.y + 20 + rnd() * (box.h - 40);
    ctx.beginPath();
    ctx.arc(x + Math.sin(o.t * 0.5 + i * 1.7) * 4, y + Math.cos(o.t * 0.45 + i) * 4, 3 + rnd() * 2.5, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.water, 0.45);
    ctx.fill();
  }
  if (o.tag) pill(ctx, c, o.tag, box.x + 16, box.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
}

/** The nucleus of the cell, with its own little face: it is in the room too. */
export function drawNucleus(ctx, c, x, y, r, t) {
  ctx.save();
  blob(ctx, x, y + 5, r, r * 0.92, 7, 0.09, t * 0.8);
  ctx.fillStyle = darken(c.s5, 0.4);
  ctx.fill();
  blob(ctx, x, y, r, r * 0.92, 7, 0.09, t * 0.8);
  ctx.fillStyle = c.s5;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.28, r * 0.16, -0.5);
  ctx.fillStyle = alpha(lighten(c.s5, 0.6), 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.44, 0, Math.PI * 2);
  ctx.fillStyle = alpha(darken(c.s5, 0.3), 0.7);
  ctx.fill();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.3, y - r * 0.06, r * 0.11, r * 0.14);
    ctx.fillStyle = darken(c.bgDeep, 0.05);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.24, r * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(c.bgDeep, 0.05);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** One stack of flat discs: a granum, drawn as ellipses so it reads as flat. */
export function drawGranum(ctx, c, x, y, n, o = {}) {
  const s = o.s ?? 1, gap = 8 * s, rx = 34 * s, ry = 9 * s;
  const h = (n - 1) * gap;
  for (let i = n - 1; i >= 0; i--) {
    const dy = y - h / 2 + i * gap;
    ellipse(ctx, x, dy + 3 * s, rx, ry);
    ctx.fillStyle = darken(c.s3, 0.45);
    ctx.fill();
    ellipse(ctx, x, dy, rx, ry);
    ctx.fillStyle = i % 2 ? mix(c.s3, c.bgSurface, 0.34) : c.s3;
    ctx.fill();
    ellipse(ctx, x, dy, rx, ry);
    ctx.strokeStyle = alpha(lighten(c.s3, 0.45), 0.75);
    ctx.lineWidth = 2;
    ctx.stroke();
    ellipse(ctx, x - rx * 0.3, dy - ry * 0.35, rx * 0.28, ry * 0.24, -0.4);
    ctx.fillStyle = alpha(lighten(c.s3, 0.55), 0.4);
    ctx.fill();
  }
  if (o.glow) {
    ellipse(ctx, x, y, rx * 1.25, h / 2 + ry * 1.4);
    ctx.fillStyle = alpha(c.warning, 0.2);
    ctx.fill();
  }
  return { x, y, rx, ry, top: y - h / 2, bot: y + h / 2 };
}

/** The chloroplast: two membranes, a stroma, and the stacks inside it. */
export function drawChloroplast(ctx, c, x, y, rx, ry, o = {}) {
  const t = o.t || 0;
  const k = Math.min(1, Math.min(rx / 150, ry / 108));
  const shells = [
    { rx, ry, col: c.s3 },                                          // outer membrane
    { rx: rx - 13 * k, ry: ry - 10 * k, col: mix(c.bgSurface, c.s1, 0.3) },  // the gap
    { rx: rx - 30 * k, ry: ry - 23 * k, col: c.s7 },                // inner membrane
    { rx: rx - 44 * k, ry: ry - 34 * k, col: mix(c.bgSurface, c.mold, 0.26) },// stroma
  ];
  ctx.save();
  for (let i = shells.length - 1; i >= 0; i--) {
    const sh = shells[i];
    ctx.beginPath();
    ctx.ellipse(x, y + (i === 0 ? 5 : 0), sh.rx, sh.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = i === 0 ? darken(sh.col, 0.4) : sh.col;
    ctx.fill();
  }
  const st = shells[3];
  const rnd = mulberry32(9);
  for (let i = 0; i < 10; i++) {
    const a = rnd() * Math.PI * 2, r = 0.82 * rnd();
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * st.rx * r, y + Math.sin(a) * st.ry * r, 2.5 + rnd() * 2, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(c.mold, 0.4), 0.2);
    ctx.fill();
  }
  const all = [[-0.56, -0.3], [0.06, -0.42], [0.56, -0.14], [-0.3, 0.14], [0.3, 0.3], [-0.62, 0.42], [0.64, 0.44]];
  all.forEach((p, i) => {
    drawGranum(ctx, c, x + p[0] * st.rx, y + p[1] * st.ry, 4 + (i % 2), {
      s: Math.max(0.34, Math.min(1, st.rx / 120)) * 0.92,
      glow: o.glow != null && i < 3,
    });
  });
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(lighten(c.s3, 0.5), 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, y, shells[2].rx, shells[2].ry, 0, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(lighten(c.s7, 0.5), 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x - rx * 0.22, y - ry * 0.44, rx * 0.38, ry * 0.18, -0.3, 0.3, 2.5);
  ctx.strokeStyle = alpha(lighten(c.s3, 0.6), 0.45);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/** The membrane of a thylakoid: a lipid bilayer, heads and tails. */
export function drawBilayer(ctx, c, x0, x1, y, o = {}) {
  const step = 20;
  ctx.save();
  for (let x = x0; x <= x1; x += step) {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x, y + s * 5);
      ctx.lineTo(x, y + s * 15);
      ctx.strokeStyle = mix(c.labelMuted, c.bgDeep, 0.25);
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x, y + s * 19, 7, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s1, 0.4);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y + s * 19, 7, 0, Math.PI * 2);
      ctx.fillStyle = s < 0 ? c.s1 : mix(c.s1, c.label, 0.25);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * One chlorophyll: a flat ring, a magnesium at the centre, a long oily tail
 * that anchors it in the membrane, and a face. o: { s, t, lifted, label }
 */
export function drawChlorophyll(ctx, c, x, y, s = 1, o = {}) {
  const rx = 38 * s, ry = 27 * s;
  ctx.save();
  ctx.translate(x, y);
  // the long oily tail, first, so the ring sits on top of it
  const tail = (k) => {
    ctx.beginPath();
    ctx.moveTo(-9 * s * k, 14 * s);
    ctx.quadraticCurveTo(2 * s * k, 44 * s, -4 * s * k, 78 * s);
    ctx.lineTo(10 * s * k, 78 * s);
    ctx.quadraticCurveTo(17 * s * k, 44 * s, 12 * s * k, 14 * s);
    ctx.closePath();
  };
  tail(1.06);
  ctx.fillStyle = darken(c.s2, 0.35);
  ctx.fill();
  tail(1);
  ctx.fillStyle = c.s2;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-2 * s, 20 * s);
  ctx.quadraticCurveTo(6 * s, 46 * s, 1 * s, 70 * s);
  ctx.strokeStyle = alpha(lighten(c.s2, 0.5), 0.7);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  // the flat ring: a band, with the stroma showing through the hole
  ctx.beginPath();
  ctx.ellipse(0, 3 * s, rx, ry, 0, 0, Math.PI * 2);
  ctx.ellipse(0, 3 * s, rx - 11 * s, ry - 8 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s3, 0.4);
  ctx.fill('evenodd');
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.ellipse(0, 0, rx - 11 * s, ry - 8 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = o.lifted ? lighten(c.s3, 0.3) : c.s3;
  ctx.fill('evenodd');
  ctx.beginPath();
  ctx.ellipse(0, 0, rx - 11 * s, ry - 8 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.mold, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.ellipse(0, 0, rx - 11 * s, ry - 8 * s, 0, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(lighten(c.s3, 0.45), 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  ellipse(ctx, -rx * 0.42, -ry * 0.44, rx * 0.24, ry * 0.18, -0.5);
  ctx.fillStyle = alpha(lighten(c.s3, 0.6), 0.5);
  ctx.fill();
  // the magnesium at the centre of the ring
  ctx.beginPath();
  ctx.arc(0, -1 * s, 7 * s, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s1, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -2 * s, 6 * s, 0, Math.PI * 2);
  ctx.fillStyle = c.s1;
  ctx.fill();
  ellipse(ctx, -2 * s, -4 * s, 2.4 * s, 1.6 * s, -0.5);
  ctx.fillStyle = alpha(lighten(c.s1, 0.7), 0.85);
  ctx.fill();
  // a face on the lower band of the ring
  const ink = darken(c.bgDeep, 0.05);
  for (const sg of [-1, 1]) {
    ellipse(ctx, sg * 15 * s, 12 * s, 4 * s, 4.6 * s);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 15 * s, 5.5 * s, o.lifted ? 0.1 * Math.PI : 1.15 * Math.PI, o.lifted ? 0.9 * Math.PI : 1.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** y of an energy on a ladder box drawn to LADDER_EV_MAX. */
export const yOfEv = (box, ev) => box.y0 - Math.max(0, Math.min(LADDER_EV_MAX, ev)) * ((box.y0 - box.top) / LADDER_EV_MAX);

/**
 * The fixed rungs, drawn as a Hill cut into steps: a floor, three flat treads
 * at the three allowed energies, and a slab under each. o: { t, ev, nm, dim }
 * Returns the y of the electron.
 */
export function drawRungs(ctx, c, box, o = {}) {
  const col = o.col ?? c.s7;
  const n = RUNGS.length;
  const dx = (box.x1 - box.x0) / n;
  const ys = RUNGS.map((r) => yOfEv(box, r.ev));
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // the Hill itself: a staircase up to the right, one flat tread per rung
  ctx.beginPath();
  ctx.moveTo(box.x0 - 10, box.y0 + 8);
  ctx.lineTo(box.x0 - 10, ys[0]);
  for (let i = 0; i < n; i++) {
    ctx.lineTo(box.x0 + (i + 1) * dx, ys[i]);
    if (i < n - 1) ctx.lineTo(box.x0 + (i + 1) * dx, ys[i + 1]);
  }
  ctx.lineTo(box.x1 + 10, box.y0 + 8);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, col, 0.18);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(box.x0 - 10, ys[0]);
  for (let i = 0; i < n; i++) {
    ctx.lineTo(box.x0 + (i + 1) * dx, ys[i]);
    if (i < n - 1) ctx.lineTo(box.x0 + (i + 1) * dx, ys[i + 1]);
  }
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
  // the flat part of each step, in the colour of the light that fills it
  RUNGS.forEach((r, i) => {
    const rc = spectrumCol(c, uOf(1240 / r.ev));
    const y = ys[i];
    rr(ctx, box.x0 + i * dx + 5, y + 5, dx - 10, 8, 4);
    ctx.fillStyle = alpha(lighten(rc, 0.35), 0.65);
    ctx.fill();
    if (o.nm != null && Math.abs(evOf(o.nm) - r.ev) < RUNG_TOL) {
      rr(ctx, box.x0 + i * dx, y - 4, dx, 12, 6);
      ctx.fillStyle = rc;
      ctx.fill();
    }
  });
  // the energy numbers beside the ladder; the top two rungs sit close together,
  // so the violet one steps aside instead of sitting on the blue one
  if (o.hideLabels) { ctx.restore(); return ys; }
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('eV', box.x1 + 12, yOfEv(box, RUNGS[0].ev) + 28);
  RUNGS.forEach((r, i) => {
    const y = ys[i];
    const dx2 = i === n - 1 ? 46 : 0;
    if (dx2) {
      ctx.beginPath();
      ctx.moveTo(box.x1 + 8, y);
      ctx.lineTo(box.x1 + dx2 - 6, y);
      ctx.strokeStyle = alpha(c.labelMuted, 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 14);
    ctx.fillText(r.ev.toFixed(2), box.x1 + 12 + dx2, y);
  });
  ctx.restore();
  return ys;
}

/** Where the electron stands when it is on the i-th rung. */
export const rungSpot = (box, i) => ({ x: box.x0 + (box.x1 - box.x0) / RUNGS.length * (i + 0.5), y: yOfEv(box, RUNGS[i].ev) });

/** A smooth ramp: the same Hill with its corners rounded away. */
export function drawSmoothRamp(ctx, c, box, o = {}) {
  const col = o.col ?? c.labelMuted;
  const top = yOfEv(box, LADDER_EV_MAX);
  const dx = box.x1 - box.x0;
  const slope = () => {
    ctx.beginPath();
    ctx.moveTo(box.x0 - 12, box.y0);
    ctx.quadraticCurveTo(box.x0 + dx * 0.3, box.y0, box.x1 + 12, top);
  };
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.save();
  ctx.translate(0, 5);
  slope();
  ctx.lineTo(box.x1 + 12, box.y0);
  ctx.lineTo(box.x0 - 12, box.y0);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  ctx.restore();
  slope();
  ctx.lineTo(box.x1 + 12, box.y0);
  ctx.lineTo(box.x0 - 12, box.y0);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, col, 0.22);
  ctx.fill();
  slope();
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  // every height is allowed, so mark a few of them
  ctx.save();
  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = alpha(c.labelMuted, 0.6);
  ctx.lineWidth = 2;
  for (let i = 1; i <= 4; i++) {
    const y = box.y0 - (box.y0 - top) * (i / 5);
    ctx.beginPath();
    ctx.moveTo(box.x0 - 4, y);
    ctx.lineTo(box.x1 + 4, y);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('any height', box.x0 - 16, top + 12);
  ctx.fillText('eV', box.x0 - 16, box.y0 - 22);
  ctx.restore();
  return yOfEv(box, o.ev ?? 0);
}

/** The Hill a lifted electron is pushed up: a slope with a marble on it. */
export function drawPushHill(ctx, c, box, o = {}) {
  const k = Math.max(0, Math.min(1, o.k ?? 0));
  const col = o.col ?? c.s3;
  const y0 = box.y0, yt = box.y0 - (box.y0 - box.top);
  const curve = () => {
    ctx.beginPath();
    ctx.moveTo(box.x0, y0);
    ctx.quadraticCurveTo(box.x0 + (box.x1 - box.x0) * 0.5, y0, box.x1, yt);
  };
  ctx.save();
  // the Hill: a cushion under a flat body, a bright top edge and one highlight
  ctx.save();
  ctx.translate(0, 5);
  curve();
  ctx.lineTo(box.x1, y0);
  ctx.lineTo(box.x0, y0);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgDeep, col, 0.32);
  ctx.fill();
  ctx.restore();
  curve();
  ctx.lineTo(box.x1, y0);
  ctx.lineTo(box.x0, y0);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, col, 0.34);
  ctx.fill();
  curve();
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(box.x0 + 8, y0 - 4);
  ctx.quadraticCurveTo(box.x0 + (box.x1 - box.x0) * 0.5, y0 - 6, box.x1 - 10, yt + 12);
  ctx.strokeStyle = alpha(lighten(col, 0.45), 0.5);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(box.x0 - 14, y0 + 3);
  ctx.lineTo(box.x1 + 14, y0 + 3);
  ctx.strokeStyle = alpha(c.wood, 0.8);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  const px = box.x0 + (box.x1 - box.x0) * k;
  const py = y0 - (y0 - yt) * k * k * 0.9;
  drawMarble(ctx, c, px, py - 18, 18, c.s1, { face: true, glow: k > 0.05, shadowY: py - 4 });
  ctx.restore();
  return { x: px, y: py - 18, k };
}

// -- the models -----------------------------------------------------------------

export const FLY_S = 0.55;
export const ACT_S = 0.5;

/**
 * The record rig: one photon at a time onto whatever is being shone on, a
 * record of what each colour did, and the zoom level for the "go inside" beat.
 * step(d) returns 'land' on the frame the photon reaches the target, and
 * 'done' on the frame the cycle finishes.
 */
export class LeafRig {
  constructor() { this.reset(); }

  reset() {
    this.rec = {};
    this.kind = 'leaf';
    this.order = [];
    this.key = null;
    this.phase = 'idle';
    this.t = 0;
    this.k = 0;
    this.up = false;
    this.landAge = -1;
    this.ev = 0;
    this.zoom = 0;
    this.liftAge = -1;
  }

  get busy() { return this.phase !== 'idle'; }
  get done() { return this.order.length; }
  get last() { return this.key; }
  /** The record rows for the panel and the plot, blanks where nothing is known. */
  rows() {
    return BANDS.map((b) => ({
      ...b,
      abs: this.rec[b.key] ?? null,
      back: this.rec[b.key] == null ? null : 100 - this.rec[b.key],
    }));
  }
  /** Green is the one that fits no rung: the discovery the scene celebrates. */
  get greenSeen() { return this.rec.green != null; }
  get allSix() { return BANDS.every((b) => this.rec[b.key] != null); }

  shine(key) {
    if (this.phase !== 'idle') return false;
    this.key = key;
    this.phase = 'fly';
    this.t = 0;
    this.k = 0;
    return true;
  }

  step(d) {
    if (this.phase === 'idle') return null;
    this.t += d;
    if (this.phase === 'fly') {
      this.k = Math.min(1, this.t / FLY_S);
      if (this.t < FLY_S) return null;
      this.phase = 'act';
      this.t = 0;
      this.k = 0;
      this.landAge = 0;
      this.up = fitsRung(bandOf(this.key).nm);
      this.rec[this.key] = absorbed(this.kind, bandOf(this.key).nm);
      return 'land';
    }
    this.landAge += d;
    this.k = Math.min(1, this.t / ACT_S);
    if (this.kind === 'leaf') this.ev = 0;
    else this.ev = this.up ? RUNGS[rungOf(bandOf(this.key).nm)].ev * Math.min(1, this.landAge / 0.3) : 0;
    if (this.t < ACT_S) return null;
    this.phase = 'idle';
    this.t = 0;
    this.k = 0;
    return 'done';
  }
}

/** The eight photons of the what-if run, the same order in both worlds. */
export const RUN_ORDER = ['violet', 'blue', 'green', 'red', 'orange', 'blue', 'yellow', 'red'];
export const RUN_LEN = RUN_ORDER.length;
export const T_COLD = 27;
export const T_HOT = 36;
export const RUNG_HOLD_S = 0.45;
export const SLIDE_S = 0.55;

/**
 * Kabir's what-if world. smooth = true is his black leaf: every photon is
 * absorbed, every lifted electron slides straight back down as heat, and not
 * one of them is caught. smooth = false is the real leaf: the photons that fit
 * a rung lift an electron that is then caught and passed on. The tally counts
 * caught electrons, never sugar: a photon is not a molecule of sugar.
 */
export class FlatLeafRig {
  constructor() { this.reset(false); }

  reset(smooth) {
    this.smooth = smooth;
    this.queue = RUN_ORDER.slice();
    this.sent = 0;
    this.phase = 'idle';
    this.t = 0;
    this.k = 0;
    this.key = null;
    this.caught = 0;
    this.thrown = 0;
    this.slid = 0;
    this.temp = T_COLD;
    this.ev = 0;
    this.leafK = smooth ? 0 : 1;
    this.lastUp = false;
    this.heatAge = -1;      // the puff of heat a slid photon leaves, one shot only
  }

  get busy() { return this.phase !== 'idle'; }
  get running() { return this.sent > 0 && this.sent < RUN_LEN; }
  get done() { return this.sent >= RUN_LEN; }
  /** The number of the eight that fitted a rung in this world. */
  get fitting() { return this.smooth ? RUN_LEN : this.caught + this.thrown; }
  get maxTemp() { return T_COLD + 1.2 * (this.smooth ? this.slid : 0); }

  start() {
    this.reset(this.smooth);
    // take the first photon off the queue here, exactly as step() does when it
    // leaves idle. Setting phase straight to 'fly' would run one extra flight
    // with key still null, and bandOf(null) falls back to violet: the tally
    // would read 9 sent and 6 caught for an eight-photon run.
    this.key = this.queue.shift();
    this.phase = 'fly';
  }

  step(d) {
    // the leaf's colour eases between black and green with the dial
    const kTo = this.smooth ? 0 : 1;
    if (Math.abs(this.leafK - kTo) > 0.001) {
      this.leafK += (kTo - this.leafK) * Math.min(1, d * 3.4);
    } else this.leafK = kTo;
    if (this.phase === 'idle') {
      if (this.heatAge >= 0) this.heatAge = this.heatAge < 1.3 ? this.heatAge + d : -1;
      if (!this.queue.length) return null;
      this.key = this.queue.shift();
      this.phase = 'fly';
      this.t = 0;
      this.k = 0;
      this.heatAge = -1;
      return null;
    }
    this.t += d;
    if (this.phase === 'fly') {
      this.k = Math.min(1, this.t / FLY_S);
      if (this.t < FLY_S) return null;
      this.phase = 'act';
      this.t = 0;
      this.k = 0;
      this.sent += 1;
      this.lastUp = !this.smooth && fitsRung(bandOf(this.key).nm);
      if (this.lastUp) {
        this.caught += 1;
        return 'caught';
      }
      if (this.smooth) {
        this.heatAge = 0;
        this.slid += 1;
        this.temp = Math.min(T_HOT, T_COLD + 1.2 * this.slid);
        return 'slid';
      }
      this.thrown += 1;
      return 'passed';
    }
    this.k = Math.min(1, this.t / (this.lastUp ? RUNG_HOLD_S : SLIDE_S));
    if (this.lastUp) this.ev = RUNGS[rungOf(bandOf(this.key).nm)].ev * Math.min(1, this.t / 0.3);
    else if (this.smooth) this.ev = evOf(bandOf(this.key).nm) * 0.72 * (1 - this.k * this.k);
    else this.ev = 0;
    if (this.heatAge >= 0) this.heatAge = this.heatAge < 1.3 ? this.heatAge + d : -1;
    if (this.t < (this.lastUp ? RUNG_HOLD_S : SLIDE_S)) return null;
    this.phase = 'idle';
    this.t = 0;
    this.k = 0;
    this.ev = 0;
    return null;
  }
}

// -- small shared marks ---------------------------------------------------------

/** Three wavy lines of heat rising off a hot thing. */
export function drawHeatLines(ctx, c, x, y, age, col) {
  for (let i = 0; i < 3; i++) {
    const u = (age * 0.7 + i / 3) % 1;
    ctx.save();
    ctx.globalAlpha *= Math.sin(u * Math.PI) * 0.8;
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const bx = x + (i - 1) * 14, by = y - u * 40;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + 7, by - 7, bx, by - 14);
    ctx.quadraticCurveTo(bx - 7, by - 21, bx, by - 28);
    ctx.stroke();
    ctx.restore();
  }
}

/** The lifted electron, standing on whatever height it reached. */
export function drawElectronDot(ctx, c, x, y, col, o = {}) {
  const r = o.r ?? 12;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.38, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.65);
  ctx.fill();
  for (const sg of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + sg * r * 0.32, y - 1, 2, 0, Math.PI * 2);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  }
  ctx.restore();
}
