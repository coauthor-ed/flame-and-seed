/**
 * HairpinKit - the RNA strand, drawn once for every scene in L04-07-03.
 * Not a scene: no class export, and no scene class anywhere in here.
 *
 * The strands and their folds were generated and checked with a Nussinov pass
 * (max non-crossing pairs, with a three-letter minimum loop, the tightest turn a
 * strand can make):
 *   short  GGCAAAAAUGCC      12 letters; the best fold is 4 pairs, the hairpin.
 *   long   52 letters, three competing sites; the best fold inside each site
 *          window is 3, 5 and 7 pairs, so the fold that pairs most is 7.
 *   real   76 letters, four seven-pair stems and three loops; the best fold the
 *          sequence allows is exactly 28 pairs, and it is the clover leaf here.
 *          The letters are designed, not a real tRNA: a real one has four stems
 *          of unequal length. The LENGTH, 76, is the real one.
 *
 * Drawn flat, as the Lens card says: the sugar-phosphate backbone is a stroke,
 * and every base is a rounded tile carrying its letter.
 */
import { mix, darken, lighten, alpha, font, rr, ellipse, mulberry32 } from '../shared/StoryKit.js';

// -- Letters ----------------------------------------------------------------------

/** A pairs with U, G with C. That is the only pairing in this lesson. */
export const COMP = { A: 'U', U: 'A', G: 'C', C: 'G' };
/** Four series colours, one per base, so the tiles are told apart at a glance. */
export const BASE_KEY = { A: 's1', U: 's4', G: 's2', C: 's3' };
/** A pair needs room to turn: at least three unpaired letters between the two. */
export const MIN_LOOP = 3;

/** Antiparallel pair test for the two letters at indices i and j (i < j). */
export function pairAt(seq, i, j) {
  return j - i - 1 >= MIN_LOOP && COMP[seq[i]] === seq[j];
}

// -- The three strands ------------------------------------------------------------

/** The slide's own hairpin: GGCA bent back until it lies against UGCC. */
export const SHORT = {
  id: 'short',
  label: 'short strand',
  seq: 'GGCAAAAAUGCC',
  n: 4, loopLen: 4,
  pairs: [[0, 11], [1, 10], [2, 9], [3, 8]],
  arms: ['GGCA', 'UGCC'],
  loopIdx: [4, 7],
  best: 4,
};

/** Three sites on one strand. Each zips on its own; one fold at a time. */
export const LONG = {
  id: 'long',
  label: 'the long strand',
  seq: 'AAUGUCUUGGACAAACGAAUCGUUAUUCGAAACCUGUCGGUAGACAGGUAUA',
  sites: [
    { id: 'I', name: 'site I', at: 3, len: 9, n: 3, loopLen: 3, cx: 165, best: 3 },
    { id: 'II', name: 'site II', at: 15, len: 14, n: 5, loopLen: 4, cx: 340, best: 5 },
    { id: 'III', name: 'site III', at: 31, len: 18, n: 7, loopLen: 4, cx: 515, best: 7 },
  ],
  runIdx: [0, 1, 2, 12, 13, 14, 29, 30, 49, 50, 51],
  best: 7,
};

/**
 * Seventy-six letters, the length a real clover-leaf strand runs to: four stems,
 * three loops, clover leaf. The letters are a stand-in, designed so the fold is
 * clean; a real one does not have four equal seven-pair stems.
 */
