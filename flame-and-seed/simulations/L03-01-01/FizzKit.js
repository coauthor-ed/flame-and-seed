/**
 * FizzKit - the bench for L03-01-01, "a reaction is a re-gripping". Three things
 * live here and every scene in the folder uses them:
 *
 *   1. the real bottle on Ajji's balance (Bottle): a real-sized bottle or beaker,
 *      a liquid, a fizz, and a reading that only moves when gas is allowed to
 *      leave;
 *   2. the cut-away (ReGrip): the same event magnified a hundred million times,
 *      where atoms let go of some shared pairs and take others, drawn as balls
 *      with the shared pair as two dots on a rope;
 *   3. the five signs a reaction shows (SIGN_STRIP), each with a small drawing
 *      that runs.
 *
 * Not a scene: no class here extends StoryScene. Colours come from StoryKit and
 * TugKit only; nothing here invents a colour.
 *
 * The masses are real and are the same in all three scenes: an empty bottle
 * 180.0 g, 250.0 g of juice, 5.0 g of baking soda (0.059 mol NaHCO3), so the
 * run makes 2.6 g of carbon dioxide - the mass Lavoisier's balance finds when
 * the stopper comes off. The nail weighs 5.0 g in 200.0 g of copper sulphate;
 * 0.020 mol of Cu2+ takes 1.1 g of iron off the nail and leaves 1.3 g of copper
 * on it, so the nail ends 0.2 g heavier and the beaker 0.2 g lighter.
 */
import {
  W, H, mix, darken, lighten, alpha, font, rr, ellipse, pill, popAt, outBack,
  mulberry32, drawWall, drawShelf, drawCard, drawStink, leader,
} from '../shared/StoryKit.js';
import { atomCol, atomR } from '../shared/TugKit.js';
import { grams, drawBalance } from '../shared/LabKit.js';

// -- The bench numbers --------------------------------------------------------

export const BOTTLE_G = 180.0;      // the empty bottle
export const JUICE_G = 250.0;       // nimbu or vinegar
export const SODA_G = 5.0;          // baking soda, NaHCO3
export const CO2_G = 2.6;           // what the run makes
export const SEALED_G = BOTTLE_G + JUICE_G + SODA_G;      // 435.0
export const OPENED_G = SEALED_G - CO2_G;                // 432.4
export const SUGAR_G = 10.0;        // the spoon of sugar in beat 3
export const NAIL_G = 5.0;          // the iron nail
export const BEAKER_G = 200.0;      // copper sulphate solution
export const NAIL_GAIN = 0.2;       // +1.3 g of copper, -1.1 g of iron

/** How the four mixes behave in the real bottle. */
export const MIXES = {
  nimbu:   { id: 'nimbu', label: 'nimbu + soda',           vessel: 'bottle', liquid: 'nimbu',   fizz: 1.00, sealed: 2.6 },
  vinegar: { id: 'vinegar', label: 'vinegar + soda',        vessel: 'bottle', liquid: 'vinegar', fizz: 0.85, sealed: 2.4 },
  nail:    { id: 'nail', label: 'nail + copper sulphate',  vessel: 'beaker', liquid: 'cusO4',   fizz: 0.00, sealed: 0.0 },
  sugar:   { id: 'sugar', label: 'sugar + water',          vessel: 'beaker', liquid: 'water',   fizz: 0.00, sealed: 0.0 },
};
export const MIX_KEYS = ['nimbu', 'vinegar', 'nail', 'sugar'];

/** Liquid colours, from the closed palette only. */
export function liquidCol(c, kind) {
  if (kind === 'nimbu') return mix(c.s2, c.bgSurface, 0.28);
  if (kind === 'vinegar') return mix(c.s2, c.bgSurface, 0.46);
  if (kind === 'cusO4') return mix(c.s1, c.bgSurface, 0.18);
  if (kind === 'brine') return mix(c.water, c.bgSurface, 0.3);
  return mix(c.water, c.bgSurface, 0.48);
}

// -- Molecules in the cut-away -----------------------------------------------
// atoms: { s: symbol, x, y } relative to the panel centre; bonds: { a, b, n }.
// A bond with a w: [from, to] window is a reactant bond that lets go (or a
// product bond that forms) as the re-grip runs; a bond with no w never breaks.

const RING = 46;   // the glucose ring radius in the cut-away

/** Glucose as a ring of five carbons and one oxygen, heavy atoms only. */
export const SUGAR = (() => {
  const atoms = [];
  const bonds = [];
  const at = (rad, k) => ({ x: Math.cos((k / 6) * Math.PI * 2 - Math.PI / 2) * rad, y: Math.sin((k / 6) * Math.PI * 2 - Math.PI / 2) * rad });
  for (let k = 0; k < 6; k++) atoms.push({ s: k === 5 ? 'O' : 'C', ...at(RING, k) });
  for (let k = 0; k < 6; k++) bonds.push({ a: k, b: (k + 1) % 6, n: 1 });
  // Four hydroxyl oxygens on C0..C3, and the CH2-OH arm on C4. The arms stand
  // well clear of the ring: two symbols on top of each other is unreadable.
  for (let k = 0; k < 4; k++) {
    const p = at(RING + 34, k);
    atoms.push({ s: 'O', x: p.x, y: p.y });
    bonds.push({ a: k, b: 6 + k, n: 1 });
  }
  const arm = at(RING + 32, 4.5);
  atoms.push({ s: 'C', x: arm.x, y: arm.y });
  bonds.push({ a: 4, b: 10, n: 1 });
  const ox = at(RING + 60, 4.5);
  atoms.push({ s: 'O', x: ox.x, y: ox.y });
  bonds.push({ a: 10, b: 11, n: 1 });
  return { atoms, bonds };
})();

