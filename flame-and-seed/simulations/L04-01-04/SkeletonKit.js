/**
 * SkeletonKit - Ajji's chalkboard for reading skeleton drawings (Book IV.1.4).
 * The shorthand line drawing, the balls-and-sticks it stands for, the ten
 * drawings of the spotting game, and the chain that Kabir's three-bond world
 * warps. Shared by SkeletonSpotterScene, -labelled and -three-bond-carbon.
 * Not a scene: nothing in here subclasses StoryScene.
 *
 * The model: a drawing is a list of points (local units, one C-C bond = 1) and
 * bonds [a, b, order]. A carbon's hydrogens are whatever fills it to the
 * valency - that IS the rule of the lesson - so every count takes the valency
 * as an argument: 4 for our world, 3 for Kabir's.
 */
import { rr, pill, alpha, mix, darken, lighten, font, outBack, drawWall, ellipse } from '../shared/StoryKit.js';
import { elCol } from '../shared/CarbonKit.js';

// The Carbon Workshop's atom colours, re-exported so the three scenes in this
// folder get the same grey carbon and pale hydrogen it drew.
export { elCol };

// -- the board ------------------------------------------------------------------

/** Default slate: the frame, the ledge with the chalk, and the warm wall behind. */
export const BOARD = { x: 24, y: 62, w: 632, h: 320 };

/**
 * The chalkboard every scene in this lesson sits on: warm kitchen wall, a
 * wooden frame, a slate panel, and the ledge along the bottom holding a stick
 * of chalk and a duster. b = { x, y, w, h }.
 */
export function drawBoard(ctx, c, b = BOARD) {
  drawWall(ctx, c);
  const f = 11;
  const fw = b.w + f * 2, fh = b.h + f * 2 + 5;
  rr(ctx, b.x - f + 4, b.y - f + 6, fw, fh, 13);
  ctx.fillStyle = darken(c.wood, 0.55);
  ctx.fill();
  rr(ctx, b.x - f, b.y - f, fw, fh, 13);
  ctx.fillStyle = darken(c.wood, 0.28);
  ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, 7);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.55);
  ctx.fill();
  // faint ruled lines, so the slate reads as a slate and not as a hole
  ctx.save();
  ctx.beginPath();
  rr(ctx, b.x, b.y, b.w, b.h, 7);
  ctx.clip();
  ctx.strokeStyle = alpha(c.label, 0.055);
  ctx.lineWidth = 2;
  for (let y = b.y + 44; y < b.y + b.h; y += 42) {
    ctx.beginPath();
    ctx.moveTo(b.x + 8, y);
    ctx.lineTo(b.x + b.w - 8, y);
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  rr(ctx, b.x - f, b.y - f, fw, fh, 13);
  ctx.clip();
  ctx.strokeStyle = lighten(c.wood, 0.28);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(b.x - f + 6, b.y - f + 2);
  ctx.lineTo(b.x + b.w + f - 6, b.y - f + 2);
  ctx.stroke();
  ctx.restore();
  // the ledge: a stick of chalk and a felt duster, both on the bottom bar
  const ly = b.y + b.h + 2;
  rr(ctx, b.x + 26, ly - 5, 44, 11, 5);
  ctx.fillStyle = c.warning;
  ctx.fill();
  rr(ctx, b.x + 84, ly - 6, 30, 13, 5);
  ctx.fillStyle = c.s5;
  ctx.fill();
  rr(ctx, b.x + 88, ly - 4, 22, 4, 2);
  ctx.fillStyle = darken(c.s5, 0.35);
  ctx.fill();
}

// -- drawings -------------------------------------------------------------------

const zig = (n) => Array.from({ length: n }, (_, i) => [i, i % 2 ? -0.337 : 0.337]);
const chainBonds = (n) => Array.from({ length: n - 1 }, (_, i) => [i, i + 1, 1]);
const ringPts = (n) => {
  const R = 1 / (2 * Math.sin(Math.PI / n));
  return Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    return [R * Math.cos(a), R * Math.sin(a)];
  });
};
const ringBonds = (n) => Array.from({ length: n }, (_, i) => [i, (i + 1) % n, 1]);