export const REAL = {
  id: 'real',
  label: 'the real one',
  seq: 'UGCAGCGGUCGGAUGCCUGAUCCGACUUGACUUCCUUUCCAAGUCAACGGGUCUUUCGUCUUAGACCCGCGCUGCA',
  n: 76,
  best: 28,
  pairs: [
    [0, 75], [1, 74], [2, 73], [3, 72], [4, 71], [5, 70], [6, 69],
    [7, 25], [8, 24], [9, 23], [10, 22], [11, 21], [12, 20], [13, 19],
    [26, 46], [27, 45], [28, 44], [29, 43], [30, 42], [31, 41], [32, 40],
    [47, 68], [48, 67], [49, 66], [50, 65], [51, 64], [52, 63], [53, 62],
  ],
  stems: [
    { name: 'acceptor', i0: 0, i1: 6, j0: 69, j1: 75, loop: null },
    { name: 'D', i0: 7, i1: 13, j0: 19, j1: 25, loop: [14, 18] },
    { name: 'anticodon', i0: 26, i1: 32, j0: 40, j1: 46, loop: [33, 39] },
    { name: 'T', i0: 47, i1: 53, j0: 62, j1: 68, loop: [54, 61] },
  ],
};

// -- Geometry ---------------------------------------------------------------------
// A layout is { pts, pairs }. A point is
//   { x, y }     the backbone point
//   { bx, by }   where the base tile sits
//   { loop }     a loop letter, its tile pointing away from the arc
//   { run }      a letter lying along an unfolded run
// Points are in sequence order, so one stroke draws the whole backbone.

const rot = (vx, vy, a) => [vx * Math.cos(a) - vy * Math.sin(a), vx * Math.sin(a) + vy * Math.cos(a)];
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** A unit vector pointing from p toward q. */
function toward(p, q) {
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  return [(q[0] - p[0]) / d, (q[1] - p[1]) / d];
}

// -- the short strand ------------------------------------------------------------
const SHORT_ANCHOR = [340, 296], SHORT_SP = 34, SHORT_LOOP_R = 30;

/**
 * One hairpin hinged at its loop. phi is the splay of the two arms: PI/2 is a
 * straight strand with a bump in the middle, 0 is the closed stem. Both arms
 * keep their length at every phi, so the only thing that changes is the angle
 * between them, which is all that bending is.
 */
function hairpin(anchor, phi, n, loopLen, sp, loopR) {
  const a0 = [anchor[0] - loopR, anchor[1]], a1 = [anchor[0] + loopR, anchor[1]];
  const u1 = rot(0, -1, -phi), u2 = rot(0, -1, phi);
  const d1 = rot(1, 0, -phi), d2 = rot(-1, 0, phi);
  const pts = [];
  for (let i = 0; i < n; i++) {                       // 5' arm, letter 0 is the free end
    const d = (n - 1 - i) * sp;
    pts.push({
      x: a0[0] + u1[0] * d, y: a0[1] + u1[1] * d,
      bx: a0[0] + u1[0] * d + d1[0] * 13, by: a0[1] + u1[1] * d + d1[1] * 13,
    });
  }
  for (let k = 0; k < loopLen; k++) {                 // the loop, bulging below the anchor
    const a = Math.PI - (Math.PI / (loopLen + 1)) * (k + 1);
    const x = anchor[0] + Math.cos(a) * loopR, y = anchor[1] + Math.sin(a) * loopR;
    pts.push({ x, y, loop: true, bx: x + Math.cos(a) * 13, by: y + Math.sin(a) * 13 });
  }
  for (let m = 0; m < n; m++) {                       // 3' arm, letter 0 leaves the loop
    pts.push({
      x: a1[0] + u2[0] * m * sp, y: a1[1] + u2[1] * m * sp,
      bx: a1[0] + u2[0] * m * sp + d2[0] * 13, by: a1[1] + u2[1] * m * sp + d2[1] * 13,
    });
  }
  const pairs = [];
  for (let i = 0; i < n; i++) pairs.push([i, 2 * n + loopLen - 1 - i]);
  return { pts, pairs };
}

/** The short strand, from a straight strand (phi = PI/2) to the hairpin (0). */
export function shortLayout(phi) {
  return hairpin(SHORT_ANCHOR, phi, SHORT.n, SHORT.loopLen, SHORT_SP, SHORT_LOOP_R);
}
export const SHORT_BASE_R = 13;