/**
 * The four cut-aways. react and prod share one atom order: atom i is the same
 * atom in both, only its place and its partners change. That is the whole
 * lesson, so the model never re-creates an atom.
 */
export const CUTFADE = {
  // nimbu + soda: a bicarbonate group takes a hydrogen off the acid, and the
  // pieces it drops become water and carbon dioxide.
  nimbu: {
    react: {
      atoms: [
        { s: 'C', x: -62, y: 4 }, { s: 'O', x: 24, y: -56 }, { s: 'O', x: 24, y: 64 },
        { s: 'O', x: -146, y: 58 }, { s: 'H', x: 74, y: 50 }, { s: 'H', x: 30, y: 158 },
      ],
      bonds: [{ a: 0, b: 1, n: 2 }, { a: 0, b: 2, n: 1 }, { a: 0, b: 3, n: 1 }, { a: 2, b: 4, n: 1 }],
    },
    prod: {
      // The same six atoms, re-gripped: 0, 1 and 3 are the carbon dioxide that
      // leaves, 2, 4 and 5 are the water that stays. Nothing is created.
      atoms: [
        { s: 'C', x: 0, y: -70, go: 0.16, gas: true }, { s: 'O', x: 92, y: -70, go: 0.10, gas: true },
        { s: 'O', x: -44, y: 70, go: 0.34 }, { s: 'O', x: -100, y: -70, go: 0.16, gas: true },
        { s: 'H', x: 20, y: 132, go: 0.30 }, { s: 'H', x: -110, y: 132, go: 0.38 },
      ],
      bonds: [
        { a: 0, b: 1, n: 2 }, { a: 0, b: 3, n: 2, w: [0.54, 0.86] },
        { a: 0, b: 2, n: 1, w: [0.18, 0.48] }, { a: 2, b: 4, n: 1 },
        { a: 2, b: 5, n: 1, w: [0.58, 0.9] },
      ],
    },
    tally: '6 atoms, both sides',
    tallyShort: '6 atoms, both sides',
    tags: [
      { i: 0, text: 'from the soda', dy: -1, dx: -0.5, until: 0.58 },
      { i: 5, text: 'from the acid', dx: 1.5, dy: 0.05, until: 0.58 },
    ],
  },
  // vinegar + soda: the same re-gripping, with the hydrogen coming off a
  // different acid. The slide says so: it is the acid's hydrogen that matters.
  vinegar: {
    react: {
      atoms: [
        { s: 'C', x: -62, y: 4 }, { s: 'O', x: 24, y: -56 }, { s: 'O', x: 24, y: 64 },
        { s: 'O', x: -146, y: 58 }, { s: 'H', x: 74, y: 50 }, { s: 'H', x: 30, y: 158 },
      ],
      bonds: [{ a: 0, b: 1, n: 2 }, { a: 0, b: 2, n: 1 }, { a: 0, b: 3, n: 1 }, { a: 2, b: 4, n: 1 }],
    },
    prod: {
      // The same six atoms, re-gripped: 0, 1 and 3 are the carbon dioxide that
      // leaves, 2, 4 and 5 are the water that stays. Nothing is created.
      atoms: [
        { s: 'C', x: 0, y: -70, go: 0.16, gas: true }, { s: 'O', x: 92, y: -70, go: 0.10, gas: true },
        { s: 'O', x: -44, y: 70, go: 0.34 }, { s: 'O', x: -100, y: -70, go: 0.16, gas: true },
        { s: 'H', x: 20, y: 132, go: 0.30 }, { s: 'H', x: -110, y: 132, go: 0.38 },
      ],
      bonds: [
        { a: 0, b: 1, n: 2 }, { a: 0, b: 3, n: 2, w: [0.54, 0.86] },
        { a: 0, b: 2, n: 1, w: [0.18, 0.48] }, { a: 2, b: 4, n: 1 },
        { a: 2, b: 5, n: 1, w: [0.58, 0.9] },
      ],
    },
    tally: '6 atoms, both sides',
    tallyShort: '6 atoms, both sides',
    tags: [
      { i: 0, text: 'from the soda', dy: -1, dx: -0.5, until: 0.58 },
      { i: 5, text: 'from the acid', dx: 1.5, dy: 0.05, until: 0.58 },
    ],
  },
  // The nail: no pairs to break, only atoms changing partners - iron off the
  // nail into the liquid, copper out of the liquid onto the nail.
  nail: {
    react: {
      atoms: [
        { s: 'Fe', x: -58, y: -4, nail: true }, { s: 'Fe', x: -14, y: 8, nail: true },
        { s: 'Fe', x: 30, y: -4, nail: true }, { s: 'Cu', x: 96, y: 74 },
        { s: 'Cu', x: 128, y: 12 },
      ],
      bonds: [],
    },
    prod: {
      atoms: [
        { s: 'Fe', x: 88, y: 96, go: 0.2 }, { s: 'Fe', x: 128, y: 30, go: 0.24 },
        { s: 'Fe', x: 110, y: -44, go: 0.3 }, { s: 'Cu', x: -58, y: -6, go: 0.18, nail: true },
        { s: 'Cu', x: -10, y: 4, go: 0.22, nail: true },
      ],
      bonds: [],
    },
    tally: '5 atoms, both sides',
    tallyShort: '5 atoms, both sides',
    // The nail stands on the left, the solution fills the right, and neither
    // moves: what changes is only which atoms are standing where.
    zones: [
      { kind: 'nail', x: -18, y: 2, w: 116, h: 68, label: 'the nail' },
      { kind: 'liquid', x: 104, y: 26, w: 96, h: 162, label: 'the solution' },
    ],
  },
  // Sugar in water: nothing lets go. The molecules drift apart and every bond
  // stays exactly where it was. This is the one that is NOT a reaction.
  sugar: {
    react: { atoms: sugarPair(0), bonds: sugarBonds(0) },
    prod: { atoms: sugarPair(1), bonds: sugarBonds(1) },
    tally: '24 heavy atoms, all still gripped',
    tallyShort: '24 atoms, all gripped',
    small: 0.6,        // 24 balls: drawn smaller so the ropes between them read
    tags: [
      { i: 2, text: 'sugar', dx: 2.2, dy: 0.2, until: 1.2 },
    ],
  },
};

