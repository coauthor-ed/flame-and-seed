/**
 * BlendingKit - the shared model and drawing for L08-02-04, Darwin's paint:
 * ONE trait carried two ways through the same population of a thousand plants.
 *
 * The trait is a shade from light (0) to dark (1), so that "averaged" and
 * "kept whole" are both visible in a single picture:
 *   paint    - a child's shade is the average of its parents'.
 *   particle - a child takes one factor from each parent, Mendel's way. A factor
 *              is D (dark, it shows) or l (light, it hides behind a D).
 *
 * Everything in the three scenes reads these numbers, so nothing can disagree
 * with anything else. The model is pure and seeded, and every generation of it
 * is precomputed, so a run replays identically and a paused run can be read off
 * without playing it.
 *
 * Model numbers (the slides give none of these, so they are the scene's own):
 *   N = 1000 plants. GENS = 50 generations, 0.1 s each, so a run is 5 s.
 *   Start "mixed": 500 plants at shade 0 and 500 at shade 1. The particle start
 *     is the same picture: 500 plants with two light factors, 500 with two dark.
 *   Start "oneDark": 999 at shade 0 and one at shade 1. The particle start is
 *     999 light-light and one dark-dark.
 *   PAINT, mixed. Blending is linear, so the VARIANCE is exactly halved every
 *     generation. The spread (the standard deviation) therefore falls by
 *     1/sqrt(2) = 0.707 each generation - it is halved every SECOND generation,
 *     not every one: 0.50, 0.36, 0.26, 0.19, 0.14, 0.09, 0.07 ... The
 *     visible range holds at 1.00 for the first three or four generations (a
 *     light x light child is still exactly 0, a dark x dark child still exactly
 *     1) and then the extremes run out of parents: by generation 8 it is under
 *     0.2, by 20 under 0.005, and by 50 it is 0.0000001 - the whole field is
 *     one middle grey. Distinct shades do not fall steadily: they RISE first as
 *     the intermediates multiply (2, 3, 5, 9, 14, 19, 24, 28 at generation 7)
 *     and only then collapse away to 1, which they hold from generation 18.
 *   PARTICLES, mixed. Both homozygotes are made again every generation, so at
 *     least one light plant and one dark plant are always present: the range
 *     stays 1.00 and the field never holds more than two shades, for ever. The
 *     dark is dominant, so the dark share steps once, from 50% to somewhere
 *     around three quarters, in generation 1 and then holds for the rest of the
 *     run - the allele frequency itself never moves, only what is hidden in it.
 *   RARE DARK. Under blending the founder is halved by the light field every
 *     generation, so the strongest dark in the field is 2^-g: 1.00, 0.50, 0.25,
 *     0.125, 0.0625, 0.031 at generation 5 - the last rung drawHalving can draw -
 *     and under 0.01, so the trace chip calls it gone, by generation 7. The
 *     slide's "a quarter-shade in two generations" is generation 2, exactly.
 *     Under particles the factor is
 *     never thinned: a dark plant is as dark as the founder or it is not
 *     there. A single founder in a random-mating field of a thousand is a
 *     NEUTRAL allele, so it is usually lost to chance inside a dozen
 *     generations whatever world it is in - the scene does not pretend
 *     otherwise, and says so in words: the particle run ends "lost to chance",
 *     not "erased". Losing a version to arithmetic and losing it to luck are
 *     not the same failure, and the next module is about what stops the luck.
 *   The rare dark is always plant 0, so the field really does open with one
 *     dark plant in it. What is watched is not that plant but the DARKEST
 *     plant in the field, which is the founder's strongest surviving
 *     descendant and the thing the slide's "watch the dark" is about.
 *   SEED. The seed is 65, and it is chosen: with it the one dark line is still
 *     in the field at generation 50 in the particle world, so the two panels
 *     can be compared at the end. Its rare-dark readings are 1, 0.5, 0.25,
 *     0.13, 0.06, 0.03 ... in the paint world and 1, 3, 4, 6, 11, 17 ... dark
 *     plants out of a thousand in the particle world. A neutral founder in a random-mating field of
 *     a thousand is lost to drift well before that in most seeds. When the line
 *     does go, the panel says "lost to chance" rather than pretending the
 *     arithmetic did it - and it is arithmetic that did it in the paint world.
 */
import {
  W, H, rr, ellipse, pill, popAt, font, leader, mix, alpha, darken, lighten,
  drawCard, drawWall, drawShelf, drawSunbeam, mulberry32, outBack, stadium,
} from '../shared/StoryKit.js';

export { drawKabir } from '../shared/CastKit.js';

// -- The model -----------------------------------------------------------------

export const N = 1000;
export const GENS = 50;
export const GEN_S = 0.1;
export const HOLD_S = 1.5;                  // a live number is refreshed this often

export const WORLD_NAME = { paint: 'paint world', particle: 'particle world' };
export const WORLD_COL = { paint: 's8', particle: 's3' };
export const START_NAME = { mixed: 'half light, half dark', oneDark: '999 light, 1 dark' };

function paintStats(a) {
  let lo = Infinity, hi = -Infinity, s = 0;
  for (let i = 0; i < a.length; i++) {
    const v = a[i];
    if (v < lo) lo = v;
    if (v > hi) hi = v;
    s += v;
  }
  const m = s / a.length;
  let q = 0;
  for (let i = 0; i < a.length; i++) { const d = a[i] - m; q += d * d; }
  const seen = new Set();
  for (let i = 0; i < a.length; i++) seen.add(Math.round(a[i] * 100));
  return { lo, hi, range: hi - lo, spread: Math.sqrt(q / a.length), distinct: seen.size, dark: hi };
}

function particleStats(a) {
  let dark = 0, carriers = 0, light = 0;
  for (let i = 0; i < a.length; i++) {
    const d = (a[i] & 2) ? 1 : 0;
    const l = (a[i] & 1) ? 1 : 0;
    if (d) carriers++;
    if (d || l) dark++;
    else light++;
  }
  const hi = dark > 0 ? 1 : 0;
  const lo = light > 0 ? 0 : 1;
  return {
    lo, hi, range: hi - lo, spread: 0,
    distinct: lo === hi ? 1 : 2,
    dark: dark / a.length, carriers: carriers / a.length,
  };
}

