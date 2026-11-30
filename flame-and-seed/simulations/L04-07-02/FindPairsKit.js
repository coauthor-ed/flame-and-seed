/**
 * FindPairsKit - L04-07-02 "Pairs": four bases, six pairs, and the hydrogen
 * bonds that hold two of them together. Everything the three scenes in this
 * folder draw, and every number they run on, lives here, so all three are
 * plainly the same bench.
 *
 * The lesson's own words, and nothing invented:
 *   s02  "Try A with U. Count the hydrogen bonds." / "Try G with C. Count." /
 *        "Try A with G. A with C. G with U. C with U. Count each." /
 *        "Read the width of each pair that works."
 *   s03  "A and U fit ... Two hydrogen bonds ... G and C fit better: three."
 *        "The other four pairs do not fit. Their givers face givers, or their
 *        takers face takers, or the groups are the wrong distance apart."
 *        "A and G are big, two rings. C and U are small, one ring. Each
 *        working pair is one big and one small, and the two working pairs are
 *        the same width."
 *   s05  "Bring two chains together and they stick at every position
 *        regardless of letters. Any chain fits any chain. The sim previews: a
 *        copy made from such a template could be anything, and a message read
 *        from it could be anything. Pairing carries no information."
 *
 * THE MODEL, in one rule, and it is derived, never typed: a hydrogen bond
 * needs a giver and a taker, close and lined up (s03 names II.3's rule). So
 * the width of the pair comes first - one big with one small puts the two
 * edges the same distance apart - and only then can the knobs be matched up.
 *   one big + one small, right knobs   ->  2 or 3 bonds
 *   two big                            ->  the edges are too far apart: none
 *   two small                          ->  the edges are too close: none
 *   right width, wrong knobs           ->  none, and the top two knobs facing
 *                                          each other say why: givers face
 *                                          givers, or takers face takers
 * The six results fall out of the edge table below, so a label can never
 * disagree with the picture.
 *
 * The screen scale is the real one: a hydrogen-bonded pair is 1.1 nm wide - the
 * width every Watson-Crick pair has - and is drawn 178 px across, so 1 nm is
 * 162 px. A two-big pair draws 251 px and a two-small pair 116 px, so "too
 * wide" and "too narrow" are things you can see, not things you are told.
 *
 * The bonds are drawn as dotted lines because the Lens of s02 says so:
 * "Hydrogen bonds appear as dotted lines when a giver on one meets a taker on
 * the other at the right distance. Real hydrogen bonds are pulls, not lines."
 *
 * Ring outline: a hexagon with a flat vertical edge, because that edge is
 * where the groups sit. A purine is that hexagon with a five-ring fused on
 * its far side; a pyrimidine is the hexagon alone. Givers are drawn as
 * circles and takers as diamonds, so the two read apart at any size, in
 * either theme.
 */
import {
  rr, ellipse, mix, alpha, lighten, darken, font,
  pill, popAt, leader, outBack,
} from '../shared/StoryKit.js';

export { pill, popAt, leader, outBack };

// Glyphs built from code points, so every file in this folder stays plain ASCII.
export const MIDDOT = String.fromCharCode(0xb7);
export const ARROW = String.fromCharCode(0x2192);
export const TIMES = String.fromCharCode(0x00d7);

export function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

// -- the four bases -------------------------------------------------------------
// edge[] is the Watson-Crick edge, top to bottom, as fractions of a ring's half
// height. 'giver' is a hydrogen on a nitrogen; 'taker' is a ring nitrogen or a
// carbonyl oxygen. The positions are the ones s03 calls "the exact positions of
// the edge groups on each base", and they are the reason the model works.
export const BASES = {
  A: {
    key: 'A', big: true, col: 's5', name: 'adenine', rings: 2,
    edge: [{ k: 'giver', y: -0.45 }, { k: 'taker', y: 0.35 }],
  },
  G: {
    key: 'G', big: true, col: 's3', name: 'guanine', rings: 2,
    edge: [{ k: 'taker', y: -0.52 }, { k: 'giver', y: -0.05 }, { k: 'giver', y: 0.40 }],
  },
  C: {
    key: 'C', big: false, col: 's8', name: 'cytosine', rings: 1,
    edge: [{ k: 'giver', y: -0.52 }, { k: 'taker', y: -0.05 }, { k: 'taker', y: 0.40 }],
  },
  U: {
    key: 'U', big: false, col: 's4', name: 'uracil', rings: 1,
    edge: [{ k: 'taker', y: -0.45 }, { k: 'giver', y: 0.35 }],
  },
};
export const LETTERS = ['A', 'G', 'C', 'U'];
export const BIG_LETTERS = ['A', 'G'];        // two rings
export const SMALL_LETTERS = ['C', 'U'];      // one ring