/** The two glucose rings, side by side (which 0: close, 1: drifted apart). */
function sugarPair(which) {
  const a = SUGAR.atoms.map((p) => ({ ...p }));
  const b = SUGAR.atoms.map((p) => ({ ...p }));
  const A = which === 0 ? { x: -80, y: -8 } : { x: -124, y: 4 };
  const B = which === 0 ? { x: 80, y: 8 } : { x: 124, y: -4 };
  for (const p of a) { p.x += A.x; p.y += A.y; }
  // The second ring is turned half a circle, so the two CH2-OH arms point
  // outwards and the rings can never overlap each other.
  for (const p of b) { p.x = B.x - p.x; p.y = B.y - p.y; }
  return a.concat(b);
}

function sugarBonds(which) {
  return SUGAR.bonds.map((bd) => ({ a: bd.a + (which ? SUGAR.atoms.length : 0), b: bd.b + (which ? SUGAR.atoms.length : 0), n: bd.n }));
}

// -- Atoms as balls, bonds as shared pairs -----------------------------------

const EXTRA = {
  Fe: { col: (c) => mix(c.labelMuted, c.bgSurface, 0.2), r: 15 },
  Cu: { col: (c) => c.flame, r: 15 },
};
const SMALL = { H: 10, C: 14, O: 14 };

export function ballCol(c, s) { return EXTRA[s] ? EXTRA[s].col(c) : atomCol(c, s); }
export function ballR(s, k = 1) { return (EXTRA[s] ? EXTRA[s].r : (SMALL[s] ?? 13)) * k; }

/**
 * One atom as a ball: cushion shade, flat fill, highlight, and the symbol on a
 * plate of its own colour. o: { face, mood, k, alpha: 0..1 }
 */
export function drawBall(ctx, c, sym, x, y, r, t, o = {}) {
  const col = ballCol(c, sym);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= Math.max(0, Math.min(1, o.alpha));
  ctx.beginPath();
  ctx.arc(x, y + r * 0.2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  // A ball too small to hold a letter gets none: a letter wider than its own
  // ball is noise, and two of them side by side is unreadable. Thumbnails of
  // the cut-aways (beat 5) are made of these, and they read as molecules.
  if (r >= 6) {
    const fp = Math.max(11, Math.round(r * 1.25));
    const pw = Math.max(21, fp * 1.4);
    const ph = fp * 1.8;
    rr(ctx, x - pw / 2, y - ph / 2, pw, ph, Math.min(pw, ph) / 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = darken(col, 0.9);
    ctx.font = font(c, 800, fp, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sym, x, y);
  }
  ctx.restore();
}

/** A shared pair between two balls: a rope with the two electrons on it. */
export function drawPair(ctx, c, A, B, n, a) {
  const len = Math.hypot(B.x - A.x, B.y - A.y) || 1;
  const ux = (B.x - A.x) / len, uy = (B.y - A.y) / len;
  const nx = -uy, ny = ux;
  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, a));
  for (let p = 0; p < n; p++) {
    const off = (p - (n - 1) / 2) * 9;
    const ax = A.x + nx * off, ay = A.y + ny * off, bx = B.x + nx * off, by = B.y + ny * off;
    ctx.strokeStyle = darken(c.wood, 0.3);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(mx + ux * s * 5, my + uy * s * 5, 4, 0, Math.PI * 2);
      ctx.fillStyle = c.warning;
      ctx.fill();
    }
  }
  ctx.restore();
}

// -- The cut-away model ---------------------------------------------------------

export const REGIP_S = 4.6;      // one re-gripping, start to rest
const clamp01 = (v) => Math.max(0, Math.min(1, v));
/** A window [from, to] of the run, as a 0..1 alpha. */
function win(w, p) {
  if (!w) return 1;
  return clamp01((p - w[0]) / Math.max(0.001, w[1] - w[0]));
}

/** How much room a mix's atoms need, so the panel can be any size. */
export function extent(mix) {
  const g = CUTFADE[mix];
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const set of [g.react, g.prod]) for (const a of set.atoms) {
    x0 = Math.min(x0, a.x); x1 = Math.max(x1, a.x);
    y0 = Math.min(y0, a.y); y1 = Math.max(y1, a.y);
  }
  for (const z of g.zones ?? []) {
    x0 = Math.min(x0, z.x - z.w / 2); x1 = Math.max(x1, z.x + z.w / 2);
    y0 = Math.min(y0, z.y - z.h / 2); y1 = Math.max(y1, z.y + z.h / 2);
  }
  return { w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, s: g.small ?? 1 };
}