function simPaint(start, seed) {
  const rnd = mulberry32(seed);
  const a0 = new Float32Array(N);
  if (start === 'mixed') for (let i = 0; i < N; i++) a0[i] = i < N / 2 ? 0 : 1;
  for (let i = N - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; const t = a0[i]; a0[i] = a0[j]; a0[j] = t; }
  if (start !== 'mixed') a0[0] = 1;          // the one dark plant is plant 0, so it can be watched
  const pops = [a0];
  const stats = [paintStats(a0)];
  let a = a0;
  for (let g = 0; g < GENS; g++) {
    const r = mulberry32(seed + g * 7919 + 131);
    const b = new Float32Array(N);
    for (let i = 0; i < N; i++) b[i] = (a[(r() * N) | 0] + a[(r() * N) | 0]) / 2;
    a = b; pops.push(b); stats.push(paintStats(b));
  }
  return { pops, stats };
}

function simParticle(start, seed) {
  const rnd = mulberry32(seed);
  const a0 = new Uint8Array(N);
  if (start === 'mixed') for (let i = 0; i < N; i++) a0[i] = i < N / 2 ? 3 : 0;
  for (let i = N - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; const t = a0[i]; a0[i] = a0[j]; a0[j] = t; }
  if (start !== 'mixed') a0[0] = 3;          // the one dark plant is plant 0, so it can be watched
  const pops = [a0];
  const stats = [particleStats(a0)];
  let a = a0;
  for (let g = 0; g < GENS; g++) {
    const r = mulberry32(seed + g * 104729 + 257);
    const b = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      const p = a[(r() * N) | 0], q = a[(r() * N) | 0];
      const pa = r() < 0.5 ? (p >> 1) : (p & 1);
      const pb = r() < 0.5 ? (q >> 1) : (q & 1);
      b[i] = (pa << 1) | pb;
    }
    a = b; pops.push(b); stats.push(particleStats(b));
  }
  return { pops, stats };
}

const simCache = new Map();

/** Every generation of one world from one start, precomputed. Cached and pure. */
export function simulate(key, start, seed = 5) {
  const k = `${key}|${start}|${seed}`;
  let v = simCache.get(k);
  if (!v) {
    v = key === 'paint' ? simPaint(start, seed) : simParticle(start, seed);
    simCache.set(k, v);
  }
  return v;
}

/**
 * One live world. `gen` is the whole-generation number the picture shows; `pt`
 * is the time inside it. `readout` is the held set of numbers the chips print -
 * it only changes every HOLD_S seconds, or the instant a run ends, so no chip
 * rewrites itself every frame.
 */
export class World {
  constructor(key, seed = 65) {
    this.key = key;
    this.seed = seed;
    this.start = 'mixed';
    this.sim = null;
    this.gen = 0;
    this.pt = 0;
    this.going = false;
    this.ran = 0;
    this.holdT = 99;
    this.readout = null;
    this.reset('mixed');
  }

  reset(start = this.start) {
    this.start = start;
    this.sim = simulate(this.key, start, this.seed);
    this.gen = 0; this.pt = 0; this.going = false; this.holdT = 99;
    this.readout = { gen: 0, ...this.sim.stats[0] };
    return this;
  }

  /** Begin a run from the start. A finished world starts over. */
  run() {
    if (this.gen >= GENS) this.reset(this.start);
    this.going = true;
    this.holdT = 99;
    this.ran += 1;
    return this;
  }

  /** Jump to the end with no animation, so a comparison is on screen even when a beat is entered directly. */
  finish() {
    this.gen = GENS; this.pt = 0; this.going = false; this.holdT = 99;
    this.readout = { gen: GENS, ...this.sim.stats[GENS] };
    return this;
  }

  get busy() { return this.going; }
  get done() { return this.gen >= GENS; }
  /** How far into the current generation the picture is, 0..1. */
  get frac() { return this.going ? Math.max(0, Math.min(1, this.pt / GEN_S)) : 0; }

  statsAt(g) { return this.sim.stats[Math.max(0, Math.min(GENS, Math.round(g)))]; }

  /**
   * The shade of plant `i` right now. Under paint a plant eases from one
   * generation's shade to the next, because that is what blending is. Under
   * particles it snaps: a factor is whole, so no plant is ever half a shade.
   */
  shadeAt(i) {
    if (this.key === 'particle') {
      const g = this.sim.pops[Math.min(GENS, this.gen)][i];
      return (g & 2) || (g & 1) ? 1 : 0;
    }
    const a = this.sim.pops[Math.min(GENS, this.gen)][i];
    const b = this.sim.pops[Math.min(GENS, this.gen + 1)][i];
    return a + (b - a) * this.frac;
  }

  /**
   * The DARKEST plant in the field - the founder's strongest surviving
   * descendant, and the thing the slide's "watch the dark" is about. Under
   * paint it eases towards the next generation's reading, because that is what
   * blending is; under particles it is 1.00 for as long as any dark plant
   * exists at all, and there is no value in between to pass through.
   */
  darkest() {
    if (this.key === 'paint') {
      const a = this.statsAt(this.gen).hi;
      return a + (this.statsAt(this.gen + 1).hi - a) * this.frac;
    }
    return this.statsAt(this.gen).hi;
  }

  /** The same reading at a named generation, for a record rather than a live picture. */
  darkestAt(g) { return this.statsAt(g).hi; }

  /** How many dark plants the field holds, or 0 if the line is gone. */
  darkCount() { return Math.round(this.statsAt(this.gen).dark * N); }

  /** Does plant `i` carry a factor it is hiding? (particles only) */
  hidesAt(i) {
    if (this.key !== 'particle') return false;
    const g = this.sim.pops[Math.min(GENS, this.gen)][i];
    return (g & 2) && (g & 1);
  }