// -- the long strand --------------------------------------------------------------
const LONG_RUN_Y = 100, LONG_ARM_Y = 120, LONG_SP = 18, LONG_LOOP_R = 22, LONG_SPLAY = 0.5;
const LONG_RUN_X = { 0: 46, 1: 76, 2: 106, 12: 222, 13: 248, 14: 274, 29: 410, 30: 428, 49: 608, 50: 632, 51: 656 };

/**
 * The long strand: a run along the top with the three sites hanging off it.
 * ks maps a site id to how far that site has zipped, 0..1. A scene that is
 * comparing folds passes one site at a time; a scene that is showing what the
 * strand can do passes all three.
 */
export function longStrand(ks) {
  const pts = [], pairs = [];
  let cursor = 0;
  for (const site of LONG.sites) {
    while (cursor < site.at) {
      const x = LONG_RUN_X[cursor];
      pts.push({ x, y: LONG_RUN_Y, run: true, bx: x, by: LONG_RUN_Y - LONG_SP });
      cursor++;
    }
    const k = ks[site.id] || 0;
    const h = hairpin([site.cx, LONG_ARM_Y + (site.n - 1) * LONG_SP], LONG_SPLAY * (1 - k), site.n, site.loopLen, LONG_SP, LONG_LOOP_R);
    h.pts.forEach((p, m) => pts.push({ ...p, site: site.id, siteIdx: site.at + m }));
    if (k > 0.5) for (const [a, b] of h.pairs) pairs.push([site.at + a, site.at + b]);
    cursor = site.at + site.len;
  }
  while (cursor < LONG.seq.length) {
    const x = LONG_RUN_X[cursor];
    pts.push({ x, y: LONG_RUN_Y, run: true, bx: x, by: LONG_RUN_Y - LONG_SP });
    cursor++;
  }
  return { pts, pairs };
}
export const LONG_BASE_R = 9;

/** Letters paired across the three sites, for a given set of zip amounts. */
export function longPaired(ks) {
  let n = 0;
  for (const s of LONG.sites) if ((ks[s.id] || 0) > 0.5) n += s.best;
  return n;
}

// -- the real strand: the clover leaf ---------------------------------------------
// Four stems off one junction. The junction is a small square: each stem's two
// arms start at two corners of it, so the strand runs acceptor, D, anticodon, T
// without ever crossing itself. k 0 is every stem splayed open, k 1 is zipped.
const CX = 340, CY = 228;               // centre of the junction square
const CLOVER = { SP: 18, STALK: 13, H: 25, LOOP_R: 40 };
const CLOVER_BASE_R = 9;

// Each stem's two arms take two ADJACENT corners of the junction square, so the
// strand runs acceptor, D, anticodon, T and never crosses itself. dir points from
// the junction to the far end; sepAxis/sepSign split the arms, crossSign picks the
// side of the square; revA says the 5' arm runs far-to-junction (only the acceptor).
const CLOVER_ARMS = [
  { name: 'acceptor', dir: [0, -1], sepAxis: 0, sepSign: -1, crossSign: -1, revA: true, loop: null, i0: 0, i1: 6, j0: 69, j1: 75 },
  { name: 'D', dir: [-1, 0], sepAxis: 1, sepSign: -1, crossSign: -1, revA: false, loop: [14, 18], i0: 7, i1: 13, j0: 19, j1: 25 },
  { name: 'anticodon', dir: [0, 1], sepAxis: 0, sepSign: -1, crossSign: 1, revA: false, loop: [33, 39], i0: 26, i1: 32, j0: 40, j1: 46 },
  { name: 'T', dir: [1, 0], sepAxis: 1, sepSign: 1, crossSign: 1, revA: false, loop: [54, 61], i0: 47, i1: 53, j0: 62, j1: 68 },
];