/**
 * The magnified cut-away. `run()` starts a re-gripping for a given mix; `p` is
 * 0 before it and 1 when the atoms have taken their new grips. Atoms are never
 * created or destroyed: index i is the same atom at p = 0 and at p = 1.
 */
export class ReGrip {
  constructor(mix = 'nimbu') {
    this.mix = mix;
    this.p = 0;
    this.t = 0;
    this.running = false;
  }

  setMix(mix) { this.mix = mix; this.p = 0; this.t = 0; this.running = false; }

  /** True when the gas can actually get out: it fades out of the panel. */
  set escapes(v) { this._esc = v; }
  get escapes() { return this._esc !== false; }

  run() { this.p = 0; this.t = 0; this.running = true; }

  /** The one thing that ends: 'done'. Returns 'done' on the frame it lands. */
  step(d) {
    if (!this.running) return null;
    this.t += d;
    this.p = clamp01(this.t / REGIP_S);
    if (this.p >= 1) { this.running = false; return 'done'; }
    return null;
  }

  /** Where atom i is now, in panel coordinates. */
  place(i, cx, cy, k) {
    const g = CUTFADE[this.mix];
    const A = g.react.atoms[i], B = g.prod.atoms[i];
    const go = B.go ?? 0.08;
    const u = outBack(clamp01((this.p - go) / (1 - go)));
    const x = cx + (A.x + (B.x - A.x) * u) * k;
    const y = cy + (A.y + (B.y - A.y) * u) * k;
    const fade = B.gas && this.escapes ? clamp01(1 - (this.p - 0.88) / 0.12) : 1;
    return { x, y, alpha: fade };
  }

  /** Every bond of the run, with the alpha it has right now. */
  bonds() {
    const g = CUTFADE[this.mix];
    const out = [];
    const seen = new Set();
    const key = (bd) => `${Math.min(bd.a, bd.b)}-${Math.max(bd.a, bd.b)}-${bd.n}`;
    // A bond both sides share is one bond: the reactant list is walked first, so
    // a pair that survives the re-grip is only ever drawn once, the whole time.
    g.react.bonds.forEach((bd) => {
      seen.add(key(bd));
      out.push({ a: bd.a, b: bd.b, n: bd.n, p0: (bd.w ? 1 - win(bd.w, this.p) : 1) * this._alive(bd) });
    });
    g.prod.bonds.forEach((bd) => {
      if (seen.has(key(bd))) return;
      seen.add(key(bd));
      out.push({ a: bd.a, b: bd.b, n: bd.n, p0: (bd.w ? win(bd.w, this.p) : 1) * this._alive(bd) });
    });
    return out;
  }

  /** How much of this bond's own pair of atoms is still on show. */
  _alive(bd) {
    return Math.min(this.place(bd.a, 0, 0, 1).alpha, this.place(bd.b, 0, 0, 1).alpha);
  }

  tally(short) { return short ? (CUTFADE[this.mix].tallyShort ?? CUTFADE[this.mix].tally) : CUTFADE[this.mix].tally; }

  /** The room the atoms are in: a nail, a liquid, nothing. Drawn behind them. */
  zones() { return CUTFADE[this.mix].zones ?? []; }

  /**
   * The callouts, each tied to one atom so it travels with it. `until` is the
   * progress past which the tag steps out of the way.
   */
  tags() {
    const g = CUTFADE[this.mix];
    return (g.tags ?? []).map((tg) => ({ ...tg, at: tg.i >= 0 ? this.place(tg.i, 0, 0, 1) : { x: tg.x, y: tg.y, alpha: 1 } }));
  }

  /** How small this mix's balls are drawn, so crowded ones still read. */
  get small() { return CUTFADE[this.mix].small ?? 1; }

  /**
   * Paint the panel. box is { x, y, w, h } in design coordinates; the atoms are
   * laid out to fit it, so the same code serves a half-width panel and a strip.
   */
  draw(ctx, c, t, box, o = {}) {
    const e = extent(this.mix);
    const fit = Math.min(1.25, (box.w - 56) / e.w, (box.h - 96) / e.h);
    const k = (o.k ?? 1) * fit;
    const cx = box.x + box.w / 2 - e.cx * k;
    const cy = box.y + 40 + (box.h - 56) / 2 - e.cy * k;
    this._frame(ctx, c, box, o);
    this._zones(ctx, c, cx, cy, k);
    const bs = this.bonds();
    // Bonds first, so the balls sit on top of them.
    for (const b of bs) {
      if (b.p0 <= 0.01) continue;
      const A = this.place(b.a, cx, cy, k), B = this.place(b.b, cx, cy, k);
      drawPair(ctx, c, A, B, b.n, b.p0);
    }
    const n = CUTFADE[this.mix].react.atoms.length;
    for (let i = 0; i < n; i++) {
      const p = this.place(i, cx, cy, k);
      if (p.alpha <= 0.02) continue;
      const s = CUTFADE[this.mix].prod.atoms[i].s;
      drawBall(ctx, c, s, p.x, p.y, ballR(s) * k * this.small, t, { alpha: p.alpha });
    }
    if (o.tags !== false) this._tags(ctx, c, cx, cy, k, t);
    if (o.legend !== false) this._legend(ctx, c, box);
    return { cx, cy, k };
  }