export function baseCol(c, key) { return c[BASES[key].col]; }
export function baseWidth(key) { return BASES[key].big ? W_BIG : W_SMALL; }

// The six pairs, in the order s02 asks for them. The key is sorted, so the
// learner's order of picking never makes a second row in the record.
export const PAIR_ORDER = [['A', 'U'], ['G', 'C'], ['A', 'G'], ['A', 'C'], ['G', 'U'], ['C', 'U']];
export function pairKey(a, b) { return [a, b].sort().join(''); }
export function pairLabel(a, b) { return `${a} + ${b}`; }

/** Same height, or the two knobs are not lined up and no bond forms. */
const SAME_Y = 0.03;

const GAP = { Bs: 45, sB: 45, BB: 81, ss: 20 };
function sizeKey(a, b) { return (BASES[a].big ? 'B' : 's') + (BASES[b].big ? 'B' : 's'); }

export const W_BIG = 85;      // two fused rings
export const W_SMALL = 48;    // one ring
export const RING_H = 20;     // half the height of a ring
export const PAIR_NM = 1.1;   // every Watson-Crick pair, in nanometres
export const PX_PER_NM = 178 / PAIR_NM;

export function gapFor(a, b) { return GAP[sizeKey(a, b)]; }

/** The width of the whole pair, in design px at s = 1. */
export function pairWidth(a, b) {
  return baseWidth(a) + gapFor(a, b) + baseWidth(b);
}
export function pairNm(a, b) { return pairWidth(a, b) / PX_PER_NM; }

/**
 * What a pair does, worked out from the edge table. Never typed by hand, so
 * the picture and the label can never disagree.
 *   { a, b, lines: [{p, q}], n, holds, width, nm, why }
 */
export function pairResult(a, b) {
  const A = BASES[a], B = BASES[b];
  const sk = sizeKey(a, b);
  const fits = sk === 'Bs' || sk === 'sB';
  const lines = [];
  if (fits) {
    for (const p of A.edge) {
      for (const q of B.edge) {
        if (p.k === q.k) continue;
        if (Math.abs(p.y - q.y) <= SAME_Y) lines.push({ p, q });
      }
    }
  }
  let why = '';
  if (!lines.length) {
    if (sk === 'BB') why = 'two big: too wide';
    else if (sk === 'ss') why = 'two small: too narrow';
    else {
      const same = A.edge[0].k === B.edge[0].k;
      why = same
        ? (same && A.edge[0].k === 'giver' ? 'givers face givers' : 'takers face takers')
        : 'wrong distance apart';
    }
  }
  return {
    a, b, lines, n: lines.length, holds: lines.length > 0,
    width: pairWidth(a, b), nm: pairNm(a, b), why, sk,
  };
}

/** The real bonds of one rung of a chain, for the strand drawing in s05. */
export function rungBonds(top, bottom) { return pairResult(top, bottom).n; }

// -- the bases ------------------------------------------------------------------

/** A giver is a circle, a taker a diamond: two shapes, so they read apart
 *  at any size and in either theme. */