/** The clover leaf. k = 0 loose, k = 1 folded; dy slides the whole shape down. */
export function clover(k, dy = 0) {
  const { SP, STALK, H } = CLOVER;
  const splay = 1 - Math.max(0, Math.min(1, k));
  const h = H * (1 + 0.3 * splay);
  const lr = CLOVER.LOOP_R * (1 + 0.15 * splay);
  const pts = new Array(REAL.seq.length);
  const put = (i, x, y, bx, by, o) => { pts[i] = { x, y, bx, by, ...o }; };
  let cap = null;
  for (const arm of CLOVER_ARMS) {
    const L = (arm.i1 - arm.i0) * SP;
    const corner = (sgn, cross) => (arm.sepAxis === 0
      ? [CX + sgn * h, CY + cross * h]
      : [CX + cross * h, CY + sgn * h]);
    const junA = corner(arm.sepSign, arm.crossSign);
    const junB = corner(-arm.sepSign, arm.crossSign);
    const farA = [junA[0] + arm.dir[0] * L, junA[1] + arm.dir[1] * L];
    const farB = [junB[0] + arm.dir[0] * L, junB[1] + arm.dir[1] * L];
    const a0 = arm.revA ? farA : junA, a1 = arm.revA ? junA : farA;
    const b0 = arm.revA ? farB : junB, b1 = arm.revA ? junB : farB;
    // bases stand square to their own arm and face the other one
    const nA = toward(junA, junB);
    const nB = [-nA[0], -nA[1]];
    for (let m = 0; m <= arm.i1 - arm.i0; m++) {
      const u = m / (arm.i1 - arm.i0);
      const pa = [a0[0] + (a1[0] - a0[0]) * u, a0[1] + (a1[1] - a0[1]) * u];
      const pb = [b0[0] + (b1[0] - b0[0]) * u, b0[1] + (b1[1] - b0[1]) * u];
      put(arm.i0 + m, pa[0], pa[1], pa[0] + nA[0] * STALK, pa[1] + nA[1] * STALK, { stem: arm.name });
      put(arm.j1 - m, pb[0], pb[1], pb[0] + nB[0] * STALK, pb[1] + nB[1] * STALK, { stem: arm.name });
    }
    if (arm.loop) {
      const [l0, l1] = arm.loop;
      const n2 = l1 - l0 + 1;
      const cc = [(farA[0] + farB[0]) / 2, (farA[1] + farB[1]) / 2];
      const toJ = toward(cc, [CX, CY]);
      const out = [-toJ[0], -toJ[1]];                  // the loop bulges away from the junction
      const a0a = Math.atan2(farA[1] - cc[1], farA[0] - cc[0]);
      const a0b = Math.atan2(farB[1] - cc[1], farB[0] - cc[0]);
      let span = a0b - a0a;
      while (span > Math.PI) span -= 2 * Math.PI;
      while (span < -Math.PI) span += 2 * Math.PI;
      // the arc's middle has to sit on the far side, or the loop folds over its stem
      if (Math.cos(a0a + span / 2) * out[0] + Math.sin(a0a + span / 2) * out[1] < 0) {
        span += span > 0 ? -2 * Math.PI : 2 * Math.PI;
      }
      for (let m = 0; m < n2; m++) {
        const a = a0a + span * (0.12 + (0.76 * m) / Math.max(1, n2 - 1));
        const x = cc[0] + Math.cos(a) * lr, y = cc[1] + Math.sin(a) * lr;
        put(l0 + m, x, y, x + Math.cos(a) * STALK, y + Math.sin(a) * STALK, { loop: true, stem: arm.name });
      }
    } else {
      cap = { x: (a0[0] + b1[0]) / 2, y: (a0[1] + b1[1]) / 2, r: h };
    }
  }
  return { pts, pairs: k > 0.5 ? REAL.pairs.map((p) => p.slice()) : [], cap, k };
}
export const CLOVER_R = CLOVER_BASE_R;

// -- the strand that cannot bend --------------------------------------------------

/**
 * All seventy-six letters in one straight line, carried across in two rows so
 * they stay readable, with the backbone bending once at the right-hand end to
 * join the rows. Nothing pairs here: this is what "too stiff to bend" looks
 * like, drawn with the same tiles and the same letters as the folded strand.
 * A `link` point is a bare stretch of backbone with no letter on it.
 */