  step(d) {
    if (!this.going) return;
    this.pt += d;
    let guard = 0;
    while (this.going && this.gen < GENS && this.pt >= GEN_S && guard++ < 400) {
      this.pt -= GEN_S;
      this.gen += 1;
    }
    if (this.gen >= GENS) { this.gen = GENS; this.pt = 0; this.going = false; }
    this.holdT += d;
    if (!this.going || this.holdT >= HOLD_S) {
      this.holdT = 0;
      this.readout = { gen: this.gen, ...this.statsAt(this.gen) };
    }
  }
}

// -- Which plants get drawn -----------------------------------------------------

const sampleCache = new Map();

/** A stable random sample of the field: which of the 1000 plants are on screen. */
export function sample(n) {
  let s = sampleCache.get(n);
  if (!s) {
    const rnd = mulberry32(9173);
    const idx = Array.from({ length: N }, (_, i) => i);
    for (let i = N - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; const t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
    s = idx.slice(0, n);
    sampleCache.set(n, s);
  }
  return s;
}

const spotCache = new Map();

/** Where `n` plants stand in a plot, in rows from the front, with a fixed jitter. */
export function spots(n, cols, rows, x0, y0, w, h) {
  const key = `${n}|${cols}|${rows}|${x0}|${y0}|${w}|${h}`;
  let s = spotCache.get(key);
  if (s) return s;
  const pitchX = w / cols;
  const pitchY = (h - 32) / (rows - 1);
  const rnd = mulberry32(3301 + n * 13 + cols);
  s = [];
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const cx = x0 + pitchX * (col + 0.5) + (rnd() - 0.5) * pitchX * 0.34;
    const base = y0 + h - 7 - row * pitchY;
    s.push({ x: cx, y: base, sway: (rnd() - 0.5) * 1.4, ph: rnd() * 6.28 });
  }
  spotCache.set(key, s);
  return s;
}

// -- Colour --------------------------------------------------------------------

/** The trait's ramp: light to dark, built from one series colour so it reads the same in both themes. */
export function shadeCol(c, s) {
  const k = Math.max(0, Math.min(1, s));
  return mix(lighten(c.s1, 0.78), darken(c.s1, 0.5), k);
}
/** The lit bed the plants stand in: mid enough that the lightest plant still reads on it. */
export function plateCol(c) { return lighten(c.s1, 0.46); }
export function soilCol(c) { return darken(c.mold, 0.3); }
function tagCol(c, key) { return c[WORLD_COL[key]]; }

// -- Layout --------------------------------------------------------------------

export const LAY = {
  // two world panels side by side (the observe slide)
  two: {
    x: 26, y: 68, w: 300, h: 384,
    nameY: 20,
    plot: { dx: 14, dy: 40, w: 272, h: 122, cols: 14, rows: 5 },
    scale: { dx: 14, dy: 176, w: 272, h: 22, n: 21 },
    endsY: 212, readAY: 238, readBY: 264,
    mech: { titleY: 294, rowY: 322, footY: 354 },
    trace: { y: 318, h: 20, n: 12 },
  },
  // the what-if's wide panel, short enough to leave a bench for Kabir
  wide: {
    x: 26, y: 68, w: 628, h: 262,
    nameY: 20,
    plot: { dx: 16, dy: 40, w: 596, h: 108, cols: 28, rows: 6 },
    scale: { dx: 16, dy: 158, w: 596, h: 22, n: 41 },
    endsY: 196, readAY: 222, readBY: 244,
  },
  // one wide world panel (the explain slide)
  big: {
    x: 26, y: 68, w: 628, h: 328,
    nameY: 20,
    plot: { dx: 16, dy: 40, w: 596, h: 136, cols: 28, rows: 6 },
    scale: { dx: 16, dy: 190, w: 596, h: 22, n: 41 },
    endsY: 226, readAY: 252, readBY: 278,
  },
};

function sub(lay, part, dx = 0) {
  const r = { x: lay.x + part.dx + dx, y: lay.y + part.dy, w: part.w, h: part.h };
  if (part.n != null) r.n = part.n;
  return r;
}

/** The same panel, moved sideways: the observe slide needs two of them. */
export function layAt(lay, dx) { return { ...lay, x: lay.x + dx, plot: { ...lay.plot }, scale: { ...lay.scale } }; }

/** The bench the panels stand on, so the scene is never a void. */
export function drawGround(ctx, c, y) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 12, W - 12, y);
}

// -- A plant -------------------------------------------------------------------

/**
 * One plant: a stem with two leaves and a head whose colour IS the trait.
 * o: { hr, face, hide, sway, seed }
 * Cushion under everything, one lighter highlight on the head.
 */