/** 2-methylbutane: a four-chain with one carbon sticking out sideways. */
function branchPts() {
  const p = zig(4);
  p.push([1.87, 1.11]);
  return p;
}

function drawing(key, tag, pts, bonds, extra = {}) {
  // Normalise so one local unit is one C-C bond in every drawing, whatever the
  // shape: the reveal places carbons at a fixed spacing, so a ring and a chain
  // have to agree on it.
  let sum = 0, n = 0;
  for (const [a, b] of bonds) {
    sum += Math.hypot(pts[b][0] - pts[a][0], pts[b][1] - pts[a][1]);
    n++;
  }
  const k = n ? 1 / (sum / n) : 1;
  const np = pts.map(([x, y]) => [x * k, y * k]);
  const cx = np.reduce((s, p) => s + p[0], 0) / np.length;
  const cy = np.reduce((s, p) => s + p[1], 0) / np.length;
  return { key, tag, pts: np.map(([x, y]) => [x - cx, y - cy]), bonds, ...extra };
}

/**
 * The ten drawings of the spotting game, easiest first. Every count below is
 * the valency-4 answer; hCount() recomputes them from the same rule the lesson
 * teaches, so the data and the model can never disagree.
 */
export const SKELETONS = [
  drawing('ethane', 'one line', [[0, 0], [1, 0]], [[0, 1, 1]]),
  drawing('propane', 'three in a row', zig(3), chainBonds(3)),
  drawing('butane', 'four in a row', zig(4), chainBonds(4)),
  drawing('isopentane', 'a branch', branchPts(), [...chainBonds(4), [1, 4, 1]]),
  drawing('hexane', 'the six zigzag', zig(6), chainBonds(6)),
  drawing('cyclopentane', 'a five-ring', ringPts(5), ringBonds(5)),
  drawing('cyclohexane', 'a six-ring', ringPts(6), ringBonds(6)),
  drawing('butene', 'one double line', zig(4), [[0, 1, 1], [1, 2, 2], [2, 3, 1]]),
  drawing('cyclohexene', 'ring, one double', ringPts(6), [[0, 1, 2], [1, 2, 1], [2, 3, 1], [3, 4, 1], [4, 5, 1], [5, 0, 1]]),
  drawing('ethyne', 'three lines', [[0, 0], [1, 0]], [[0, 1, 3]]),
];

/** The same six-chain with a letter where the last corner would be. */
export const LETTER_CHAIN = drawing('letter', 'a letter at one end', zig(6), chainBonds(6), { letter: 5 });

export const SKEL = Object.fromEntries([...SKELETONS, LETTER_CHAIN].map((s) => [s.key, s]));

// -- the rule: fill each carbon to the valency -----------------------------------

/** Bond orders spent on atom i (a double line spends two). */
export function orderAt(sk, i) {
  let s = 0;
  for (const [a, b, n = 1] of sk.bonds) if (a === i || b === i) s += n;
  return s;
}

export function hAt(sk, i, valency = 4) {
  if (sk.letter === i) return 0;
  return Math.max(0, valency - orderAt(sk, i));
}

export function cCount(sk) {
  return sk.letter == null ? sk.pts.length : sk.pts.length - 1;
}

export function hCount(sk, valency = 4) {
  let n = 0;
  for (let i = 0; i < sk.pts.length; i++) n += hAt(sk, i, valency);
  return n;
}

const sub = (k) => (k === 1 ? '' : String(k));

export function formulaOf(sk, valency = 4) {
  const c = cCount(sk), h = hCount(sk, valency);
  return `C${sub(c)}${h ? `H${sub(h)}` : ''}`;
}

/** Screen angles of the bonds already at atom i (one angle per bond line). */
function bondAngles(sk, pts, i) {
  const out = [];
  for (const [a, b] of sk.bonds) {
    const j = a === i ? b : b === i ? a : -1;
    if (j >= 0) out.push(Math.atan2(pts[j][1] - pts[i][1], pts[j][0] - pts[i][0]));
  }
  return out.sort((x, y) => x - y);
}