export function drawKnob(ctx, c, x, y, r, kind, dim) {
  const col = dim ? mix(kind === 'giver' ? c.accent : c.warning, c.bgSurface, 0.55)
    : (kind === 'giver' ? c.accent : c.warning);
  ctx.save();
  if (kind === 'giver') {
    ctx.beginPath(); ctx.arc(x, y + r * 0.4, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.4); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
  } else {
    const d = r * 1.25;
    ctx.beginPath();
    ctx.moveTo(x, y + d + r * 0.35); ctx.lineTo(x + d + r * 0.35, y);
    ctx.lineTo(x, y - d - r * 0.35); ctx.lineTo(x - d - r * 0.35, y);
    ctx.closePath();
    ctx.fillStyle = darken(col, 0.4); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y + d - 1.5); ctx.lineTo(x + d - 1.5, y);
    ctx.lineTo(x, y - d + 1.5); ctx.lineTo(x - d + 1.5, y);
    ctx.closePath();
    ctx.fillStyle = col; ctx.fill();
  }
  ellipse(ctx, x - r * 0.28, y - r * 0.3, r * 0.3, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.6); ctx.fill();
  ctx.restore();
}

const HEX = [[0, -20], [24, -11], [24, 11], [0, 20], [-24, 11], [-24, -11]];
const PENT = [[-24.8, -11.8], [-24.8, 11.8], [-47, 19], [-61, 0], [-47, -19]];

/**
 * One base, flat on the bench, its Watson-Crick edge facing right (or left, for
 * the second member of a pair). (ex, ey) is the middle of that edge; the body
 * runs away from it: one ring for a pyrimidine, a five-ring fused on for a
 * purine. Groups, cushion, one highlight, and the short stem down to the
 * sugar-phosphate bit the base hangs from.
 */
export function drawBase(ctx, c, key, ex, ey, s, o = {}) {
  const B = BASES[key];
  const m = o.mirror ? -1 : 1;
  const dim = o.dim ? 0.5 : 0;
  const col = dim ? mix(c[B.col], c.bgSurface, dim) : c[B.col];
  const put = (pts, dy) => {
    ctx.beginPath();
    pts.forEach((p, i) => {
      const x = ex + m * p[0] * s, y = ey + p[1] * s + dy;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    });
    ctx.closePath();
  };
  // cushion first, then the flat fill
  if (B.big) { put(PENT, 4 * s); ctx.fillStyle = darken(col, 0.42); ctx.fill(); }
  put(HEX, 4 * s); ctx.fillStyle = darken(col, 0.42); ctx.fill();
  if (B.big) { put(PENT, 0); ctx.fillStyle = col; ctx.fill(); }
  put(HEX, 0); ctx.fillStyle = col; ctx.fill();
  // the seam between the two rings, so a purine never reads as one lump
  if (B.big) {
    ctx.beginPath();
    ctx.moveTo(ex + m * -24 * s, ey - 11.8 * s);
    ctx.lineTo(ex + m * -24 * s, ey + 11.8 * s);
    ctx.strokeStyle = alpha(darken(col, 0.45), 0.9);
    ctx.lineWidth = 2 * s;
    ctx.stroke();
  }
  // one highlight, always on the visual top-left of the six-ring
  ellipse(ctx, ex + m * -13 * s, ey - 12 * s, 8 * s, 3.6 * s, -0.35);
  ctx.fillStyle = alpha(lighten(col, 0.55), 0.85);
  ctx.fill();
  // the edge groups
  B.edge.forEach((g) => {
    const y = ey + g.y * RING_H * s;
    ctx.beginPath();
    ctx.moveTo(ex, y);
    ctx.lineTo(ex + m * 6 * s, y);
    ctx.strokeStyle = dim ? c.labelMuted : darken(col, 0.3);
    ctx.lineWidth = 3 * s;
    ctx.lineCap = 'round';
    ctx.stroke();
    drawKnob(ctx, c, ex + m * 9 * s, y, 5.5 * s, g.k, !!o.dim);
  });
  // the bit of backbone the base hangs off, under the ring the sugar is on
  const sx = ex + m * (B.big ? -41 : 0) * s;
  const sy = ey + RING_H * s;
  rr(ctx, sx - 3 * s, sy, 6 * s, 14 * s, 3 * s);
  ctx.fillStyle = dim ? c.labelMuted : darken(col, 0.25);
  ctx.fill();
  rr(ctx, sx - 15 * s, sy + 11 * s, 30 * s, 10 * s, 5 * s);
  ctx.fillStyle = dim ? mix(c.labelMuted, c.bgSurface, 0.4) : mix(c.labelMuted, c.bgSurface, 0.2);
  ctx.fill();
}