export function drawPlant(ctx, c, x, yb, col, o = {}) {
  const hr = o.hr ?? 5;
  const stem = hr * 1.9;
  const sway = o.sway ?? 0;
  const tx = x + sway;
  // the mound it stands in
  ellipse(ctx, x, yb + 1.5, hr * 1.85, hr * 0.62);
  ctx.fillStyle = darken(soilCol(c), 0.18);
  ctx.fill();
  // stem
  ctx.beginPath();
  ctx.moveTo(x, yb);
  ctx.quadraticCurveTo(x + sway * 0.35, yb - stem * 0.55, tx, yb - stem);
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(c.mold, 0.42);
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.strokeStyle = c.mold;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // leaves
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * hr * 0.95, yb - stem * 0.46, hr * 0.95, hr * 0.4, s * 0.6);
    ctx.fillStyle = darken(c.mold, 0.36);
    ctx.fill();
    ellipse(ctx, x + s * hr * 0.88, yb - stem * 0.51, hr * 0.82, hr * 0.32, s * 0.6);
    ctx.fillStyle = lighten(c.mold, 0.12);
    ctx.fill();
  }
  // the head, in the trait's own shade
  const hy = yb - stem - hr * 0.85;
  ctx.beginPath(); ctx.arc(tx, hy + 2, hr, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.42); ctx.fill();
  ctx.beginPath(); ctx.arc(tx, hy, hr, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ctx.strokeStyle = darken(col, 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  ellipse(ctx, tx - hr * 0.34, hy - hr * 0.38, hr * 0.33, hr * 0.2, -0.5);
  ctx.fillStyle = lighten(col, 0.62); ctx.fill();
  if (o.face) {
    for (const s of [-1, 1]) {
      ellipse(ctx, tx + s * hr * 0.34, hy + hr * 0.02, hr * 0.13, hr * 0.17);
      ctx.fillStyle = lighten(col, 0.92); ctx.fill();
      ellipse(ctx, tx + s * hr * 0.34 + hr * 0.05, hy + hr * 0.06, hr * 0.07, hr * 0.1);
      ctx.fillStyle = darken(col, 0.85); ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(tx, hy + hr * 0.2, hr * 0.2, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.strokeStyle = darken(col, 0.7);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  if (o.hide) {
    ctx.beginPath(); ctx.arc(tx + hr * 0.95, hy + hr * 0.85, Math.max(2, hr * 0.3), 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ctx.beginPath(); ctx.arc(tx + hr * 0.95, hy + hr * 0.85, Math.max(2, hr * 0.3), 0, Math.PI * 2);
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  return { x: tx, y: hy, r: hr };
}

/** The field: the lit bed, the plants, and a sunbeam across the top of it. */
export function drawField(ctx, c, lay, world, o = {}) {
  const P = sub(lay, lay.plot);
  const cols = lay.plot.cols, rows = lay.plot.rows;
  const n = cols * rows;
  const ids = sample(n);
  const sp = spots(n, cols, rows, P.x, P.y, P.w, P.h);
  const hr = Math.min(6, (P.w / cols) * 0.29);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, P.x, P.y + 4, P.w, P.h, 10);
  ctx.fillStyle = darken(plateCol(c), 0.26);
  ctx.fill();
  rr(ctx, P.x, P.y, P.w, P.h, 10);
  ctx.fillStyle = plateCol(c);
  ctx.fill();
  ctx.save();
  rr(ctx, P.x, P.y, P.w, P.h, 10);
  ctx.clip();
  drawSunbeam(ctx, c, P.x, P.x + P.w * 0.34, P.x + P.w * 0.1, P.x + P.w * 0.52, P.y, P.y + P.h, 1.1);
  const rare = world.start !== 'mixed';
  for (let i = 0; i < n; i++) {
    const p = sp[i];
    // the rare-dark runs always show the planted plant, so the field really
    // does open with one dark plant in a thousand
    const id = rare && i === 3 ? 0 : ids[i];
    drawPlant(ctx, c, p.x, p.y, shadeCol(c, world.shadeAt(id)), { hr, sway: p.sway, hide: world.hidesAt(id) });
  }
  ctx.restore();
  rr(ctx, P.x, P.y, P.w, P.h, 10);
  ctx.strokeStyle = alpha(c.stroke, 0.55);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/**
 * The ramp itself: the whole light-to-dark strip, with the band a population
 * actually occupies drawn solid and the rest of the strip left as empty slots.
 * `empty` paints it with no band at all, for a bet that has not been run.
 */
export function drawRamp(ctx, c, x, y, w, h, n, lo, hi, o = {}) {
  const cw = w / n;
  const half = 0.5 / n;
  const slot = mix(c.bgDeep, c.labelMuted, 0.3);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 7);
  ctx.fillStyle = slot;
  ctx.fill();
  for (let i = 0; i < n; i++) {
    const v = (i + 0.5) / n;
    const col = shadeCol(c, v);
    // a band narrower than one cell still lights that cell: a population that
    // has collapsed to a single shade must SHOW one shade, not an empty strip
    const on = !o.empty && v >= lo - half && v <= hi + half;
    const cx = x + i * cw;
    rr(ctx, cx + 1, y + 1, cw - 2, h - 2, 2.5);
    ctx.fillStyle = on ? col : mix(slot, col, 0.22);
    ctx.fill();
    if (on) {
      rr(ctx, cx + 2, y + 2.5, Math.max(2, cw - 4), Math.max(3, h * 0.26), 2);
      ctx.fillStyle = lighten(col, 0.5);
      ctx.fill();
    }
  }
  ctx.restore();
  return { x, y, w, h };
}

/**
 * The shade scale: the ramp, plus a bracket over the band, so the range is
 * measured off the picture rather than asserted next to it.
 */
export function drawScale(ctx, c, lay, world, o = {}) {
  const S = sub(lay, lay.scale);
  const st = o.stats ?? world.statsAt(world.gen);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  drawRamp(ctx, c, S.x, S.y, S.w, S.h, S.n, st.lo, st.hi);
  // the bracket: how wide the band is, against the full ramp
  const x0 = S.x + st.lo * S.w;
  const x1 = S.x + st.hi * S.w;
  ctx.beginPath();
  ctx.moveTo(x0, S.y - 5); ctx.lineTo(x0, S.y - 11);
  ctx.moveTo(x1, S.y - 5); ctx.lineTo(x1, S.y - 11);
  ctx.moveTo(x0, S.y - 8.5); ctx.lineTo(Math.max(x0 + 3, x1), S.y - 8.5);
  ctx.strokeStyle = on2(c, st.range > 0.9);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  // the end tags
  ctx.save();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('light', S.x, S.y + S.h + 18);
  ctx.textAlign = 'right';
  ctx.fillText('dark', S.x + S.w, S.y + S.h + 18);
  ctx.restore();
}
function on2(c, full) { return full ? c.accent : c.warning; }

/** How many dark plants there are, in words when the share is too small to round to. */
export function darkText(v) {
  const n = Math.round(v * N);
  return n * 200 >= N ? `dark ${Math.round(v * 100)}%` : `dark ${n} in ${N}`;
}

/** The width a chip will take, so a row of chips can be measured and then centred. */
export function chipWidth(ctx, c, text, size = 15) {
  ctx.save();
  ctx.font = font(c, 800, size);
  const w = ctx.measureText(text).width + 24;
  ctx.restore();
  return w;
}

/** The two live readouts, plus the world's own headline number. Chained by width, then centred. */
export function drawReadouts(ctx, c, lay, world, o = {}) {
  const r = o.read ?? world.readout;
  const col = tagCol(c, world.key);
  const shadesBg = r.distinct > 1 ? c.good : c.bad;
  const row = [`range ${r.range.toFixed(2)}`, `shades ${r.distinct}`];
  let total = -6;
  for (const t of row) total += chipWidth(ctx, c, t) + 6;
  let px = lay.x + lay.w / 2 - total / 2;
  pill(ctx, c, row[0], px, lay.y + lay.readAY, { bg: c.accent, size: 15, align: 'left' });
  px += chipWidth(ctx, c, row[0]) + 6;
  pill(ctx, c, row[1], px, lay.y + lay.readAY, { bg: shadesBg, size: 15, align: 'left' });
  const rare = world.start !== 'mixed';
  const third = world.key === 'paint'
    ? (rare ? `darkest ${r.dark.toFixed(2)}` : `spread ${r.spread.toFixed(2)}`)
    : darkText(r.dark);
  const p = o.popB != null ? popAt(o.popB, 0) : null;
  pill(ctx, c, third, lay.x + lay.w / 2, lay.y + lay.readBY, { bg: col, size: 15, ...(p || {}) });
}

/** A trait token on its own: a head, a cushion and a face. Used in the small diagrams. */
export function drawHead(ctx, c, x, y, col, r, mood) {
  ctx.beginPath(); ctx.arc(x, y + 2.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.42); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.33, y - r * 0.4, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.62); ctx.fill();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.33, y + r * 0.02, r * 0.14, r * 0.18);
    ctx.fillStyle = lighten(col, 0.92); ctx.fill();
    ellipse(ctx, x + s * r * 0.33 + r * 0.05, y + r * 0.06, r * 0.08, r * 0.11);
    ctx.fillStyle = darken(col, 0.86); ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'happy') ctx.arc(x, y + r * 0.24, r * 0.22, 0.1 * Math.PI, 0.9 * Math.PI);
  else { ctx.moveTo(x - r * 0.2, y + r * 0.34); ctx.lineTo(x + r * 0.2, y + r * 0.34); }
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  return { x, y, r };
}

/**
 * A factor: a plate carrying its letter, ringed in the colour that says which
 * factor it is. The plate is built from the theme's own label/surface pair, so
 * the letter clears 4.5:1 in BOTH themes; a mid-tone series colour with the
 * usual dark chip ink does not (it is light ink on a light plate in light mode).
 */
export function drawFactor(ctx, c, x, y, r, letter, ring) {
  const plate = mix(c.bgSurface, c.label, 0.25);
  const pw = Math.max(22, r * 2.6);
  rr(ctx, x - pw / 2, y - pw / 2 + 3, pw, pw, pw / 2);
  ctx.fillStyle = darken(plate, 0.3);
  ctx.fill();
  rr(ctx, x - pw / 2, y - pw / 2, pw, pw, pw / 2);
  ctx.fillStyle = plate;
  ctx.fill();
  ctx.strokeStyle = ring;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 14, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, x, y + 1);
}

/**
 * What a child actually gets, in three tokens. Paint: the darkest and the
 * lightest parent, a mark between them, and the average between them. Particles:
 * two parents, one factor each, and a child holding both - the second factor
 * sits under the head with a leader back to the parent it came from.
 */
export function drawMechanism(ctx, c, lay, world, o = {}) {
  const M = lay.mech;
  if (!M) return;
  const col = tagCol(c, world.key);
  const r = o.read ?? world.readout;
  const st = world.statsAt(world.gen);
  const paint = world.key === 'paint';
  pill(ctx, c, paint ? 'a child: the average' : 'a child: one from each',
    lay.x + lay.w / 2, lay.y + M.titleY, { bg: mix(c.bgSurface, col, 0.55), size: 14, ink: c.label });
  const cy = lay.y + M.rowY;
  const mark = (mx, vertical) => {
    ctx.save();
    ctx.strokeStyle = alpha(c.labelMuted, 0.9);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (vertical) {
      ctx.moveTo(mx - 7, cy - 3); ctx.lineTo(mx + 7, cy - 3);
      ctx.moveTo(mx, cy - 10); ctx.lineTo(mx, cy + 4);
    } else {
      ctx.moveTo(mx - 7, cy - 5); ctx.lineTo(mx + 7, cy - 5);
      ctx.moveTo(mx - 7, cy + 5); ctx.lineTo(mx + 7, cy + 5);
    }
    ctx.stroke();
    ctx.restore();
  };
  if (paint) {
    const lx = lay.x + 60, cx = lay.x + 150, rx = lay.x + 240;
    drawHead(ctx, c, lx, cy, shadeCol(c, st.lo), 10, 'flat');
    mark(lay.x + 105, true);
    drawHead(ctx, c, cx, cy, shadeCol(c, st.hi), 10, 'flat');
    mark(lay.x + 195, false);
    drawHead(ctx, c, rx, cy, shadeCol(c, (st.lo + st.hi) / 2), 12, 'happy');
    pill(ctx, c, 'the average of both', lay.x + lay.w / 2, lay.y + M.footY, { bg: col, size: 14 });
  } else {
    const by = lay.y + M.footY;
    for (const s of [-1, 1]) {
      const px = lay.x + 150 + s * 92;
      drawHead(ctx, c, px, cy, shadeCol(c, s < 0 ? 1 : 0), 9, 'flat');
      drawFactor(ctx, c, px, by, 8, s < 0 ? 'D' : 'l', s < 0 ? c.s3 : c.s1);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(px, by - 11);
      ctx.lineTo(lay.x + 150 + s * 17, by - 11);
      ctx.strokeStyle = alpha(c.labelMuted, 0.75);
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    drawHead(ctx, c, lay.x + 150, cy, shadeCol(c, r.dark > 0 ? 1 : 0), 12, 'happy');
    for (const s of [-1, 1]) drawFactor(ctx, c, lay.x + 150 + s * 17, by, 8, s < 0 ? 'D' : 'l', s < 0 ? c.s3 : c.s1);
  }
}

/**
 * The slide's "run and watch the dark", as a record rather than a moment: one
 * cell per generation for the first twelve, each the colour of the one dark
 * plant's own line in that generation. Under paint the row walks down a shade
 * a generation and is pale by the fifth. Under particles it is a solid dark
 * block - every plant in that line is exactly as dark as the founder - and if
 * the line is lost, it goes out at one cell instead, which the state chip says
 * is chance and not arithmetic.
 */
export function drawTrace(ctx, c, lay, world, o = {}) {
  const T = lay.trace;
  if (!T) return;
  const col = tagCol(c, world.key);
  const shown = world.start !== 'mixed' ? Math.min(T.n, world.gen + 1) : T.n;
  const sh = world.darkest();
  const gone = world.key === 'paint' ? sh < 0.01 : world.darkCount() === 0;
  pill(ctx, c, 'the one dark, generations 0-11', lay.x + lay.w / 2, lay.y + lay.mech.titleY,
    { bg: mix(c.bgSurface, col, 0.55), size: 14, ink: c.label });
  const cw = lay.w - 28;
  const cell = cw / T.n;
  const slot = mix(c.bgDeep, c.labelMuted, 0.3);
  rr(ctx, lay.x + 11, lay.y + T.y - 3, cw + 6, T.h + 6, 6);
  ctx.fillStyle = slot;
  ctx.fill();
  for (let i = 0; i < T.n; i++) {
    const x = lay.x + 14 + i * cell;
    const g = Math.min(i, world.gen);
    const v = i <= world.gen ? world.darkestAt(g) : 0;
    // a square-root ramp: on a linear one every halving after the first lands
    // on the same pale end of the scale, and "halved, every time" is the one
    // thing this row has to show. The exact reading is on the chip below.
    const tint = shadeCol(c, world.key === 'paint' ? Math.sqrt(Math.max(0, v)) : (v > 0 ? 1 : 0));
    rr(ctx, x + 1.5, lay.y + T.y - 1, cell - 3, T.h - 2, 3);
    ctx.fillStyle = i < shown ? tint : mix(slot, tint, 0.25);
    ctx.fill();
    if (i < shown) {
      rr(ctx, x + 3, lay.y + T.y + 1, Math.max(2, cell - 6), 4, 2);
      ctx.fillStyle = lighten(tint, 0.5);
      ctx.fill();
    }
    if (i === world.gen && world.gen < T.n) {
      rr(ctx, x + 0.5, lay.y + T.y - 2.5, cell - 1, T.h + 1, 4);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }
  const num = world.key === 'paint' ? `dark ${sh.toFixed(2)}` : `${world.darkCount()} in ${N} dark`;
  const state = world.key === 'paint'
    ? (gone ? 'gone from the field' : 'halved, every time')
    : (gone ? 'lost to chance' : 'never thinned');
  const a = chipWidth(ctx, c, num, 15);
  const b = chipWidth(ctx, c, state, 14);
  let px = lay.x + 14;
  pill(ctx, c, num, px, lay.y + lay.mech.footY, { bg: gone ? c.warning : col, size: 15, align: 'left' });
  pill(ctx, c, state, px + a + 8, lay.y + lay.mech.footY,
    { bg: gone ? mix(c.bgSurface, c.warning, 0.5) : mix(c.bgSurface, col, 0.45), size: 14, align: 'left', ink: c.label });
}

/** One whole world panel: the card, its name, the field, the scale, the readouts, the line. */
export function drawWorldPanel(ctx, c, lay, world, o = {}) {
  drawCard(ctx, c, lay.x, lay.y, lay.w, lay.h);
  if (o.focus) {
    rr(ctx, lay.x - 3, lay.y - 3, lay.w + 6, lay.h + 6, 14);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  const col = tagCol(c, world.key);
  pill(ctx, c, o.name ?? WORLD_NAME[world.key], lay.x + lay.w / 2, lay.y + lay.nameY, { bg: col, size: 15 });
  drawField(ctx, c, lay, world);
  drawScale(ctx, c, lay, world);
  drawReadouts(ctx, c, lay, world, o);
  if (lay.mech && o.mech) {
    if (world.start !== 'mixed') drawTrace(ctx, c, lay, world, o.mech);
    else drawMechanism(ctx, c, lay, world, o.mech);
  }
}

// -- The record bar -------------------------------------------------------------

/**
 * Ajji's record of the run: which generation, two numbers the learner can
 * compare between the two worlds, and one verdict chip. o:
 *   { gen, rows: [[label, value]], verdict: { text, col }, pop }
 */
export function drawRecord(ctx, c, x, y, w, h, o = {}) {
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, o.title ?? 'the record', x + 18, y + 19, { bg: c.s5, size: 14, align: 'left' });
  pill(ctx, c, `generation ${o.gen} of ${GENS}`, x + 118, y + 19, { bg: c.accent, size: 15, align: 'left' });
  if (o.verdict) {
    const p = popAt(o.pop ?? 1, 0);
    if (p) pill(ctx, c, o.verdict.text, x + w - 20, y + 19, { bg: o.verdict.col, size: 15, align: 'right', ...p });
  }
  const cy = y + 44;
  const colX = [x + 18, x + 336];
  ctx.textBaseline = 'middle';
  (o.rows || []).slice(0, 2).forEach((row, i) => {
    const cx = colX[i] ?? x + 18;
    ctx.textAlign = 'left';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 15);
    ctx.fillText(row[0], cx, cy);
    if (typeof row[1] === 'string') {
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.fillText(row[1], cx + 118, cy);
    } else {
      pill(ctx, c, row[1].text, cx + 118, cy, { bg: row[1].col, size: 15, align: 'left' });
    }
    ctx.beginPath();
    ctx.moveTo(cx, cy + 12); ctx.lineTo(cx + 240, cy + 12);
    ctx.strokeStyle = alpha(c.stroke, 0.55);
    ctx.lineWidth = 2;
    ctx.stroke();
  });
}

// -- Small shared pieces --------------------------------------------------------

/** A soft sun hanging over the bench, so the wall is never a flat void. */
export function drawSun(ctx, c, x, y, t) {
  const r = 17 + Math.sin(t * 0.8) * 1;
  ctx.beginPath(); ctx.arc(x, y, r + 9, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.warning, 0.14); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.warning; ctx.fill();
  ctx.beginPath(); ctx.arc(x - 7, y - 7, r * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c.warning, 0.55); ctx.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.12;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5));
    ctx.lineTo(x + Math.cos(a) * (r + 13), y + Math.sin(a) * (r + 13));
    ctx.strokeStyle = alpha(c.warning, 0.8);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/**
 * A speech bubble, for the one thing a character says on a beat. The bubble is
 * the text's own container in both themes; the tail is a path, never a rect, so
 * nothing else can be mistaken for the label's box.
 */
export function speech(ctx, c, x, y, text, col, o = {}) {
  const size = o.size ?? 15;
  ctx.save();
  ctx.font = font(c, 800, size);
  const w = ctx.measureText(text).width + 30;
  const h = size + 22;
  const x0 = o.align === 'right' ? x - w : x;
  const y0 = y - h / 2;
  const fill = mix(c.bgSurface, c.labelMuted, 0.4);
  rr(ctx, x0, y0 + 4, w, h, 10);
  ctx.fillStyle = darken(fill, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x0 + 14, y0 + h - 2);
  ctx.lineTo(x0 + 4, y0 + h + 13);
  ctx.lineTo(x0 + 30, y0 + h - 2);
  ctx.closePath();
  ctx.fillStyle = darken(fill, 0.32);
  ctx.fill();
  rr(ctx, x0, y0, w, h, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0 + 14, y0 + h);
  ctx.lineTo(x0 + 4, y0 + h + 11);
  ctx.lineTo(x0 + 30, y0 + h);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.fillStyle = c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x0 + w / 2, y + 1);
  ctx.restore();
  return { x0, y0, w, h };
}