/** Where the hydrogens of atom i go: the free bond slots, largest gap first. */
export function hAngles(sk, pts, i, valency = 4) {
  const nh = hAt(sk, i, valency);
  if (!nh) return [];
  const used = bondAngles(sk, pts, i);
  if (!used.length) {
    const out = [];
    for (let k = 0; k < nh; k++) out.push(Math.PI / 4 + (k * Math.PI * 2) / nh);
    return out;
  }
  const gaps = used.map((u, k) => {
    const nxt = k + 1 < used.length ? used[k + 1] : used[0] + Math.PI * 2;
    return { from: u, size: nxt - u };
  }).sort((x, y) => y.size - x.size);
  const slots = gaps.map((g) => ({ ...g, k: 0 }));
  const score = (g) => g.size / (g.k + 1) + 0.3 * g.size;
  for (let h = 0; h < nh; h++) {
    slots.sort((x, y) => score(y) - score(x));
    slots[0].k += 1;
  }
  const out = [];
  for (const s of slots) for (let k = 1; k <= s.k; k++) out.push(s.from + (s.size * k) / (s.k + 1));
  return out;
}

// -- placement --------------------------------------------------------------------

export function skBox(sk) {
  if (sk._box) return sk._box;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of sk.pts) {
    x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]);
    x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]);
  }
  sk._box = { x0, y0, x1, y1, w: Math.max(0.1, x1 - x0), h: Math.max(0.1, y1 - y0) };
  return sk._box;
}

/** Points placed at (cx, cy) with k local units per pixel-scaled unit. */
export function placeSk(sk, cx, cy, k) {
  return sk.pts.map((p) => [cx + p[0] * k, cy + p[1] * k]);
}

/** The scale that fits the drawing into w x h, optionally between two bounds. */
export function fitK(sk, w, h, kMin = 0, kMax = 1e4) {
  const b = skBox(sk);
  return Math.max(kMin, Math.min(kMax, Math.min(w / b.w, h / b.h)));
}

// -- drawing the shorthand and the model ------------------------------------------

/**
 * The shorthand itself: bonds only, no atoms, no letters. A double line is two
 * parallel strokes, a triple line three. o: { pts, col, w, hot, hotBond }.
 */