export function rigidStrand(y0 = 180, y1 = 250, x0 = 62, dx = 15) {
  const n = REAL.seq.length, half = n / 2;
  const pts = [];
  for (let i = 0; i < half; i++) {
    const x = x0 + i * dx;
    pts.push({ x, y: y0, bx: x, by: y0 - 13, i });
  }
  const xe = x0 + (half - 1) * dx;
  for (const f of [0.2, 0.45, 0.7, 0.95]) {
    // a bare stretch of backbone: it carries no letter, so its index is -1 and
    // drawStrand must read the letter off the point, not off the array position
    pts.push({ x: xe + 33 * Math.sin(Math.PI * f), y: y0 + (y1 - y0) * f, i: -1 });
  }
  for (let i = half; i < n; i++) {
    const x = xe - (i - half) * dx;
    pts.push({ x, y: y1, bx: x, by: y1 - 13, i });
  }
  return { pts, pairs: [] };
}
export const RIGID_BASE_R = 7.5;

/** Width a pill would take, so a row of them can be centred before it is drawn. */
export function pillWidth(ctx, c, text, size = 15) {
  ctx.save();
  ctx.font = font(c, 800, size);
  const w = ctx.measureText(text).width + 24;
  ctx.restore();
  return w;
}

// -- Drawing ----------------------------------------------------------------------

/** One base: a rounded tile with the letter on it, a cushion under it and a glint. */
export function drawBase(ctx, c, letter, x, y, r, o = {}) {
  const col = o.col || c[BASE_KEY[letter]];
  ctx.save();
  ctx.globalAlpha *= o.dim ? 0.42 : 1;
  ellipse(ctx, x, y + 3.5, r * 1.02, r * 1.02);       // cushion: an ellipse, never a panel
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  rr(ctx, x - r, y - r, r * 2, r * 2, r * 0.45);     // the tile: the letter's own plate
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();                                     // glint: an arc, never a panel
  ctx.ellipse(x - r * 0.3, y - r * 0.4, r * 0.32, r * 0.16, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  ctx.fillStyle = c.bgDeep;                            // set the ink after the fills
  // The legibility checker measures a letter as fontPx*1.2 tall and pairs it with
  // the smallest panel around it. A tile that is moving can be paired with one a
  // frame older, so the letter needs real slack inside the tile, not just enough
  // to fit: 1.3*r leaves about 2 px on each side at every size used here.
  ctx.font = font(c, 800, Math.max(12, Math.min(18, Math.round(r * 1.3))));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, x, y);
  ctx.restore();
}

/** The sugar-phosphate backbone: a rounded stroke, never a fillRect. */
export function drawBackbone(ctx, c, lay, o = {}) {
  const pts = lay.pts;
  if (pts.length < 2) return;
  const base = o.col || mix(c.raised, c.labelMuted, 0.45);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  if (lay.cap) {                                        // the free end curves over to meet itself
    ctx.arc(lay.cap.x, lay.cap.y, lay.cap.r, Math.PI, Math.PI * 2);
    ctx.moveTo(340 + lay.cap.r, lay.cap.y);
  }
  ctx.strokeStyle = darken(base, 0.42);
  ctx.lineWidth = (o.w || 6) + 4;
  ctx.stroke();
  ctx.strokeStyle = base;
  ctx.lineWidth = o.w || 6;
  ctx.stroke();
  ctx.restore();
}