/** A short centred tag with a dot of its own, for legends. */
export function dotTag(ctx, c, text, cx, y, dot, o = {}) {
  const w = chipWidth(ctx, c, text, 14);
  const dx = cx - w / 2 - 12;
  ctx.beginPath();
  ctx.arc(dx, y, 5, 0, Math.PI * 2);
  ctx.fillStyle = dot;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(dx, y, 5, 0, Math.PI * 2);
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2;
  ctx.stroke();
  return pill(ctx, c, text, cx, y, { bg: o.bg ?? c.bgSurface, size: 14, ink: c.label });
}

// -- Pieces the explain slide needs ------------------------------------------------

/**
 * The halving ladder: the strongest dark descendant of the rare plant, one rung
 * per generation, each rung a shade lighter than the one above because the light
 * field halves it every time. rungs is how many have happened yet.
 */
export function drawHalving(ctx, c, x, y, w, rungs, o = {}) {
  const n = 6;
  const step = w / n;
  const vals = [1, 0.5, 0.25, 0.125, 0.0625, 0.031];
  for (let i = 0; i < n; i++) {
    const cx = x + step * (i + 0.5);
    const on = i < rungs;
    ctx.save();
    if (!on) ctx.globalAlpha *= 0.2;
    drawHead(ctx, c, cx, y, shadeCol(c, vals[i]), on ? 13 : 8, i === 0 ? 'happy' : 'flat');
    ctx.restore();
    if (on) {
      const p = i === rungs - 1 ? popAt(o.age ?? 1, 0.2) : null;
      pill(ctx, c, vals[i].toFixed(2), cx, y + 30, { bg: i === 0 ? mix(c.bgSurface, c.labelMuted, 0.55) : c.s8, size: 14, ink: i === 0 ? c.label : c.bgDeep, ...(p || {}) });
    }
  }
  pill(ctx, c, 'the rare dark, halved every generation', x + w / 2, y - 36, { bg: mix(c.bgSurface, c.bad, 0.5), size: 14, ink: c.label });
}