/** One hydrogen bond, drawn the way the Lens draws it: a dotted pull. */
export function drawBond(ctx, c, x1, y1, x2, y2, u, dim) {
  if (u <= 0.02) return;
  const x = x1 + (x2 - x1) * u;
  ctx.save();
  if (dim) ctx.globalAlpha *= 0.45;
  ctx.strokeStyle = c.good;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x, y2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = c.good;
  ctx.beginPath(); ctx.arc(x1, y1, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y2, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** Nothing formed here: a reach that falls short, and a cross on it. */
export function drawNoBond(ctx, c, x1, y1, x2, y2, r, dim) {
  ctx.save();
  if (dim) ctx.globalAlpha *= 0.45;
  const x = (x1 + x2) / 2;
  ctx.strokeStyle = c.bad;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([3, 6]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(x - r, y1 - r); ctx.lineTo(x + r, y1 + r);
  ctx.moveTo(x + r, y1 - r); ctx.lineTo(x - r, y1 + r);
  ctx.stroke();
  ctx.restore();
}

/**
 * A whole pair, centred on (cx, cy). o:
 *   shown  how many of the bonds have formed so far (default: all)
 *   bondU  (i) -> 0..1, how far bond i has drawn itself
 *   slide  px each side is still away from its place
 *   dim    greyed out
 * Returns the pair's box, so a bar or a card can be lined up with it.
 */
export function drawPair(ctx, c, a, b, cx, cy, s, o = {}) {
  const r = o.r || pairResult(a, b);
  const A = BASES[a];
  const B = BASES[b];
  const g = gapFor(a, b) * s;
  const slide = (o.slide ?? 0) * s;
  const wA = baseWidth(a) * s;
  const x0 = cx - (r.width * s) / 2;
  const edgeA = x0 + wA - slide;
  const edgeB = edgeA + g + slide * 2;
  drawBase(ctx, c, a, edgeA, cy, s, { dim: o.dim });
  drawBase(ctx, c, b, edgeB, cy, s, { dim: o.dim, mirror: true });
  const shown = o.shown ?? r.lines.length;
  r.lines.forEach((ln, i) => {
    if (i >= shown) return;
    drawBond(ctx, c, edgeA + 8 * s, cy + ln.p.y * RING_H * s,
      edgeB - 8 * s, cy + ln.q.y * RING_H * s, o.bondU ? o.bondU(i) : 1, o.dim);
  });
  if (!r.holds && o.shown !== 0) {
    // the reach that falls short, drawn across the widest gap on the edge
    const topA = A.edge[0], topB = B.edge[0];
    drawNoBond(ctx, c, edgeA + 10 * s, cy + topA.y * RING_H * s,
      edgeB - 10 * s, cy + topB.y * RING_H * s, Math.min(9 * s, g / 2.6), o.dim);
  }
  return { x0, x1: x0 + r.width * s, edgeA, edgeB, cy, h: RING_H * s, r };
}

/** The measuring bar under a pair. A stroke, not a fill: a thin rect under a
 *  chip would be taken for that chip's box by the legibility check. */
export function drawWidthBar(ctx, c, x0, x1, y, o = {}) {
  const col = o.holds ? c.good : c.bad;
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y); ctx.lineTo(x1, y);
  ctx.moveTo(x0, y - 7); ctx.lineTo(x0, y + 7);
  ctx.moveTo(x1, y - 7); ctx.lineTo(x1, y + 7);
  ctx.stroke();
  if (o.ghost) {
    ctx.globalAlpha = 0.35;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(x0, y - 16); ctx.lineTo(x1, y - 16);
    ctx.stroke();
  }
  ctx.restore();
  if (o.holds && !o.plain) pill(ctx, c, `${PAIR_NM.toFixed(1)} nm`, (x0 + x1) / 2, y + 19, { bg: c.good, size: 14 });
  else if (o.label) pill(ctx, c, o.label, (x0 + x1) / 2, y + 19, { bg: c.bad, size: 14 });
}

// -- the bench furniture ---------------------------------------------------------

export function drawBench(ctx, c, y = 462) {
  const wood = darken(c.wood, 0.44);
  ctx.fillStyle = darken(wood, 0.4);
  ctx.fillRect(0, y + 5, 680, 520 - y - 5);
  ctx.fillStyle = wood;
  ctx.fillRect(0, y, 680, 520 - y);
  ctx.fillStyle = lighten(wood, 0.2);
  ctx.fillRect(0, y + 1, 680, 4);
  ctx.strokeStyle = darken(wood, 0.22);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let s = y + 18; s < 520; s += 20) { ctx.moveTo(0, s); ctx.lineTo(680, s); }
  ctx.stroke();
}

/** A card with a title chip on its top-left edge. */
export function drawPanel(ctx, c, x, y, w, h, title, o = {}) {
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = o.tint ? mix(c.bgSurface, o.tint, 0.22) : c.bgSurface;
  ctx.fill();
  if (o.line) { ctx.strokeStyle = o.line; ctx.lineWidth = 3; }
  else { ctx.strokeStyle = alpha(c.stroke, 0.85); ctx.lineWidth = 2; }
  ctx.stroke();
  if (title) pill(ctx, c, title, x + 14, y, { bg: o.titleBg ?? c.labelMuted, size: 14, align: 'left' });
  return { x, y, w, h };
}

export function drawTick(ctx, x, y, r, col) {
  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = col;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.55, y);
  ctx.lineTo(x - r * 0.15, y + r * 0.45);
  ctx.lineTo(x + r * 0.6, y - r * 0.45);
  ctx.stroke();
  ctx.restore();
}