export function drawSketch(ctx, c, sk, o) {
  const pts = o.pts;
  const col = o.col ?? c.label;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let bi = 0; bi < sk.bonds.length; bi++) {
    const [a, b, n = 1] = sk.bonds[bi];
    const A = pts[a], B = pts[b];
    const dx = B[0] - A[0], dy = B[1] - A[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const gap = n === 3 ? 7.5 : n === 2 ? 11 : 0;
    ctx.strokeStyle = o.hotBond === bi ? c.accent : col;
    ctx.lineWidth = o.w ?? 4;
    for (let k = 0; k < n; k++) {
      const off = (k - (n - 1) / 2) * gap;
      ctx.beginPath();
      ctx.moveTo(A[0] + nx * off, A[1] + ny * off);
      ctx.lineTo(B[0] + nx * off, B[1] + ny * off);
      ctx.stroke();
    }
  }
  if (o.hot != null) {
    const p = pts[o.hot];
    ctx.beginPath();
    ctx.arc(p[0], p[1], 15, 0, Math.PI * 2);
    ctx.strokeStyle = o.hotCol ?? c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
  return pts;
}

/** The mean C-C distance on screen, which sets every ball size in the model. */
function meanBond(pts, sk) {
  let sum = 0, n = 0;
  for (const [a, b] of sk.bonds) {
    sum += Math.hypot(pts[b][0] - pts[a][0], pts[b][1] - pts[a][1]);
    n++;
  }
  return n ? sum / n : 40;
}

/** A flat triangle reads as a carbon that has gone planar. */
function triRadius(theta, verts, R) {
  for (let i = 0; i < verts.length; i++) {
    const a = verts[i];
    let b = verts[(i + 1) % verts.length];
    while (b < a) b += Math.PI * 2;
    const mid = (a + b) / 2;
    const d = theta - mid;
    const wrapped = ((d % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const off = Math.min(wrapped, Math.PI * 2 - wrapped);
    if (off <= Math.PI / 6 + 1e-6) return (R * Math.cos(Math.PI / 3)) / Math.cos(off);
  }
  return R;
}

/**
 * A carbon: flat ball with a cushion shade and a highlight, or a flat triangle
 * with three corners where its bonds leave. `verts` are the screen angles of
 * the bonds, used only once `flat` has started to open the shape.
 */
export function drawCarbon(ctx, c, x, y, r, o = {}) {
  const flat = o.flat ?? 0;
  const col = o.col ?? c.waste;
  ctx.save();
  ctx.beginPath();
  const N = 36;
  for (let k = 0; k <= N; k++) {
    const th = (k / N) * Math.PI * 2;
    const rr = r * (1 - flat) + flat * triRadius(th, o.verts ?? [0, 2.09, 4.19], r * 1.18);
    const px = x + Math.cos(th) * rr, py = y + Math.sin(th) * rr;
    if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.35);
  ctx.save();
  ctx.translate(0, 3);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.17, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (o.face) {
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.3, y - r * 0.02, r * 0.13, r * 0.16);
      ctx.fillStyle = lighten(col, 0.85);
      ctx.fill();
      ellipse(ctx, x + s * r * 0.3 + r * 0.05, y + r * 0.03, r * 0.07, r * 0.09);
      ctx.fillStyle = darken(col, 0.8);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y + r * 0.3, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = darken(col, 0.7);
    ctx.lineWidth = Math.max(2, r * 0.1);
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * The revealed model: carbons, bonds, and every hydrogen the valency leaves
 * free, popping in one at a time. o: { pts, valency, t (seconds since the
 * reveal began, or -1 for instant), rC, rH, hb, hideH, hot, col }.
 */
export function drawReal(ctx, c, sk, o = {}) {
  const val = o.valency ?? 4;
  const pts = o.pts;
  // A carbon-hydrogen bond is 0.708 of a carbon-carbon one in a real alkane, so
  // the balls scale with the drawing: a two-carbon chain drawn big gets a big
  // model, and the bonds never end up stubby.
  const b = o.bond || meanBond(pts, sk);
  const rC = o.rC ?? Math.max(13, Math.min(24, b * 0.24));
  const rH = o.rH ?? Math.max(7, Math.min(13, b * 0.13));
  const hb = o.hb ?? Math.max(28, Math.min(52, b * 0.52));
  const t = o.t ?? -1;
  const pop = (delay, dur) => (t < 0 ? 1 : Math.max(0, Math.min(1, (t - delay) / dur)));
  ctx.save();
  ctx.lineCap = 'round';
  // carbon-carbon bonds
  for (const [a, b, n = 1] of sk.bonds) {
    const p = pop(0.05 * a, 0.3);
    if (p <= 0) continue;
    const A = pts[a], B = pts[b];
    const dx = B[0] - A[0], dy = B[1] - A[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    ctx.globalAlpha = Math.min(1, p * 1.6);
    for (let k = 0; k < n; k++) {
      const off = (k - (n - 1) / 2) * (n === 3 ? 7.5 : n === 2 ? 11 : 0);
      ctx.beginPath();
      ctx.moveTo(A[0] + nx * off, A[1] + ny * off);
      ctx.lineTo(B[0] + nx * off, B[1] + ny * off);
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  // hydrogens
  if (!o.hideH) {
    let k = 0;
    for (let i = 0; i < sk.pts.length; i++) {
      for (const ang of hAngles(sk, pts, i, val)) {
        const p = pop(0.42 + k * 0.05, 0.3);
        k++;
        if (p <= 0) continue;
        const e = outBack(p);
        const hx = pts[i][0] + Math.cos(ang) * hb * e;
        const hy = pts[i][1] + Math.sin(ang) * hb * e;
        ctx.globalAlpha = Math.min(1, p * 1.6);
        ctx.beginPath();
        ctx.moveTo(pts[i][0], pts[i][1]);
        ctx.lineTo(hx, hy);
        ctx.strokeStyle = alpha(c.label, 0.6);
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(hx, hy + 2.5, rH * e, 0, Math.PI * 2);
        ctx.fillStyle = darken(elCol(c, 'H'), 0.35);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(hx, hy, rH * e, 0, Math.PI * 2);
        ctx.fillStyle = elCol(c, 'H');
        ctx.fill();
        ctx.beginPath();
        ctx.arc(hx - rH * e * 0.32, hy - rH * e * 0.34, rH * e * 0.3, 0, Math.PI * 2);
        ctx.fillStyle = lighten(elCol(c, 'H'), 0.5);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
  // carbons (and the letter token, where a non-carbon is written)
  for (let i = 0; i < sk.pts.length; i++) {
    const p = pop(0.1 + i * 0.07, 0.32);
    if (p <= 0) continue;
    const e = outBack(p);
    const [x, y] = pts[i];
    if (sk.letter === i) {
      ctx.globalAlpha = Math.min(1, p * 1.6);
      drawLetterToken(ctx, c, x, y, e, o.letterCol);
      ctx.globalAlpha = 1;
      continue;
    }
    drawCarbon(ctx, c, x, y, rC * e, { col: o.col ?? elCol(c, 'C'), flat: o.flat ?? 0, verts: o.verts?.[i], face: o.face });
    if (o.hot === i) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, p * 1.6);
      ctx.beginPath();
      ctx.arc(x, y, rC * e + 7, 0, Math.PI * 2);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
  return pts;
}

/**
 * A tick or a cross, drawn rather than typed: the course font has no glyph for
 * U+2713, and a missing glyph is a tofu box on screen.
 */
export function drawMark(ctx, c, x, y, r, ok) {
  const col = ok ? c.good : c.bad;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = Math.max(2.5, r * 0.22);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.44, y + r * 0.02);
    ctx.lineTo(x - r * 0.12, y + r * 0.36);
    ctx.lineTo(x + r * 0.46, y - r * 0.36);
  } else {
    ctx.moveTo(x - r * 0.36, y - r * 0.36);
    ctx.lineTo(x + r * 0.36, y + r * 0.36);
    ctx.moveTo(x + r * 0.36, y - r * 0.36);
    ctx.lineTo(x - r * 0.36, y + r * 0.36);
  }
  ctx.stroke();
  ctx.restore();
  return r;
}

/** The token a chemist writes where the atom is not carbon. */
export function drawLetterToken(ctx, c, x, y, s = 1, col) {
  const w = 34 * s, h = 36 * s;
  rr(ctx, x - w / 2, y - h / 2 + 3, w, h, 6);
  ctx.fillStyle = darken(col ?? c.warning, 0.35);
  ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, 6);
  ctx.fillStyle = col ?? c.warning;
  ctx.fill();
  ctx.fillStyle = c.bgDeep;
  ctx.font = font(c, 800, Math.round(23 * s));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', x, y + 1);
}

// -- the spotting game -----------------------------------------------------------

/** Seconds a reveal takes for a drawing with nH hydrogens. */
export function revealDur(nH) {
  return 0.42 + 0.05 * Math.max(0, nH - 1) + 0.3;
}

/**
 * Ten drawings, one at a time: guess the carbons and the hydrogens, commit,
 * watch the model fill in, go on. `marks[i]` is null until that drawing is
 * committed, then true for a right count.
 */
export class Spotter {
  constructor(set = SKELETONS) {
    this.set = set;
    this.reset();
  }

  reset() {
    this.i = 0;
    this.marks = new Array(this.set.length).fill(null);
    this.logs = new Array(this.set.length).fill(null);   // what the learner said, per drawing
    this.guessC = 0;
    this.guessH = 0;
    this.revealed = false;
    this.score = 0;
    this.done = false;
    this._t = -1;
    this._dur = 0;
  }

  get sk() { return this.set[this.i]; }

  get answer() { return { c: cCount(this.sk), h: hCount(this.sk, 4) }; }

  get right() {
    const a = this.answer;
    return this.guessC === a.c && this.guessH === a.h;
  }

  commit() {
    if (this.revealed || this.done) return false;
    this.revealed = true;
    this._dur = revealDur(this.answer.h);
    this._t = 0;
    this.marks[this.i] = this.right;
    this.logs[this.i] = { c: this.guessC, h: this.guessH };
    if (this.right) this.score += 1;
    return true;
  }

  /** 'next' while there is another drawing, 'end' on the last. */
  next() {
    if (!this.revealed || this.done) return false;
    this.i += 1;
    if (this.i >= this.set.length) {
      this.done = true;
      return 'end';
    }
    this.revealed = false;
    this.guessC = 0;
    this.guessH = 0;
    this._t = -1;
    return 'next';
  }

  step(d) {
    if (this._t < 0) return;
    this._t += d;
    if (this._t > this._dur) this._t = -1;
  }

  get busy() { return this._t >= 0; }

  /** Seconds since the reveal began, or -1 once it has finished. */
  get revealT() { return this._t; }

  /** How far off a wrong count was, without handing over the answer. */
  missText() {
    const a = this.answer;
    const part = (n, sym) => (n === 0 ? '' : `${Math.abs(n)} ${n > 0 ? 'over' : 'short'} on ${sym}`);
    return [part(this.guessC - a.c, 'C'), part(this.guessH - a.h, 'H')].filter(Boolean).join(', ') || 'wrong';
  }
}

// -- the three-bond world (the what-if) --------------------------------------------

const vAdd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vSub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vMul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const vLen = (a) => Math.hypot(a[0], a[1], a[2]);
const vNrm = (a) => { const l = vLen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const vCross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vLerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// Real numbers: an alkane's C-C-C angle is 112 degrees, so the carbons of an
// all-trans chain alternate above and below the page as well as up and down;
// with three bonds every angle is 120 degrees and every carbon lies in one
// plane, so the same chain is flat.
// The camera: the page is seen face on, but from a little above, so a carbon
// in front of the page sits lower and bigger and casts a shadow up behind it.
const KY = 0.78, KZ = 1.7;
const SP3 = { dx: 0.828, dy: 0.19, dz: 0.206 };
const SP2 = { dx: 0.866, dy: 0.25, dz: 0 };

function chainPts(n, g) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const s = i % 2 ? 1 : -1;
    out.push([i * g.dx, s * g.dy, s * g.dz]);
  }
  return out;
}

/** Any unit vector perpendicular to u. */
function perp(u) {
  const a = Math.abs(u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  return vNrm(vCross(u, a));
}

/**
 * The free bond directions of one carbon: valency 4 gives two (or three at a
 * chain end), valency 3 gives one (or two). Each carries the alpha it should be
 * drawn at, so the chain can be morphed between the two worlds and the extra
 * hydrogens slide together and fade instead of jumping.
 */
function restDirs(u1, u2, flat) {
  const out = [];
  if (u2) {
    const s = vNrm(vMul(vAdd(u1, u2), -1));
    const m = vNrm(vCross(u1, u2));
    const base = vMul(vAdd(u1, u2), -0.5);  // the far side of a regular tetrahedron
    const b = 0.8165;                       // sqrt(2/3), the same tetrahedron's half-width
    for (const sgn of [1, -1]) {
      const r = vNrm(vAdd(base, vMul(m, sgn * b)));
      out.push({ d: vNrm(vLerp(r, s, flat)), f: sgn > 0 ? 1 : 1 - flat });
    }
    return out;
  }
  const e1 = perp(u1);
  const e2 = vCross(u1, e1);
  const v3 = [];
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI * 2) / 3;
    v3.push(vNrm(vAdd(vMul(u1, -1 / 3), vMul(vAdd(vMul(e1, Math.cos(a)), vMul(e2, Math.sin(a))), 0.9428))));
  }
  // Three bonds in one plane: the two free slots lie 120 degrees either side of
  // the bond, in the page.
  const w = [vNrm([-0.5 * u1[0] + 0.866 * u1[1], -0.5 * u1[1] - 0.866 * u1[0], 0]),
             vNrm([-0.5 * u1[0] - 0.866 * u1[1], -0.5 * u1[1] + 0.866 * u1[0], 0])];
  const mid = vMul(vAdd(w[0], w[1]), 0.5);
  out.push({ d: vNrm(vLerp(v3[0], mid, flat)), f: 1 - flat });
  out.push({ d: vNrm(vLerp(v3[1], w[0], flat)), f: 1 });
  out.push({ d: vNrm(vLerp(v3[2], w[1], flat)), f: 1 });
  return out;
}

/**
 * A six-carbon chain that warps between our world (four bonds, a 3D zigzag)
 * and Kabir's (three bonds, every carbon a flat triangle, the whole chain in
 * one plane). flat runs 0 to 1; goal is the world the dial has selected.
 */
export class FlatChain {
  constructor(n = 6) {
    this.n = n;
    this.flat = 0;
    this.goal = 0;
    this.p4 = chainPts(n, SP3);
    this.p3 = chainPts(n, SP2);
    this.morphS = 0.9;
  }

  set(on) { this.goal = on ? 1 : 0; }

  step(d) {
    const k = d / this.morphS;
    if (this.flat < this.goal) this.flat = Math.min(this.goal, this.flat + k);
    else if (this.flat > this.goal) this.flat = Math.max(this.goal, this.flat - k);
  }

  get busy() { return Math.abs(this.goal - this.flat) > 1e-4; }

  /** The world the learner has dialled (the reading snaps; the shape morphs). */
  get valency() { return this.goal ? 3 : 4; }

  /** Chain bonds spent on carbon i: 1 at a chain end, 2 in the middle. */
  bondsAt(i) { return i === 0 || i === this.n - 1 ? 1 : 2; }

  count() {
    let h = 0;
    for (let i = 0; i < this.n; i++) h += this.valency - this.bondsAt(i);
    return h;
  }

  /** The carbon positions, morphed. */
  pos() {
    return this.p4.map((p, i) => vLerp(p, this.p3[i], this.flat));
  }

  /**
   * Draw the chain. s is pixels per bond length; the camera looks at the page
   * from slightly above, so a carbon in front of the page sits lower and
   * bigger and casts a small shadow up on the page behind it.
   */
  draw(ctx, c, o) {
    const { x: cx, y: cy, s = 44 } = o;
    const P = this.pos();
    const at = (p) => [cx + p[0] * s, cy - p[1] * s * KY + p[2] * s * KZ];
    const depth = (p) => 1 + 0.42 * (p[2] / SP3.dz);
    const f = this.flat;
    // the surface the chain lies on, once every carbon has gone flat
    if (f > 0.02) {
      const flat0 = P.map((p) => [cx + p[0] * s, cy - p[1] * s * KY]);
      const x0 = Math.min(...flat0.map((q) => q[0])) - 26;
      const x1 = Math.max(...flat0.map((q) => q[0])) + 26;
      const y0 = Math.max(...flat0.map((q) => q[1])) + 6;
      const y1 = y0 + 46;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x0 + 18, y0);
      ctx.lineTo(x1 - 18, y0);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x0, y1);
      ctx.closePath();
      ctx.fillStyle = alpha(c.accent, 0.15 * f);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x0 + 18, y0);
      ctx.lineTo(x1 - 18, y0);
      ctx.strokeStyle = alpha(c.accent, 0.6 * f);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
    // shadows on the page: the depth cue that dies away as the chain flattens
    if (f < 0.98) {
      ctx.save();
      for (const p of P) {
        const a = [cx + p[0] * s, cy - p[1] * s * KY];
        const b = at(p);
        ctx.globalAlpha = (1 - f) * 0.75;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.strokeStyle = alpha(c.label, 0.55);
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(a[0], a[1], 12, 0, Math.PI * 2);
        ctx.strokeStyle = alpha(c.label, 0.35);
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }
    // bonds
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < this.n - 1; i++) {
      const A = at(P[i]), B = at(P[i + 1]);
      ctx.beginPath();
      ctx.moveTo(A[0], A[1]);
      ctx.lineTo(B[0], B[1]);
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    // hydrogens, then carbons
    const hcol = elCol(c, 'H');
    for (let i = 0; i < this.n; i++) {
      const dirs = this._dirsAt(P, i);
      const k = depth(P[i]);
      for (const { d, f } of dirs) {
        if (f <= 0.02) continue;
        const ang = Math.atan2(-d[1] * KY + d[2] * KZ, d[0]);
        const hx = at(P[i])[0] + Math.cos(ang) * 32 * k;
        const hy = at(P[i])[1] + Math.sin(ang) * 32 * k;
        ctx.save();
        ctx.globalAlpha = f;
        ctx.beginPath();
        ctx.moveTo(at(P[i])[0], at(P[i])[1]);
        ctx.lineTo(hx, hy);
        ctx.strokeStyle = alpha(c.label, 0.6);
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(hx, hy + 2.5, 8 * k, 0, Math.PI * 2);
        ctx.fillStyle = darken(hcol, 0.35);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(hx, hy, 8 * k, 0, Math.PI * 2);
        ctx.fillStyle = hcol;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(hx - 2.6 * k, hy - 2.8 * k, 2.4 * k, 0, Math.PI * 2);
        ctx.fillStyle = lighten(hcol, 0.5);
        ctx.fill();
        ctx.restore();
      }
    }
    for (let i = 0; i < this.n; i++) {
      const [x, y] = at(P[i]);
      const d = depth(P[i]);
      const verts = this._vertsAt(P, i);
      drawCarbon(ctx, c, x, y, 14 * d, {
        col: mix(elCol(c, 'C'), f > 0.5 ? c.accent : c.waste, 0.35 * f),
        flat: f,
        verts,
      });
    }
    ctx.restore();
    return { P, at, depth };
  }

  /** Bond directions into and out of carbon i, morphed. */
  _dirsAt(P, i) {
    const u = [];
    if (i > 0) u.push(vNrm(vSub(P[i - 1], P[i])));
    if (i < this.n - 1) u.push(vNrm(vSub(P[i + 1], P[i])));
    return restDirs(u[0] ?? [1, 0, 0], u.length > 1 ? u[1] : null, this.flat);
  }

  /** The screen angles of the three bonds, for the flat carbon's triangle. */
  _vertsAt(P, i) {
    const u = [];
    if (i > 0) u.push(vNrm(vSub(P[i - 1], P[i])));
    if (i < this.n - 1) u.push(vNrm(vSub(P[i + 1], P[i])));
    const u1 = u[0] ?? [1, 0, 0];
    const u2 = u.length > 1 ? u[1] : null;
    const dirs = u2
      ? [u1, u2, vMul(vNrm(vAdd(u1, u2)), -1)]
      : [u1, ...restDirs(u1, null, 1).filter((r) => r.f > 0.5).map((r) => r.d)];
    return dirs.map((d) => Math.atan2(-d[1] * KY + d[2] * KZ, d[0]));
  }
}

/**
 * The shorthand a chemist would write for the chain, in both worlds: our zigzag
 * reads as 3D, and Kabir's reads as a flat chain lying in the page.
 */
export function drawWallSketch(ctx, c, chain, o) {
  const { x, y, w = 300 } = o;
  const f = chain.flat;
  const pts = [];
  for (let i = 0; i < chain.n; i++) {
    const a = i * (w / (chain.n - 1 + 0.4));
    const dip = (i % 2 ? -1 : 1) * (chain.n > 2 ? 17 : 0);
    pts.push([x + a, y + dip * (1 - 0.25 * f) + 0]);
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = c.label;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) (i ? ctx.lineTo(pts[i][0], pts[i][1]) : ctx.moveTo(pts[i][0], pts[i][1]));
  ctx.stroke();
  if (f > 0.05) {
    const y0 = Math.min(...pts.map((p) => p[1])) - 8;
    const y1 = Math.max(...pts.map((p) => p[1])) + 8;
    ctx.globalAlpha = f;
    ctx.beginPath();
    ctx.moveTo(pts[0][0] - 14, y0);
    ctx.lineTo(pts[pts.length - 1][0] + 14, y0 - 6);
    ctx.lineTo(pts[pts.length - 1][0] + 14, y1 - 6);
    ctx.lineTo(pts[0][0] - 14, y1);
    ctx.closePath();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  return pts;
}