/**
 * Two plants that each carry D and hide l, and the four kinds of seed they make.
 * The l is in every hybrid and comes back unchanged in one of the four - which
 * is the whole of the recessive argument, in five tokens.
 */
export function drawPunnett(ctx, c, x, y, o = {}) {
  const k = o.s ?? 1;
  const reveal = o.reveal ?? 1;
  const pod = lighten(c.mold, 0.42);
  for (const dx of [0, 50 * k]) {
    const px = x + 26 * k + dx;
    drawHead(ctx, c, px, y, shadeCol(c, 1), 15 * k, 'happy');
    drawFactor(ctx, c, px - 13 * k, y + 28 * k, 7 * k, 'D', c.s3);
    drawFactor(ctx, c, px + 13 * k, y + 28 * k, 7 * k, 'l', c.s1);
    if (dx > 0) {
      // the ringed pair reads as a carrier: it shows D and is hiding an l
      ctx.beginPath();
      ctx.arc(px, y + 28 * k, 24 * k, 0, Math.PI * 2);
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([3, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  const mx = x + 128 * k;
  ctx.save();
  ctx.strokeStyle = alpha(c.labelMuted, 0.9);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(mx - 16 * k, y - 6 * k); ctx.lineTo(mx + 16 * k, y - 6 * k);
  ctx.moveTo(mx - 16 * k, y + 6 * k); ctx.lineTo(mx + 16 * k, y + 6 * k);
  ctx.moveTo(mx, y - 20 * k); ctx.lineTo(mx, y + 20 * k);
  ctx.stroke();
  ctx.restore();
  const seeds = [['DD', c.s3], ['Dl', c.s3], ['Dl', c.s3], ['ll', c.s1]];
  seeds.forEach(([letters, ring], i) => {
    const cx = x + 212 * k + i * 58 * k;
    const podTop = y + 2 * k;
    ctx.beginPath();
    ctx.moveTo(cx, podTop + 8 * k);
    ctx.quadraticCurveTo(cx - 13 * k, podTop + 19 * k, cx, podTop + 22 * k);
    ctx.quadraticCurveTo(cx + 13 * k, podTop + 19 * k, cx, podTop + 8 * k);
    ctx.closePath();
    ctx.fillStyle = darken(pod, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx, podTop + 4 * k);
    ctx.quadraticCurveTo(cx - 13 * k, podTop + 15 * k, cx, podTop + 18 * k);
    ctx.quadraticCurveTo(cx + 13 * k, podTop + 15 * k, cx, podTop + 4 * k);
    ctx.closePath();
    ctx.fillStyle = pod;
    ctx.fill();
    drawFactor(ctx, c, cx, podTop - 10 * k, 7 * k, letters[0], c.s3);
    drawFactor(ctx, c, cx, podTop + 22 * k, 7 * k, letters[1], ring);
    pill(ctx, c, letters, cx, podTop + 44 * k, {
      bg: letters === 'll' ? c.good : mix(c.bgSurface, ring, 0.55),
      size: 14, ink: letters === 'll' ? c.bgDeep : c.label,
    });
    if (letters === 'Dl') {
      ctx.beginPath();
      ctx.arc(cx, podTop + 8 * k, 26 * k, 0, Math.PI * 2);
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([3, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  });
  const hid = popAt(o.age ?? 1, 0.3);
  if (hid) {
    pill(ctx, c, 'hides in the hybrid', x + 640 * k, y - 18 * k, { bg: c.warning, size: 14, align: 'right', ...hid });
    leader(ctx, x + 556 * k, y - 18 * k, x + 212 * k + 58 * k + 12 * k, y - 6 * k, c.warning, 0.85);
  }
  const back = popAt(o.age ?? 1, 1.1);
  if (back) {
    pill(ctx, c, 'back, unchanged', x + 640 * k, y + 18 * k, { bg: c.good, size: 14, align: 'right', ...back });
    leader(ctx, x + 600 * k, y + 18 * k, x + 212 * k + 174 * k + 14 * k, y + 20 * k, c.good, 0.85);
  }
}

/** A drop of mixed paint: the paint world as one object, with a cushion and a highlight. */
export function drawDrop(ctx, c, x, y, r, col) {
  const path = (dy) => {
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.45 + dy);
    ctx.bezierCurveTo(x + r * 1.1, y - r * 0.3 + dy, x + r, y + r * 0.85 + dy, x, y + r * 0.85 + dy);
    ctx.bezierCurveTo(x - r, y + r * 0.85 + dy, x - r * 1.1, y - r * 0.3 + dy, x, y - r * 1.45 + dy);
    ctx.closePath();
  };
  path(4);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  path(0);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y + r * 0.12, r * 0.24, r * 0.34, -0.3);
  ctx.fillStyle = lighten(col, 0.62);
  ctx.fill();
}

/** The Mendel paper: a sheet with lines on it and a factor pair drawn in the margin. */
export function drawPaper(ctx, c, x, y, s = 1, o = {}) {
  const w = 54 * s, h = 70 * s;
  const sheet = mix(c.bgSurface, c.label, 0.9);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.rot ?? -0.06);
  rr(ctx, -w / 2 + 3, -h / 2 + 4, w, h, 4);
  ctx.fillStyle = darken(sheet, 0.28);
  ctx.fill();
  rr(ctx, -w / 2, -h / 2, w, h, 4);
  ctx.fillStyle = sheet;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.7);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = alpha(c.labelMuted, 0.6);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const ly = -h / 2 + 12 * s + i * 9 * s;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 8 * s, ly);
    ctx.lineTo(-w / 2 + (i % 2 ? w - 20 : w - 11) * s, ly);
    ctx.stroke();
  }
  ctx.restore();
  drawFactor(ctx, c, x + w * 0.34, y - h * 0.3, 8 * s, 'D', c.s3);
  drawFactor(ctx, c, x + w * 0.34, y + h * 0.04, 8 * s, 'l', c.s1);
}

/** A shelf of spines with one book lying flat on top of the run - the unread paper. */
export function drawBookRow(ctx, c, x, y, w, o = {}) {
  if (o.upper) {
    const m = 5;
    const uw = (w - (m - 1) * 6) / m;
    for (let i = 0; i < m; i++) {
      const bx = x + i * (uw + 6);
      const hgt = 44 + ((i * 23) % 4) * 5;
      const col = [c.s1, c.s3, c.s7, c.s2, c.s5][i % 5];
      rr(ctx, bx, y - hgt + 4, uw, hgt, 4);
      ctx.fillStyle = darken(col, 0.4);
      ctx.fill();
      rr(ctx, bx, y - hgt, uw, hgt, 4);
      ctx.fillStyle = col;
      ctx.fill();
      rr(ctx, bx + 4, y - hgt + 7, uw - 8, 4, 2);
      ctx.fillStyle = lighten(col, 0.45);
      ctx.fill();
    }
  }
  const n = 7;
  const bw = (w - (n - 1) * 6) / n;
  for (let i = 0; i < n; i++) {
    const bx = x + i * (bw + 6);
    const hgt = 62 + ((i * 37) % 5) * 6;
    const col = [c.s5, c.s4, c.s2, c.s1, c.s3, c.s6, c.s7][i % 7];
    rr(ctx, bx, y - hgt + 4, bw, hgt, 4);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    rr(ctx, bx, y - hgt, bw, hgt, 4);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, bx + 4, y - hgt + 8, bw - 8, 5, 2);
    ctx.fillStyle = lighten(col, 0.45);
    ctx.fill();
  }
  if (o.flat !== false) {
    const fx = x + w - 14;
    rr(ctx, fx - 56, y - 12 + 3, 56, 12, 3);
    ctx.fillStyle = darken(c.raised, 0.3);
    ctx.fill();
    rr(ctx, fx - 56, y - 15, 56, 12, 3);
    ctx.fillStyle = c.raised;
    ctx.fill();
  }
}

/** A card with a title chip, a line of art, and one number or verdict under it. */
export function drawVerdictCard(ctx, c, x, y, w, h, o = {}) {
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, o.title, x + w / 2, y + 20, { bg: o.col, size: 15 });
  o.art?.(ctx, c, x, y, w, h);
  if (o.foot) pill(ctx, c, o.foot, x + w / 2, y + h - 18, { bg: mix(c.bgSurface, o.col, 0.55), size: 14, ink: c.label });
}