  /** The places themselves: the nail the iron starts in, the liquid it ends in. */
  _zones(ctx, c, cx, cy, k) {
    for (const z of this.zones()) {
      const x = cx + z.x * k, y = cy + z.y * k, w = z.w * k, h = z.h * k;
      ctx.save();
      ctx.globalAlpha *= z.a ?? 1;
      if (z.kind === 'nail') {
        rr(ctx, x - w / 2 + 4, y - h / 2 + 5, w, h, 7);
        ctx.fillStyle = darken(mix(c.labelMuted, c.bgSurface, 0.35), 0.4);
        ctx.fill();
        rr(ctx, x - w / 2, y - h / 2, w, h, 7);
        ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.35);
        ctx.fill();
        ctx.fillStyle = lighten(mix(c.labelMuted, c.bgSurface, 0.35), 0.3);
        ctx.fillRect(x - w / 2 + 6, y - h / 2 + 4, w - 12, 3);
      } else {
        rr(ctx, x - w / 2, y - h / 2, w, h, 9);
        ctx.fillStyle = mix(c.s1, c.bgSurface, 0.72);
        ctx.fill();
        ctx.strokeStyle = alpha(c.s1, 0.45);
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /** A short tag on a leader, the way every other label in the course is placed. */
  _tags(ctx, c, cx, cy, k, t) {
    for (const tg of this.tags()) {
      if (tg.at.alpha <= 0.05) continue;
      const shown = tg.until != null ? clamp01((tg.until - this.p) / 0.16) : 1;
      if (shown <= 0.02) continue;
      const ax = cx + tg.at.x * k, ay = cy + tg.at.y * k;
      const ly = ay + (tg.dy >= 0 ? 1 : -1) * 44 * k;
      const lx = ax + (tg.dx ?? 0) * 44 * k;
      ctx.save();
      ctx.globalAlpha *= shown;
      leader(ctx, lx, ly, ax, ay, alpha(c.label, 0.6));
      pill(ctx, c, tg.text, lx, ly, { bg: tg.bg ?? c.labelMuted, size: 14, ...(popAt(this.p, 0.06) || {}) });
      ctx.restore();
    }
  }

  /**
   * The key to the rooms, along the bottom of the panel: one chip per zone, each
   * with a swatch of that zone's own fill. Zones are the only thing in the
   * cut-away that does not move, so the key is what tells the two states apart.
   */
  _legend(ctx, c, box) {
    const zs = this.zones().filter((z) => z.label);
    if (!zs.length) return;
    const y = box.y + box.h - 16;
    let px = box.x + 12;
    for (const z of zs) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(px + 8, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = z.kind === 'nail' ? mix(c.labelMuted, c.bgSurface, 0.35) : mix(c.s1, c.bgSurface, 0.72);
      ctx.fill();
      ctx.strokeStyle = z.kind === 'nail' ? darken(c.labelMuted, 0.2) : alpha(c.s1, 0.6);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      px += 22;
      px += pill(ctx, c, z.label, px, y, { bg: c.labelMuted, size: 14, align: 'left' }).w + 10;
    }
  }

  /** The magnifier frame: a lens rim, so the cut-away reads as a close-up. */
  _frame(ctx, c, box, o) {
    const plate = mix(c.bgDeep, c.raised, 0.55);
    rr(ctx, box.x + 3, box.y + 6, box.w, box.h, 12);
    ctx.fillStyle = darken(plate, 0.4);
    ctx.fill();
    rr(ctx, box.x, box.y + 3, box.w, box.h, 12);
    ctx.fillStyle = darken(plate, 0.22);
    ctx.fill();
    rr(ctx, box.x, box.y, box.w, box.h, 12);
    ctx.fillStyle = plate;
    ctx.fill();
    ctx.strokeStyle = alpha(c.accent, 0.5);
    ctx.lineWidth = 3;
    ctx.stroke();
    if (o.title !== false) {
      pill(ctx, c, o.title ?? 'cut-away \u00b7 100 million \u00d7', box.x + 12, box.y + 14,
        { bg: c.accent, size: 14, align: 'left' });
    }
  }
}

// -- The real bottle on the balance ---------------------------------------------

const BUBBLE_R = [3, 4.5, 6];

/**
 * The real-sized vessel on Ajji's balance. `run()` pours the second thing in and
 * the reaction plays: bubbles rise, foam builds, and the reading only moves if
 * the stopper is off and gas is allowed to leave. `step(d)` returns the name of
 * the phase that just ended.
 */
export class Bottle {
  constructor(seed = 7) {
    this.rnd = mulberry32(seed);
    this.reset('nimbu');
  }

  reset(mix = 'nimbu', sealed = true) {
    this.mix = mix;
    this.sealed = sealed;
    this.open = 0;               // 0 sealed, 1 the stopper is off
    this.t = 0;
    this.running = false;
    this.bubbles = [];
    this.foam = 0;
    this.escaped = 0;            // grams of gas that have actually left
    this.grown = 0;              // 0..1, the copper on the nail / sugar gone
    this.grains = this.mix === 'sugar' ? 0.95 : 0;
    this.settled = 0;            // 0..1, the nail is pink and the blue has paled to green
    this._shown = -1;
  }

  get spec() { return MIXES[this.mix]; }
  get busy() { return this.running; }
  get total() {
    if (this.mix === 'sugar') return BOTTLE_G + JUICE_G + SUGAR_G;
    if (this.mix === 'nail') return NAIL_G + BEAKER_G;
    return SEALED_G;
  }
  /** What the balance reads right now. */
  get reading() {
    if (this.mix === 'sugar') return this.total;
    if (this.mix === 'nail') return this.total + NAIL_GAIN * this.grown;
    return this.total - this.escaped;
  }
  /** How much gas the run makes, grams. */
  get gasMade() { return this.spec.sealed * (this.mix === 'vinegar' ? 1 : 1); }

  run() { this.t = 0; this.running = true; this.bubbles.length = 0; }
  setSealed(sealed) { this.sealed = sealed; }
  setMix(mix) { this.reset(mix, this.sealed); }

  step(d) {
    const spec = this.spec;
    if (this.sealed) this.open = Math.max(0, this.open - d * 3);
    else this.open = Math.min(1, this.open + d * 2.6);
    if (!this.running) {
      this._drift(d);
      return null;
    }
    this.t += d;
    const R = REGIP_S + 0.6;
    // Bubbles: fizz strength decides how many, and the stopper decides where they go.
    const rate = spec.fizz * (this.mix === 'sugar' || this.mix === 'nail' ? 0 : 9);
    if (this.t < R && this.rnd() < rate * d) {
      this.bubbles.push({ x: (this.rnd() - 0.5) * 66, y: 24, r: BUBBLE_R[Math.floor(this.rnd() * 3)], v: 30 + this.rnd() * 46 });
    }
    if (this.mix === 'sugar') this.grains = Math.max(0, this.grains - d / 3.4);
    if (this.mix === 'nail') this.settled = Math.min(1, this.settled + d / 3.8);
    if (this.sealed) this.foam = Math.min(0.85, this.foam + spec.fizz * d * 0.42);
    else this.escaped = Math.min(this.gasMade, this.escaped + d * 0.62);
    if (this.t >= R) { this.running = false; return 'run'; }
    return null;
  }

  _drift(d) {
    const box = this._lastBox;
    for (const b of this.bubbles) {
      b.y -= b.v * d;
      b.x += Math.sin(this.t * 3 + b.r) * 6 * d;
      if (b.y < (box ? box.top : 0)) {
        if (this.sealed) { b.dead = true; }               // the gas has nowhere to go
        else if (b.y < (box ? box.top - 26 : -26)) b.dead = true;
      }
    }
    this.bubbles = this.bubbles.filter((b) => !b.dead);
  }

  /**
   * The vessel. box = { cx, top, w, h }: cx is the centre line, top the inside of
   * the neck, w/h the body. Returns the same box, filled in, so the caller can
   * hang chips off it.
   */
  draw(ctx, c, t, box, o = {}) {
    const g = this._lastBox = { cx: box.cx, top: box.top, w: box.w, h: box.h, bottom: box.top + box.h };
    const { cx, w, h, top, bottom } = g;
    const x0 = cx - w / 2, x1 = cx + w / 2;
    const spec = this.spec;
    const glass = c.glass;
    const liq = liquidCol(c, spec.liquid);
    const liq2 = this.mix === 'nail' ? mix(liq, c.s3, this.settled * 0.75) : liq;
    const fill = spec.vessel === 'bottle' ? 0.72 : 0.55;
    const ly = bottom - h * fill;
    const nw = w * 0.3, nh = spec.vessel === 'bottle' ? 34 : 0;

    ctx.save();
    // Cushion under the vessel.
    ellipse(ctx, cx, bottom + 7, w * 0.56, 8);
    ctx.fillStyle = darken(c.bgSurface, 0.5);
    ctx.fill();

    // Liquid.
    rr(ctx, x0 + 5, ly, w - 10, bottom - ly - 4, 7);
    ctx.fillStyle = liq2;
    ctx.fill();
    if (this.mix === 'sugar' && this.grains > 0) {
      ctx.fillStyle = darken(c.label, 0.1);
      for (let i = 0; i < 14; i++) {
        const gx = x0 + 12 + ((i * 37) % (w - 26));
        const gy = bottom - 10 - ((i * 53) % Math.max(6, (bottom - 4 - ly) * this.grains));
        ctx.beginPath();
        ctx.arc(gx, gy, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (this.mix === 'nail') {
      // A meniscus line and the iron nail hanging in the liquid.
      ctx.beginPath();
      ctx.moveTo(x0 + 6, ly + 1);
      ctx.quadraticCurveTo(cx, ly + 7, x1 - 6, ly + 1);
      ctx.strokeStyle = lighten(liq2, 0.4);
      ctx.lineWidth = 2;
      ctx.stroke();
      this._nail(ctx, c, t, cx + 4, bottom - 6, h * 0.34);
    }
    // Foam head, when the gas is trapped.
    if (this.foam > 0.01 && !this.sealed) {
      ctx.save();
      ctx.globalAlpha = this.foam;
      for (let i = 0; i < 10; i++) {
        ctx.beginPath();
        ctx.arc(x0 + 8 + i * ((w - 16) / 9), ly - 2 + Math.sin(i * 1.7 + t * 3) * 2, 5, 0, Math.PI * 2);
        ctx.fillStyle = lighten(c.label, 0.72);
        ctx.fill();
      }
      ctx.restore();
    }
    if (this.sealed && this.foam > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.foam * 0.9;
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.arc(x0 + 10 + i * ((w - 20) / 7), top + 10 + Math.sin(i * 2.1 + t * 2.4) * 2, 4, 0, Math.PI * 2);
        ctx.fillStyle = lighten(c.label, 0.6);
        ctx.fill();
      }
      ctx.restore();
    }

    // Gas in the liquid and in the neck.
    for (const b of this.bubbles) {
      ctx.beginPath();
      ctx.arc(cx + b.x, bottom - b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = alpha(lighten(c.label, 0.72), 0.85);
      ctx.fill();
    }
    // Gas leaving through the open neck.
    if (this.open > 0.05) {
      ctx.save();
      for (let i = 0; i < 7; i++) {
        const u = ((this.t * 0.7 + i / 7) % 1);
        ctx.globalAlpha = (1 - u) * this.open * 0.8;
        ctx.beginPath();
        ctx.arc(cx - 8 + Math.sin(u * 6 + i) * 16, top - 6 - u * 44, 3 + u * 3, 0, Math.PI * 2);
        ctx.fillStyle = lighten(c.label, 0.7);
        ctx.fill();
      }
      ctx.restore();
    }

    // Glass over the top.
    ctx.beginPath();
    if (spec.vessel === 'bottle') {
      ctx.moveTo(x0, bottom - 6);
      ctx.lineTo(x0, top + 16);
      ctx.quadraticCurveTo(x0, top + 2, cx - nw / 2, top + 2);
      ctx.lineTo(cx + nw / 2, top + 2);
      ctx.quadraticCurveTo(x1, top + 2, x1, top + 16);
      ctx.lineTo(x1, bottom - 6);
    } else {
      rr(ctx, x0, top + 10, w, h - 4, 9);
    }
    ctx.closePath();
    ctx.fillStyle = alpha(glass, 0.1);
    ctx.fill();
    ctx.strokeStyle = alpha(glass, 0.85);
    ctx.lineWidth = 4;
    ctx.stroke();
    // Highlight arc.
    ctx.beginPath();
    if (spec.vessel === 'bottle') ctx.moveTo(x0 + 12, bottom - 22);
    else ctx.moveTo(x0 + 11, top + 30);
    ctx.lineTo(x0 + 11, top + (spec.vessel === 'bottle' ? 44 : 34));
    ctx.strokeStyle = alpha(lighten(glass, 0.7), 0.75);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (spec.vessel === 'bottle') {
      rr(ctx, x0 - 5, bottom - 10, w + 10, 11, 5);
      ctx.fillStyle = alpha(glass, 0.9);
      ctx.fill();
      this._stopper(ctx, c, t, cx, top + 2, nw, this.open);
    } else {
      rr(ctx, x0 - 4, top + 4, w + 8, 9, 4);
      ctx.fillStyle = alpha(glass, 0.8);
      ctx.fill();
    }
    ctx.restore();
    return g;
  }

  /** The cork, lifted off and tipped aside as the bottle opens. */
  _stopper(ctx, c, t, cx, y, nw, u) {
    const x = cx + u * 44, yy = y - 4 - u * 30;
    ctx.save();
    ctx.translate(x, yy);
    ctx.rotate(u * 0.9);
    rr(ctx, -nw / 2 + 2, -4, nw - 4, 22, 6);
    ctx.fillStyle = darken(c.wood, 0.55);
    ctx.fill();
    rr(ctx, -nw / 2 + 2, -8, nw - 4, 22, 6);
    ctx.fillStyle = darken(c.wood, 0.2);
    ctx.fill();
    ctx.fillStyle = lighten(c.wood, 0.25);
    ctx.fillRect(-nw / 2 + 6, -5, nw - 16, 3);
    ctx.restore();
  }

  /** The iron nail, with copper growing on it. */
  _nail(ctx, c, t, x, y, len) {
    const steel = mix(c.labelMuted, c.bgSurface, 0.52);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.12);
    rr(ctx, -4, -len, 8, len + 12, 4);
    ctx.fillStyle = darken(steel, 0.4);
    ctx.fill();
    rr(ctx, -4, -len - 4, 8, len + 12, 4);
    ctx.fillStyle = steel;
    ctx.fill();
    if (this.settled > 0.02) {
      ctx.save();
      ctx.beginPath();
      rr(ctx, -5, -len - 5, 10, len + 14, 5);
      ctx.clip();
      for (let i = 0; i < 12; i++) {
        const u = (i * 0.37) % 1;
        if (u > this.settled) continue;
        const py = -len - 4 + u * (len + 12);
        const px = Math.sin(i * 2.7) * 6;
        ctx.beginPath();
        ctx.arc(px, py, 3 + (i % 3), 0, Math.PI * 2);
        ctx.fillStyle = c.flame;
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  /** The one thing a beat ever celebrates: the reading has landed. */
  readingChip() {
    return grams(this.reading);
  }
}

// -- The bench: wall, shelf, balance, log card ------------------------------------

/** Wall, shelf and the balance the vessel stands on. Returns the vessel box. */
export function drawRig(ctx, c, t, bottle, o = {}) {
  const { cx = 152, top = 96, w = 118, h = 168, shelfY = 300, scale = 1 } = o;
  drawWall(ctx, c);
  drawShelf(ctx, c, 12, W - 12, shelfY);
  const pop = o.pop ?? 0;
  const box = bottle.draw(ctx, c, t, { cx, top, w, h });
  drawBalance(ctx, c, cx, shelfY, bottle.reading, { s: scale, pop, flash: o.flash });
  return box;
}

/**
 * A log card: a title, then one line per reading, then a verdict chip. A row may
 * name a colour by its key ('good', 'warning'), which is resolved here, so a
 * scene never assigns a key name straight to fillStyle.
 */
const keyed = (c, v, dflt) => (typeof v === 'string' && v in c ? c[v] : (v ?? dflt));

export function drawLog(ctx, c, x, y, w, title, rows, verdict) {
  const h = 26 + 24 + rows.length * 25 + (verdict ? 40 : 8);
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, title, x + 12, y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  rows.forEach((r, i) => {
    const ry = y + 44 + i * 25;
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText(r[0], x + 14, ry);
    ctx.fillStyle = keyed(c, r[2], c.label);
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'right';
    ctx.fillText(r[1], x + w - 14, ry);
    ctx.textAlign = 'left';
  });
  if (verdict) pill(ctx, c, verdict[0], x + w / 2, y + h - 20, { bg: keyed(c, verdict[1], c.accent), size: 15 });
  return h;
}

// -- The five signs you can see ------------------------------------------------

/** Small drawing for one sign, inside a tile at (x, y) of size s. */
const SIGNS = {
  gas: { chip: 'a gas|appears', draw(g, c, x, y, s, t, k) {
    g.save();
    g.fillStyle = liquidCol(c, 'water');
    rr(g, x - 22 * s, y + 2 * s, 44 * s, 34 * s, 7);
    g.fill();
    g.strokeStyle = alpha(c.glass, 0.8);
    g.lineWidth = 3;
    g.stroke();
    for (let i = 0; i < 4; i++) {
      const u = ((t * 0.5 + i / 4) % 1);
      g.beginPath();
      g.arc(x - 14 * s + i * 10 * s, y + 32 * s - u * 30 * s, (3 + u * 3) * s, 0, Math.PI * 2);
      g.fillStyle = alpha(lighten(c.label, 0.7), 0.5 + u * 0.5);
      g.fill();
    }
    g.restore();
  } },
  colour: { chip: 'a colour|changes', draw(g, c, x, y, s, t, k) {
    g.save();
    rr(g, x - 34 * s, y - 18 * s, 68 * s, 36 * s, 8);
    g.fillStyle = mix(c.s1, c.s3, Math.min(1, k * 1.2));
    g.fill();
    g.strokeStyle = alpha(c.stroke, 0.8);
    g.lineWidth = 3;
    g.stroke();
    g.restore();
  } },
  heat: { chip: 'heat comes|out or in', draw(g, c, x, y, s, t, k) {
    g.save();
    rr(g, x - 30 * s, y + 12 * s, 60 * s, 14 * s, 7);
    g.fillStyle = mix(c.labelMuted, c.bgSurface, 0.3);
    g.fill();
    for (let i = 0; i < 3; i++) {
      g.globalAlpha = 0.45 + 0.5 * Math.abs(Math.sin(t * 2.4 + i * 1.4));
      g.beginPath();
      g.moveTo(x - 20 * s + i * 20 * s, y + 8 * s);
      g.quadraticCurveTo(x - 12 * s + i * 20 * s, y - 8 * s * k, x - 20 * s + i * 20 * s, y - 26 * s * k);
      g.quadraticCurveTo(x - 14 * s + i * 20 * s, y - 8 * s * k, x - 20 * s + i * 20 * s, y + 8 * s);
      g.fillStyle = c.flame;
      g.fill();
    }
    g.restore();
  } },
  solid: { chip: 'a solid|forms', draw(g, c, x, y, s, t, k) {
    g.save();
    rr(g, x - 28 * s, y - 4 * s, 56 * s, 30 * s, 7);
    g.fillStyle = liquidCol(c, 'water');
    g.fill();
    g.strokeStyle = alpha(c.glass, 0.8);
    g.lineWidth = 3;
    g.stroke();
    rr(g, x - 3 * s, y - 20 * s, 6 * s, 42 * s, 3);
    g.fillStyle = mix(c.labelMuted, c.bgSurface, 0.3);
    g.fill();
    const n = Math.max(0, Math.floor(k * 9));
    for (let i = 0; i < n; i++) {
      g.beginPath();
      g.arc(x - 9 * s + (i % 3) * 9 * s, y + (Math.floor(i / 3) % 2) * 9 * s, 4 * s, 0, Math.PI * 2);
      g.fillStyle = c.flame;
      g.fill();
    }
    g.restore();
  } },
  smell: { chip: 'a smell|appears', draw(g, c, x, y, s, t, k) {
    g.save();
    ellipse(g, x, y + 12 * s, 18 * s, 15 * s);
    g.fillStyle = mix(c.s2, c.bgSurface, 0.25);
    g.fill();
    drawStink(g, x, y - 4 * s, t * (0.5 + k * 0.5), c.s3, 0.6 + 0.4 * k);
    g.restore();
  } },
};
export const SIGN_KEYS = ['gas', 'colour', 'heat', 'solid', 'smell'];
export function signChip(k) { return SIGNS[k].chip; }
export function drawSign(g, c, k, x, y, s, t, prog) { SIGNS[k].draw(g, c, x, y, s, t, prog); }

/** The reaction a sign stands for, drawn small: gas, colour, heat, solid, smell. */
export const SIGN_WHERE = ['the fizz', 'the nail', 'the fizz', 'the nail', 'the fizz'];

/**
 * The cut-away switched off: the same vessel, as big as the panel allows, at
 * real size. This is the view where you can see the gas pile up under the
 * stopper, or watch it leave.
 */
export function drawBigVessel(ctx, c, t, bottle, box, o = {}) {
  const spec = bottle.spec;
  const w = Math.min(190, box.w * 0.34);
  const h = w * 1.55;
  const cx = box.x + box.w * 0.36;
  const bottom = box.y + box.h - 44;
  const g = bottle.draw(ctx, c, t, { cx, top: bottom - h - (spec.vessel === 'bottle' ? 34 : 0), w, h });
  drawBalance(ctx, c, cx, bottom, bottle.reading, { s: Math.min(1, w / 190), pop: o.pop ?? 0 });
  return g;
}