export function drawCross(ctx, x, y, r, col) {
  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = col;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r);
  ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r);
  ctx.stroke();
  ctx.restore();
}

/** One of the four base cards from s01, waiting on the bench. */
export function drawBaseCard(ctx, c, key, box, o = {}) {
  const { x, y, w, h } = box;
  const col = baseCol(c, key);
  const s = o.s ?? 0.7;
  rr(ctx, x, y + 4, w, h, 10);
  ctx.fillStyle = darken(c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = o.on ? mix(c.bgSurface, col, 0.28) : mix(c.bgSurface, col, 0.1);
  ctx.fill();
  ctx.strokeStyle = o.on ? col : alpha(c.stroke, 0.85);
  ctx.lineWidth = o.on ? 3 : 2;
  ctx.stroke();
  if (o.dim) {
    // quiet, not blank: the base is still there, just not the one in play
    drawBase(ctx, c, key, x + w / 2 + (baseWidth(key) * s) / 2, y + 50, s, { dim: true });
    pill(ctx, c, key, x + w / 2, y + 100, { bg: col, size: 18, display: true, alpha: 0.55 });
    return;
  }
  drawBase(ctx, c, key, x + w / 2 + (baseWidth(key) * s) / 2, y + 50, s, {});
  pill(ctx, c, key, x + w / 2, y + 100, { bg: col, size: 18, display: true });
  if (o.tag) pill(ctx, c, o.tag, x + w / 2, y + h - 12, { bg: c.accent, size: 14 });
}

// -- the record ------------------------------------------------------------------
// One row per pair, the way s02 lists them. The learner is comparing six of
// these, so the number is the widest thing on the row and the tick sits at the
// end of it.

export const RECORD_ROWS = PAIR_ORDER.map(([a, b]) => ({ a, b, key: pairKey(a, b) }));

/** o: { rec, y, now } where rec[key] is { n, holds } or undefined. */
export function drawRecord(ctx, c, box, rec, o = {}) {
  const { x, y, w, h } = box;
  drawPanel(ctx, c, x, y, w, h, o.title ?? 'your record', { tint: o.tint ?? c.accent });
  const rowH = 33;
  const y0 = y + 42;
  RECORD_ROWS.forEach((row, i) => {
    const ry = y0 + i * rowH;
    const got = rec[row.key];
    const r = pairResult(row.a, row.b);
    if (o.now === row.key) {
      // a quiet highlight: a strong tint under this row's own label drops the
      // muted ink below the legibility floor, and the row is only a pointer
      rr(ctx, x + 8, ry - 13, w - 16, 26, 8);
      ctx.fillStyle = mix(c.bgSurface, c.accent, 0.18);
      ctx.fill();
    }
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = got ? c.label : c.labelMuted;
    ctx.fillText(pairLabel(row.a, row.b), x + 18, ry);
    if (!got) return;
    ctx.textAlign = 'right';
    ctx.fillStyle = got.holds ? c.good : c.bad;
    ctx.fillText(got.n > 0 ? `${got.n} bonds` : 'none', x + w - 34, ry);
    if (got.holds) drawTick(ctx, x + w - 20, ry, 9, c.good);
    else drawCross(ctx, x + w - 20, ry, 8, c.bad);
  });
  if (o.foot) pill(ctx, c, o.foot, x + w / 2, y + h - 16, { bg: o.footBg ?? c.good, size: 15 });
}

// -- the bring-them-together run -------------------------------------------------
// One pair, one run: the two bases slide in from either side, then the bonds
// draw themselves one at a time so the learner can count them.

export const APPROACH_S = 1.15;
export const BOND_T0 = 0.55;
export const BOND_DT = 0.26;
export const RUN_S = 1.75;
export const SLIDE_PX = 108;

export class PairRun {
  constructor() { this.reset('A', 'U'); }

  reset(a, b) {
    this.a = a;
    this.b = b;
    this.r = pairResult(a, b);
    this.t = 0;
    this.running = false;
    this.done = false;
    return this;
  }

  start(a, b) { this.reset(a, b); this.running = true; return this; }

  get u() { return clamp01(this.t / APPROACH_S); }
  /** px each side is still out of place: 108 -> 0. */
  get slide() { return (1 - outBack(this.u)) * SLIDE_PX; }
  /** how many of the bonds have been drawn. Nothing is counted before the
   *  bases touch, so the number on screen is a number the learner can see. */
  get shown() {
    if (this.t < BOND_T0) return 0;
    return Math.min(this.r.lines.length, 1 + Math.floor((this.t - BOND_T0) / BOND_DT));
  }
  bondU(i) { return clamp01((this.t - (BOND_T0 + i * BOND_DT)) / 0.22); }
  get busy() { return this.running; }
  get phase() { return this.running ? (this.u < 1 ? 'coming together' : 'bonding') : this.done ? 'counted' : 'ready'; }

  step(d) {
    if (!this.running) return null;
    this.t = Math.min(RUN_S, this.t + d);
    if (this.t >= RUN_S) { this.running = false; this.done = true; return 'done'; }
    return null;
  }
}

// -- s05: two chains -------------------------------------------------------------
// A strand is the sugar-phosphate spine from L04-07-01 with the bases hanging
// off it as teeth. The tooth card is wider for a two-ring base than a one-ring
// one, so the width of a pair is visible in the zip itself.

export const TOOTH_W = { big: 58, small: 38 };
export const TOOTH_H = 34;
export const PITCH = 64;

/** The letters a template can be copied into. Copy 1 is the only one our world
 *  allows; the rest are what an any-pair world hands over as well. */
export const TEMPLATE = ['A', 'G', 'C', 'U', 'G'];
export const PARTNERS = [
  ['U', 'C', 'G', 'A', 'C'],   // the one real partner, and the first stop
  ['A', 'A', 'A', 'A', 'A'],
  ['C', 'U', 'G', 'C', 'U'],
  ['G', 'G', 'G', 'G', 'G'],
  ['U', 'A', 'C', 'U', 'A'],
];

/**
 * One strand. o:
 *   x0, y, dir  x0 is the first tooth's centre; dir 1 hangs the teeth below
 *               the spine, dir -1 hangs them above it
 *   shift, s, alpha, sticky (draw the yellow "it stuck anyway" band)
 */
export function drawStrand(ctx, c, letters, o = {}) {
  const s = o.s ?? 1;
  const dir = o.dir ?? 1;
  const y = o.y;                      // the top of the tooth band, either way
  const h = TOOTH_H * s;
  const lift = o.lift ?? 0;            // px the whole strand is riding up or down
  const x0 = o.x0;
  const shift = o.shift ?? 0;
  const n = letters.length;
  const first = x0 + shift;
  const last = first + (n - 1) * PITCH * s;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // the spine: above the teeth when they hang down, below them when they hang up
  const yy = y + lift;
  const sy = dir > 0 ? yy - 15 * s : yy + h + 7 * s;
  const sp = mix(c.labelMuted, c.bgSurface, 0.22);
  rr(ctx, first - 34 * s, sy + 3, (last - first) + 68 * s, 13 * s, 6.5 * s);
  ctx.fillStyle = darken(sp, 0.35); ctx.fill();
  rr(ctx, first - 34 * s, sy, (last - first) + 68 * s, 13 * s, 6.5 * s);
  ctx.fillStyle = sp; ctx.fill();
  rr(ctx, first - 28 * s, sy + 3 * s, (last - first) + 56 * s, 4 * s, 2 * s);
  ctx.fillStyle = lighten(sp, 0.3); ctx.fill();
  // one small phosphate bead between each pair of teeth, so the spine reads
  for (let i = 0; i < n - 1; i++) {
    const bx = first + (i + 0.5) * PITCH * s;
    ctx.beginPath(); ctx.arc(bx, sy + 6.5 * s, 4.5 * s, 0, Math.PI * 2);
    ctx.fillStyle = darken(sp, 0.3); ctx.fill();
  }
  // the teeth
  for (let i = 0; i < n; i++) {
    const key = letters[i];
    const big = letters[i] !== '?' && BASES[letters[i]] ? BASES[letters[i]].big : true;
    const col = o.blank ? mix(c.bgSurface, c.stroke, 0.4) : mix(c.bgSurface, baseCol(c, key), 0.55);
    const w = (big ? TOOTH_W.big : TOOTH_W.small) * s;
    const tx = first + i * PITCH * s;
    rr(ctx, tx - w / 2, yy + 3, w, h, 8 * s);
    ctx.fillStyle = darken(col, 0.4); ctx.fill();
    rr(ctx, tx - w / 2, yy, w, h, 8 * s);
    ctx.fillStyle = col; ctx.fill();
    rr(ctx, tx - w / 2 + 3 * s, yy + 3 * s, w - 6 * s, 4 * s, 2 * s);
    ctx.fillStyle = alpha(lighten(col, 0.4), 0.6); ctx.fill();
    pill(ctx, c, o.blank ? '?' : key, tx, yy + h / 2, {
      bg: o.blank ? c.labelMuted : baseCol(c, key),
      size: Math.max(14, Math.round(15 * s)),
    });
  }
  ctx.restore();
  return { first, last, left: first - 34 * s, right: last + 34 * s };
}

/** The bond column between two zipped teeth: one green bead per bond. */
export function drawRungBonds(ctx, c, x, yTop, yBot, n, o = {}) {
  if (n <= 0) {
    if (o.sticky) {
      ctx.save();
      ctx.globalAlpha *= 0.9;
      rr(ctx, x - 7, yTop + 2, 14, yBot - yTop - 4, 7);
      ctx.fillStyle = alpha(c.warning, 0.5);
      ctx.fill();
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
    return;
  }
  const gap = yBot - yTop;
  ctx.save();
  ctx.strokeStyle = c.good;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(x, yTop + 3);
  ctx.lineTo(x, yBot - 3);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < n; i++) {
    const y = yTop + (gap * (i + 1)) / (n + 1);
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fillStyle = c.good; ctx.fill();
    ctx.beginPath(); ctx.arc(x - 1.2, y - 1.2, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.good, 0.6); ctx.fill();
  }
  ctx.restore();
}

/** The any-pair run: our world lets one partner in, Kabir's world lets in five.
 *  The copies are the record, so the run's whole point is that there are
 *  several of them and they are all different. */
export const COPY_HOLD_S = 0.72;      // how long a partner sits on the bench
export const COPY_SWAP_S = 0.42;      // and how long it takes to be shouldered out
export const COPY_STEP_S = COPY_HOLD_S + COPY_SWAP_S;
export const ON_RUN_S = COPY_STEP_S * PARTNERS.length;   // 5.7 s: five partners
export const OFF_BOND_DT = 0.34;
export const OFF_RUN_S = 2.9;

export class AnyPairRun {
  constructor() { this.reset(false); }

  reset(any) {
    this.any = !!any;
    this.t = 0;
    this.running = false;
    this.done = false;
    this.copies = [];
    return this;
  }

  start(any) {
    this.reset(any);
    this.running = true;
    // our world makes exactly one copy, and it is on the record from the start
    if (!any) this.copies = [PARTNERS[0].join('')];
    return this;
  }

  /** How far along the run we are, 0..1. */
  get u() { return clamp01(this.t / (this.any ? ON_RUN_S : OFF_RUN_S)); }

  /**
   * Which partner is on the bench, and how far the swap has got. The first
   * partner holds for COPY_HOLD_S, then is shouldered out while the next comes
   * in: in Kabir's world every partner gets its turn at the template.
   */
  get swap() {
    if (!this.any) return { k: 0, nx: 0, u: 0, out: PARTNERS[0], in: PARTNERS[0] };
    const k = Math.min(PARTNERS.length - 1, Math.floor(this.t / COPY_STEP_S));
    const nx = Math.min(PARTNERS.length - 1, k + 1);
    const local = this.t - k * COPY_STEP_S;
    return { k, nx, u: clamp01((local - COPY_HOLD_S) / COPY_SWAP_S), out: PARTNERS[k], in: PARTNERS[nx] };
  }

  /** How many rungs of the zip are holding right now. Only the real partner
   *  bonds rung by rung; a wrong chain in the any-pair world holds all the same. */
  get rungsShown() {
    if (this.any) return this.swap.k === 0 && this.swap.u < 0.5 ? TEMPLATE.length : 0;
    return Math.max(0, Math.min(TEMPLATE.length, 1 + Math.floor((this.t - 0.35) / OFF_BOND_DT)));
  }
  rungU(i) { return clamp01((this.t - (0.35 + i * OFF_BOND_DT)) / 0.24); }
  get busy() { return this.running; }
  get phase() { return this.running ? 'zipping' : this.done ? 'read out' : 'ready'; }

  step(d) {
    if (!this.running) return null;
    this.t = Math.min(this.any ? ON_RUN_S : OFF_RUN_S, this.t + d);
    if (this.any) {
      // a copy is on the record once its partner has been fully on the bench
      while (this.copies.length < PARTNERS.length
        && this.t >= (this.copies.length + 1) * COPY_STEP_S - 0.04) {
        this.copies.push(PARTNERS[this.copies.length].join(''));
      }
    }
    if (this.t >= (this.any ? ON_RUN_S : OFF_RUN_S)) { this.running = false; this.done = true; return 'done'; }
    return null;
  }
}

// -- one layout for the observe scene --------------------------------------------

export const L = {
  stage: { x: 24, y: 52, w: 376, h: 250 },
  record: { x: 412, y: 52, w: 244, h: 250 },
  tray: { y: 316, w: 132, h: 120, x0: 55, step: 146 },
  pairY: 128,
  pairS: 1.2,
  barY: 188,
  countY: 244,
  whyY: 276,
  trayHint: 452,
  hint: 486,
  top: 22,
  centre: 212,
};

/** The six pips in the record panel's title row: one per pair, in slide order. */
export function drawPips(ctx, c, box, rec) {
  const pw = 12, gap = 4, n = 6;
  const x0 = box.x + box.w - 16 - (n * pw + (n - 1) * gap);
  for (let i = 0; i < n; i++) {
    const row = RECORD_ROWS[i];
    const got = rec[row.key];
    const r = pairResult(row.a, row.b);
    rr(ctx, x0 + i * (pw + gap), box.y - 5, pw, 9, 4.5);
    ctx.fillStyle = got ? (r.holds ? c.good : c.bad) : mix(c.bgSurface, c.stroke, 0.7);
    ctx.fill();
  }
}

/** Hit test for the four base cards on the bench. */
export function hitTray(p) {
  const t = L.tray;
  for (let i = 0; i < LETTERS.length; i++) {
    const x = t.x0 + i * t.step;
    if (p.x >= x - 6 && p.x <= x + t.w + 6 && p.y >= t.y - 6 && p.y <= t.y + t.h + 6) return LETTERS[i];
  }
  return null;
}