/** The dotted hydrogen bonds: the one thing the Lens card promises. */
export function drawBonds(ctx, c, lay, o = {}) {
  if (!lay.pairs || !lay.pairs.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.setLineDash(o.dash || [3, 5]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = o.col || c.glass;
  for (const [i, j] of lay.pairs) {
    const a = lay.pts[i], b = lay.pts[j];
    if (!a || !b) continue;
    ctx.beginPath();
    ctx.moveTo(a.bx, a.by);
    ctx.lineTo(b.bx, b.by);
    ctx.stroke();
  }
  ctx.restore();
}

/** A whole strand: backbone, then every base tile, then the bonds on top. */
export function drawStrand(ctx, c, lay, o = {}) {
  const seq = o.seq;
  const r = o.r || 9;
  drawBackbone(ctx, c, lay, o);
  if (o.bonds !== false) drawBonds(ctx, c, lay, { col: o.bondCol });
  for (let i = 0; i < lay.pts.length; i++) {
    const p = lay.pts[i];
    if (!p) continue;
    const at = p.i ?? i;                              // a point may skip its letter
    if (at < 0 || !seq[at]) continue;
    const out = o.dimSet ? o.dimSet.has(at) : o.dim;
    drawBase(ctx, c, seq[at], p.bx, p.by, r, { dim: out, col: o.colOf?.(seq[at]) });
  }
}

/** A 5' or 3' tag on a free end, on a short dashed leader. */
export function drawEndTag(ctx, c, lay, i, dx, dy, o = {}) {
  const p = lay.pts[i];
  if (!p) return;
  const x = p.bx + dx * 22, y = p.by + dy * 22;
  ctx.save();
  ctx.strokeStyle = o.col || c.labelMuted;
  ctx.lineWidth = 2;
  ctx.setLineDash([2, 3]);
  ctx.beginPath();
  ctx.moveTo(p.bx, p.by);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.restore();
  return { x, y };
}

// -- the five models on the wall ---------------------------------------------------

export const WALL_MODELS = [
  { id: 'hill', name: 'the Hill', glyph: glyphHill },
  { id: 'tug', name: 'Tug-of-War', glyph: glyphTug },
  { id: 'crowd', name: 'the Crowd', glyph: glyphCrowd },
  { id: 'lock', name: 'Lock and Shape', glyph: glyphLock },
  { id: 'tape', name: 'the Tape', glyph: glyphTape },
];

function glyphHill(g, c, x, y, r) {
  g.beginPath();
  g.moveTo(x - r, y + r * 0.6);
  g.quadraticCurveTo(x, y - r * 1.4, x + r, y + r * 0.6);
  g.closePath();
  g.fillStyle = c.s3;
  g.fill();
  g.beginPath();
  g.arc(x, y - r * 0.5, r * 0.34, 0, Math.PI * 2);
  g.fillStyle = c.s2;
  g.fill();
}
function glyphTug(g, c, x, y, r) {
  g.strokeStyle = c.s2;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(x - r * 0.9, y);
  g.lineTo(x + r * 0.9, y);
  g.stroke();
  for (const s of [-1, 1]) {
    g.beginPath();
    g.arc(x + s * r * 0.88, y, r * 0.36, 0, Math.PI * 2);
    g.fillStyle = s < 0 ? c.s1 : c.s4;
    g.fill();
  }
}
function glyphCrowd(g, c, x, y, r) {
  rr(g, x - r * 0.92, y - r * 0.8, r * 1.84, r * 1.6, 5);
  g.fillStyle = mix(c.raised, c.stroke, 0.45);
  g.fill();
  const seed = mulberry32(5);
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.arc(x - r * 0.5 + seed() * r, y - r * 0.45 + seed() * r * 1.2, 2.6, 0, Math.PI * 2);
    g.fillStyle = c.s1;
    g.fill();
  }
}
function glyphLock(g, c, x, y, r) {
  g.beginPath();
  g.arc(x, y - r * 0.3, r * 0.48, Math.PI, 0);
  g.strokeStyle = c.s5;
  g.lineWidth = 4;
  g.stroke();
  rr(g, x - r * 0.74, y - r * 0.3, r * 1.48, r * 1.1, 5);
  g.fillStyle = c.s5;
  g.fill();
}
function glyphTape(g, c, x, y, r) {
  g.beginPath();
  g.moveTo(x - r, y + r * 0.55);
  g.lineTo(x - r * 0.32, y - r * 0.6);
  g.lineTo(x + r * 0.32, y + r * 0.55);
  g.lineTo(x + r, y - r * 0.6);
  g.strokeStyle = c.accent;
  g.lineWidth = 4;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.stroke();
}

/** The wall of models; the Tape medallion lights up when it joins them. */
export function drawModelWall(ctx, c, x, y, o = {}) {
  const gap = o.gap || 126, r = o.r || 21;
  for (let i = 0; i < WALL_MODELS.length; i++) {
    const m = WALL_MODELS[i], mx = x + i * gap;
    const on = o.lit === m.id;
    ctx.save();
    ctx.globalAlpha *= on ? 1 : (o.dim ? 0.42 : 0.74);
    ctx.beginPath();
    ctx.arc(mx, y, r + 5, 0, Math.PI * 2);
    ctx.fillStyle = on ? mix(c.raised, c.accent, 0.32) : c.raised;
    ctx.fill();
    if (on) {
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    m.glyph(ctx, c, mx, y, r - 4);
    ctx.restore();
  }
}

// -- Hit regions ------------------------------------------------------------------
// The learner taps the strand itself, in design coordinates.

export const SHORT_ANCHOR_PT = SHORT_ANCHOR;
export const SHORT_SP_PT = SHORT_SP;

/** Box around the short strand in its current shape, for a tap. */
export function shortBox(phi) {
  const reach = SHORT_LOOP_R + (SHORT.n - 1) * SHORT_SP * Math.sin(phi);
  return {
    x0: SHORT_ANCHOR[0] - reach - 26, x1: SHORT_ANCHOR[0] + reach + 26,
    y0: SHORT_ANCHOR[1] - (SHORT.n - 1) * SHORT_SP - 30, y1: SHORT_ANCHOR[1] + SHORT_LOOP_R + 30,
  };
}

export const LONG_RUN_Y_PT = LONG_RUN_Y;
export const LONG_ARM_Y_PT = LONG_ARM_Y;
export const LONG_SP_PT = LONG_SP;

/** Box around one site of the long strand, for a tap. */
export function longSiteBox(site) {
  const reach = LONG_LOOP_R + (site.n - 1) * LONG_SP * Math.sin(LONG_SPLAY);
  return {
    x0: site.cx - reach - 16, x1: site.cx + reach + 16,
    y0: LONG_ARM_Y - 40, y1: LONG_ARM_Y + (site.n - 1) * LONG_SP + LONG_LOOP_R + 26,
  };
}

export const CLOVER_BOX = { x0: 120, x1: 560, y0: 56, y1: 470 };

// -- The board the strand lies on ---------------------------------------------------

/**
 * A slate panel in a wooden frame, for the strand to lie on. The grid is drawn
 * with strokes, never fillRect strips, or the strips become the "container" of
 * every chip that lands on them.
 */
/** The slate itself, with no frame: a panel that reads in both themes. */
export function drawSlate(ctx, c, x, y, w, h) {
  ctx.save();
  rr(ctx, x, y + 4, w, h, 10);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.3);
  ctx.fill();
  ctx.strokeStyle = mix(c.stroke, c.bgDeep, 0.3);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export function drawBoard(ctx, c, x, y, w, h) {
  const wood = darken(c.wood, 0.35);
  ctx.save();
  rr(ctx, x - 9, y - 5, w + 18, h + 19, 15);
  ctx.fillStyle = darken(wood, 0.4);
  ctx.fill();
  rr(ctx, x - 9, y - 9, w + 18, h + 19, 15);
  ctx.fillStyle = wood;
  ctx.fill();
  rr(ctx, x, y + 4, w, h, 10);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.3);
  ctx.fill();
  ctx.strokeStyle = mix(c.stroke, c.bgDeep, 0.35);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  for (let gx = x + 40; gx < x + w; gx += 40) { ctx.moveTo(gx, y + 6); ctx.lineTo(gx, y + h - 6); }
  for (let gy = y + 40; gy < y + h; gy += 40) { ctx.moveTo(x + 6, gy); ctx.lineTo(x + w - 6, gy); }
  ctx.strokeStyle = alpha(c.labelMuted, 0.1);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}
