/**
 * MessageBudgetKit - L06-02-03 "Why a copy?" The one model all three scenes in
 * this folder drive: a cell with three genes and one workshop floor. A copyist
 * (RNA polymerase) runs a rail and drops mRNA strips into a tray; every strip
 * fades after about an hour; the strips on the floor are read into protein,
 * which rises and falls. The demand for each protein is a step schedule on a
 * clock. Not a scene: no scene class lives here.
 *
 * Numbers (the scene's own; see the log):
 *   a copy lives LIFE_MEAN = 1.0 h on average
 *   the copyist makes RATES copies per model hour: off 0, low 3, medium 7, high 15
 *   so alive copies at steady state = 0, 3, 7, 15
 *   the floor holds RIBO = 10 ribosome slots, each making PROD = 9 protein units
 *     per hour while it has a strip, so DECAY = 0.9 protein units are lost per
 *     hour per unit held
 *   steady protein by rate: off 0, low 30, medium 70, high 100 (LEVEL)
 *   one model hour = HOUR_S = 2.4 real seconds
 */
import {
  W, H, mix, alpha, lighten, darken, font, pill, popAt, rr, ellipse, blob,
  drawWall, drawCard, mulberry32, outBack, leader,
} from '../shared/StoryKit.js';

const TAU = Math.PI * 2;

// -- model numbers ------------------------------------------------------------

export const HOUR_S = 2.4;                 // real seconds per model hour
export const LIFE_MEAN = 1.0;              // hours, mean life of one mRNA copy
export const RIBO = 10;                    // ribosome slots on the one floor
export const PROD = 9;                     // protein units per hour per busy slot
export const DECAY = 0.9;                  // protein units lost per hour, per unit
export const P_MAX = 110;                  // top of a protein bar
export const SLOTS = 25;                   // a tray is 5 x 5
export const ON_TARGET = 15;               // |protein - target| that still counts as on target
export const PUFF_S = 0.45;                // real seconds between one puff of new copies
export const FALL_S = 0.8;                 // real seconds a puff takes to reach a tray
export const GRID = 5;                     // tray is GRID x GRID

export const RATE_ORDER = ['off', 'low', 'medium', 'high'];
export const RATES = { off: 0, low: 3, medium: 7, high: 15 };
export const RATE_WORD = { off: 'off', low: 'low', medium: 'medium', high: 'high' };
export const RATE_VALUE = { low: 30, medium: 70, high: 100 };
export const RATE_OPTIONS = RATE_ORDER.map((r) => ({ value: r, label: RATE_WORD[r] }));

export const GENES = [
  { id: 'A', col: 's1' },
  { id: 'B', col: 's2' },
  { id: 'C', col: 's3' },
];
export function geneCol(c, i) { return c[GENES[i].col]; }
export function geneName(i) { return GENES[i].id; }

// -- the four demand schedules this lesson uses --------------------------------

export const SCHEDULES = {
  // beat 1: everything steady, so the run shows copies piling up to a level
  settle: { hours: 3.5, steps: [{ h: 0, t: [70, 70, 70] }] },
  // beat 2: B is asked for at the top rate
  jumpB: { hours: 3.5, steps: [{ h: 0, t: [70, 70, 70] }, { h: 0.8, t: [70, 100, 70] }] },
  // beat 3: nobody wants A at all any more
  cutA: { hours: 3.5, steps: [{ h: 0, t: [70, 70, 70] }, { h: 0.8, t: [0, 70, 70] }] },
  // beat 4: a whole day of changing demand, five steps of 2.4 h each
  day: {
    hours: 12,
    steps: [
      { h: 0, t: [70, 70, 70] },
      { h: 3, t: [100, 30, 70] },
      { h: 6, t: [30, 100, 70] },
      { h: 9, t: [70, 70, 100] },
    ],
  },
};

// -- layout -------------------------------------------------------------------

export const COLX = [117, 340, 563];        // the three gene columns
export const CW = 186;                      // a column is CW wide

export const LAY = {
  band: { x: 16, y: 12, w: 648, h: 100 },  // the cell band: nucleus, rail, copyist
  railY: 68,
  nucleus: { x: 58, y: 68, r: 30 },
  rateY: 133,                               // the tap row: rate chip + pips
  rateTop: 116,
  tray: { y: 152, h: 116 },
  trayHead: 169,                            // centre line of the tray's two chips
  gridY: 192,                               // first row of slots
  gridDx: 33, gridDy: 12, sw: 25, sh: 7,
  wasteY: 256,
  bar: { y: 276, h: 40 },
  chipY: 336,
  strip: { x: 24, y: 358, w: 632, h: 42 },
  tiles: { x: 24, y: 408, w: 632, h: 68 },
  footY: 492,
};

export const TRAYS = COLX.map((x) => ({ x: x - CW / 2, y: LAY.tray.y, w: CW, h: LAY.tray.h }));
export const BARS = COLX.map((x) => ({ x: x - CW / 2, y: LAY.bar.y, w: CW, h: LAY.bar.h }));

/** Which column a tap at (x, y) belongs to, or -1. The whole rate row is the target. */
export function hitRateRow(p) {
  if (p.y < LAY.rateTop || p.y > LAY.rateY + 16) return -1;
  for (let i = 0; i < 3; i++) if (p.x >= COLX[i] - CW / 2 && p.x <= COLX[i] + CW / 2) return i;
  return -1;
}

// -- a small render cache for live numbers ------------------------------------
// A number that redraws with a new value every frame reads as a different label
// each time; the kit's legibility pass (and a human eye) wants a value that is
// held for a moment. Kept in a WeakMap, off the scene object: it is a render
// cache, not model state, so the come-to-rest probe never sees it.

export class Held {
  constructor(every = 0.45) { this.every = every; this.m = new Map(); }
  reset() { this.m.clear(); }
  get(key, make) {
    const e = this.m.get(key);
    if (e && e.age < this.every) { e.age += 1; return e.v; }
    const v = String(make());
    this.m.set(key, { v, age: 0 });
    return v;
  }
}
const HELD = new WeakMap();
export function heldFor(scene, every = 0.45) {
  let h = HELD.get(scene);
  if (!h) { h = new Held(every); HELD.set(scene, h); }
  return h;
}

// -- the model ----------------------------------------------------------------

/**
 * The cell. `sched` is one of SCHEDULES. o: { rates, seed, hold, cap, pMax }.
 *   rates  starting copying rate per gene
 *   hold   index of a gene whose copies never fade (the what-if), or null
 *   cap    tray size in slots (defaults to SLOTS)
 * step(d) returns a comma separated list of events: 'step', 'end', or 'gone:i'.
 * Every animated thing the drawing shows is a pure function of this state, so a
 * parked scene and a never-parking twin agree once the run is over.
 */
export class Cell {
  constructor(sched, o = {}) {
    this.sched = sched;
    this.h = 0;
    this.running = false;
    this.stepIdx = 0;
    this.tlIdx = 0;
    this.timeline = o.timeline || [];
    this.puffs = [];
    this.onTarget = 0;
    this.tot = 0;
    this.waste = 0;
    this.cap = o.cap ?? SLOTS;
    this.pMax = o.pMax ?? P_MAX;
    this.hold = o.hold ?? null;
    this.rnd = mulberry32(o.seed ?? 7);
    this.seed = o.seed ?? 7;
    this.rates = (o.rates || ['off', 'off', 'off']).slice(0, 3);
    this.genes = GENES.map((g, i) => ({
      i, P: 0, target: 0, waste: 0, acc: 0, made: 0, died: 0, puffT: 0, settle: -1, atStep: 0,
      lastGone: -1, wasAlive: 0,
      slots: new Array(this.cap).fill(null),
    }));
    this.reset(sched, this.rates);
  }

  reset(sched = this.sched, rates = this.rates) {
    this.h = 0; this.running = false; this.stepIdx = 0; this.tlIdx = 0;
    this.puffs.length = 0; this.onTarget = 0; this.tot = 0; this.waste = 0;
    this.rates = rates.slice(0, 3);
    this.rnd = mulberry32(this.seed);
    this.genes.forEach((g, i) => {
      g.P = 0; g.target = 0; g.waste = 0; g.acc = 0; g.made = 0; g.died = 0; g.puffT = 0;
      g.settle = -1; g.atStep = 0; g.lastGone = -1; g.wasAlive = 0;
      g.slots = new Array(this.cap).fill(null);
      g.target = this.schedAt(i);
    });
  }

  schedAt(i) {
    let v = this.sched.steps[0]?.t[i] ?? 0;
    for (const s of this.sched.steps) if (s.h <= this.h) v = s.t[i];
    return v;
  }

  applyStep(t, quiet = false) {
    const was = this.genes.map((g) => g.target);
    this.genes.forEach((g, i) => { g.target = t[i]; g.atStep = this.h; });
    if (quiet) return was.every((v, i) => v === t[i]);
    return true;
  }

  run() { this.reset(); this.running = true; }
  /** Start the clock without wiping a hand-set starting state. */
  begin() { this.running = true; }
  stop() { this.running = false; }

  setRate(i, r) { if (RATE_ORDER.includes(r)) this.rates[i] = r; }
  cycleRate(i) {
    const k = RATE_ORDER.indexOf(this.rates[i]);
    this.rates[i] = RATE_ORDER[(k + 1) % RATE_ORDER.length];
  }

  /** Copies alive for gene i (held copies never leave). */
  alive(i) {
    let n = 0;
    for (const s of this.genes[i].slots) if (s && !s.dead) n++;
    return n;
  }
  /** Copies this cell has made in total, alive or faded. */
  madeTotal(i) { return this.genes[i].made; }
  /** Hours since the last demand step for gene i, or -1. */
  sinceStep(i) { return this.genes[i].atStep; }

  birth(i) {
    const g = this.genes[i];
    const k = g.slots.indexOf(null);
    if (k < 0) return;                       // the tray is full: the copyist waits
    g.slots[k] = { life: LIFE_MEAN * (0.8 + 0.4 * this.rnd()), age: 0, dead: false, gone: 0 };
  }

  step(d) {
    if (!this.running) return '';
    const ev = [];
    const dh = d / HOUR_S;
    // 1. the demand clock
    while (this.stepIdx < this.sched.steps.length && this.h >= this.sched.steps[this.stepIdx].h) {
      this.applyStep(this.sched.steps[this.stepIdx].t);
      this.stepIdx++;
      ev.push('step');
    }
    // 2. the scripted timeline (the explain scene drives itself)
    while (this.tlIdx < this.timeline.length && this.h >= this.timeline[this.tlIdx].at) {
      this.timeline[this.tlIdx].fn(this);
      this.tlIdx++;
    }
    this.h += dh;
    // 3. the copyist makes copies, and they fade
    for (let i = 0; i < 3; i++) {
      const g = this.genes[i];
      const r = RATES[this.rates[i]];
      if (r > 0) {
        g.acc += r * dh;
        const nNew = Math.floor(g.acc);
        g.acc -= nNew;
        g.made += nNew;
        for (let k = 0; k < nNew; k++) this.birth(i);
        g.puffT += d;
        const n = Math.max(1, Math.round((r * PUFF_S) / HOUR_S));
        while (g.puffT >= PUFF_S) {
          g.puffT -= PUFF_S;
          this.puffs.push({ i, t: 0, n });
        }
      }
      for (const s of g.slots) {
        if (!s) continue;
        if (!s.dead) {
          s.age += dh;
          if (this.hold !== i && s.age >= s.life) { s.dead = true; s.gone = 0.35; g.died++; ev.push('gone:' + i); }
        } else {
          s.gone -= d;
          if (s.gone <= 0) g.slots[g.slots.indexOf(s)] = null;
        }
      }
      const now = this.alive(i);
      if (now === 0 && g.wasAlive > 0) g.lastGone = this.h;
      g.wasAlive = now;
      // 4. the floor reads the strips into protein; protein is used up
      const prod = Math.min(this.alive(i), this.cap < RIBO ? this.cap : RIBO) * PROD;
      const dP = (prod - g.P * DECAY) * dh;
      g.P = Math.max(0, g.P + dP);
      // waste: protein made on top of what the floor needs, to hold the demand
      // or to hold the level it has already climbed past
      g.waste += Math.max(0, prod - Math.max(g.target, g.P) * DECAY) * dh;
      if (Math.abs(g.P - g.target) <= ON_TARGET && g.settle < 0 && this.h > g.atStep + 0.05) {
        g.settle = this.h - g.atStep;
      }
      // the first model hour is the floor filling up, not tracking: not counted
      if (this.h > 1) {
        this.onTarget += Math.abs(g.P - g.target) <= ON_TARGET ? dh : 0;
        this.tot += dh;
      }
    }
    for (const p of this.puffs) p.t += d;
    this.puffs = this.puffs.filter((p) => p.t < FALL_S);
    if (this.h >= this.sched.hours) { this.running = false; ev.push('end'); }
    return ev.join(',');
  }

  /** Jump the clock forward to the next demand step (the 'skip' control). */
  skipToNextStep() {
    if (!this.running || this.stepIdx >= this.sched.steps.length) return '';
    const want = this.stepIdx;
    const ev = [];
    let guard = 4000;
    while (this.running && this.stepIdx === want && guard-- > 0) {
      const e = this.step(0.05);
      if (e) ev.push(e);
    }
    this.puffs.length = 0;
    return ev.join(',');
  }

  wasteTotal() { return this.genes.reduce((a, g) => a + g.waste, 0); }
  onTargetPct() { return this.tot > 0.001 ? this.onTarget / this.tot : 0; }
  /** Protein of gene i as a fraction of the bar. */
  level(i) { return Math.max(0, Math.min(1, this.genes[i].P / this.pMax)); }
}

// -- where the copyist is -----------------------------------------------------

/**
 * The copyist's rail position, a pure function of the model clock: it spends
 * 88% of its time working, split between the genes in proportion to their
 * copying rates, and 12% of the time back at the nuclear pore.
 */
export function copyistAt(m) {
  const r = m.rates.map((x) => RATES[x]);
  const total = r.reduce((a, b) => a + b, 0);
  const home = LAY.nucleus.x + LAY.nucleus.r + 30;
  if (total <= 0) return { i: -1, x: home, frac: 0.5 };
  const u = (m.h * 3) % 1;
  if (u < 0.12) return { i: -1, x: home, frac: 0.5 };
  const work = (u - 0.12) / 0.88;
  let acc = 0;
  for (let i = 0; i < 3; i++) {
    if (r[i] <= 0) continue;
    const w = r[i] / total;
    if (work < acc + w) {
      const frac = (work - acc) / w;
      return { i, x: COLX[i] + (frac - 0.5) * 20, frac };
    }
    acc += w;
  }
  return { i: -1, x: home, frac: 0.5 };
}

// -- drawing: the cell band ----------------------------------------------------

/** The one workshop floor the three stations stand on: a warm bench panel. */
export function drawFloor(ctx, c) {
  rr(ctx, 14, 147, 652, 213, 18);
  ctx.fillStyle = darken(mix(c.bgSurface, c.wood, 0.12), 0.3);
  ctx.fill();
  rr(ctx, 14, 142, 652, 213, 18);
  ctx.fillStyle = mix(c.bgSurface, c.wood, 0.12);
  ctx.fill();
  // a bench edge along the top
  ctx.strokeStyle = alpha(c.wood, 0.35);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(34, 145);
  ctx.lineTo(646, 145);
  ctx.stroke();
}

/** The cell: a warm cytoplasm band with the nucleus at the left and the rail. */
export function drawCellBand(ctx, c) {
  const b = LAY.band;
  rr(ctx, b.x, b.y + 5, b.w, b.h, 18);
  ctx.fillStyle = darken(mix(c.bgSurface, c.s1, 0.14), 0.3);
  ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, 18);
  ctx.fillStyle = mix(c.bgSurface, c.s1, 0.14);
  ctx.fill();
  // a few faint specks of cytoplasm
  for (let i = 0; i < 16; i++) {
    const x = 30 + ((i * 137) % 620), y = 22 + ((i * 61) % 80);
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, TAU);
    ctx.fillStyle = mix(c.bgSurface, c.s1, 0.22);
    ctx.fill();
  }
  // the rail the copyist runs
  ctx.strokeStyle = mix(c.bgDeep, c.stroke, 0.7);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(96, LAY.railY);
  ctx.lineTo(644, LAY.railY);
  ctx.stroke();
  ctx.strokeStyle = mix(c.bgSurface, c.stroke, 0.5);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, LAY.railY - 3);
  ctx.lineTo(644, LAY.railY - 3);
  ctx.stroke();
  // one station per gene
  for (let i = 0; i < 3; i++) {
    const col = geneCol(c, i);
    ctx.beginPath();
    ctx.arc(COLX[i], LAY.railY + 1, 7, 0, TAU);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(COLX[i], LAY.railY - 1, 6, 0, TAU);
    ctx.fillStyle = col;
    ctx.fill();
  }
}

/** The nucleus as the library the lesson has been using: one chained master. */
export function drawNucleus(ctx, c, t) {
  const n = LAY.nucleus;
  ctx.beginPath();
  ctx.arc(n.x, n.y + 3, n.r + 1, 0, TAU);
  ctx.fillStyle = darken(c.raised, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(n.x, n.y, n.r, 0, TAU);
  ctx.fillStyle = c.raised;
  ctx.fill();
  ctx.strokeStyle = alpha(c.s5, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  ellipse(ctx, n.x - 11, n.y - 13, 13, 7, -0.5);
  ctx.fillStyle = lighten(c.raised, 0.35);
  ctx.fill();
  // the master, chained: a small book with a chain to a post
  rr(ctx, n.x - 16, n.y - 6, 26, 15, 3);
  ctx.fillStyle = darken(c.wood, 0.4);
  ctx.fill();
  rr(ctx, n.x - 16, n.y - 8, 26, 15, 3);
  ctx.fillStyle = c.wood;
  ctx.fill();
  rr(ctx, n.x - 13, n.y - 8, 4, 15, 2);
  ctx.fillStyle = darken(c.wood, 0.45);
  ctx.fill();
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    ctx.moveTo(n.x + 11 + i * 6, n.y - 2);
    ctx.lineTo(n.x + 11 + i * 6, n.y + 5);
  }
  ctx.stroke();
  // the pore the copyist leaves by
  ctx.beginPath();
  ctx.arc(n.x + n.r - 3, LAY.railY, 8, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, c.s1, 0.14);
  ctx.fill();
}

/** The copyist: a wheel-shaped enzyme with a face, coloured by the gene it reads. */
export function drawCopyist(ctx, c, x, y, col, t, working) {
  const r = 13;
  const at = working ? 0 : Math.sin(t * 2.2) * 1.5;
  const y0 = y + at;
  ctx.beginPath();
  ctx.arc(x, y0 + 3, r + 1, 0, TAU);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  blob(ctx, x, y0, r, r * 0.95, 8, 0.05, t * 1.5);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 5, y0 - 5, 4.5, 2.6, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  // the cleft it reads through
  ctx.beginPath();
  ctx.arc(x, y0, r * 0.56, 0, TAU);
  ctx.fillStyle = darken(col, 0.6);
  ctx.fill();
  // eyes looking down the template
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * 4.4, y0 - 1.5, 3.1, 3.4);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, x + s * 4.4, y0 - 0.5, 1.5, 1.7);
    ctx.fillStyle = darken(col, 0.85);
    ctx.fill();
  }
  if (working) {
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 3, y0 + 13);
    ctx.lineTo(x - 6, y0 + 19);
    ctx.moveTo(x + 3, y0 + 13);
    ctx.lineTo(x + 6, y0 + 19);
    ctx.stroke();
  }
}

/** New copies on their way from the copyist down to a tray. */
export function drawPuffs(ctx, c, m, t) {
  for (const p of m.puffs) {
    const k = p.t / FALL_S;
    const e = k * k * (3 - 2 * k);
    const col = geneCol(c, p.i);
    const y = 86 + e * (LAY.tray.y - 92);
    const x = COLX[p.i];
    const a = k > 0.86 ? (1 - k) / 0.14 : 1;
    const n = Math.min(4, p.n);
    for (let j = 0; j < n; j++) {
      const ox = (j - (n - 1) / 2) * 11;
      const wob = Math.sin(t * 8 + j) * 1.6;
      ctx.save();
      ctx.globalAlpha = a;
      rr(ctx, x + ox - 7, y + wob + 2, 15, 5, 2.5);
      ctx.fillStyle = darken(col, 0.4);
      ctx.fill();
      rr(ctx, x + ox - 7, y + wob, 15, 5, 2.5);
      ctx.fillStyle = lighten(col, 0.15);
      ctx.fill();
      ctx.restore();
    }
  }
}

// -- drawing: one gene column --------------------------------------------------

/** The whole column for gene i: rate row, tray of copies, protein bar, chips. */
export function drawColumn(ctx, c, i, m, held, o = {}) {
  const col = geneCol(c, i);
  const g = m.genes[i];
  const cx = COLX[i];
  const p = o.pad ?? 0;
  drawRateRow(ctx, c, i, m.rates[i], p);
  drawTray(ctx, c, i, m, held, p);
  drawProteinBar(ctx, c, i, m, p);
  const tag = held.get(`c${i}t`, () => (g.waste > 25 ? `waste ${Math.round(g.waste)}` : `target ${Math.round(g.target)}`));
  pill(ctx, c, tag, cx, LAY.chipY + p, { bg: g.waste > 25 ? c.warning : c.labelMuted, size: 14 });
}

/** The tap row: the rate name on the left, four pips on the right. */
export function drawRateRow(ctx, c, i, rate, p = 0) {
  const col = geneCol(c, i);
  const lit = RATE_ORDER.indexOf(rate);
  pill(ctx, c, RATE_WORD[rate], COLX[i] - CW / 2 + 2, LAY.rateY + p, { bg: col, size: 14, align: 'left' });
  const s = 7, gap = 6, step = s * 2 + gap;
  let x = COLX[i] + CW / 2 - (4 * step - gap);
  for (let k = 0; k < 4; k++) {
    const px = x + k * step + s;
    ctx.beginPath();
    ctx.arc(px, LAY.rateY + p + 2, s, 0, TAU);
    ctx.fillStyle = darken(mix(c.bgDeep, col, 0.35), 0.45);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, LAY.rateY + p, s, 0, TAU);
    ctx.fillStyle = k < lit ? col : mix(c.bgDeep, c.stroke, 0.55);
    ctx.fill();
    if (k < lit) {
      ellipse(ctx, px - 2.4, LAY.rateY + p - 2.6, 2.4, 1.4, -0.5);
      ctx.fillStyle = lighten(col, 0.55);
      ctx.fill();
    }
  }
}

/** The tray: a dish of mRNA strips, each one paling and shrinking as it ages. */
export function drawTray(ctx, c, i, m, held, p = 0) {
  const col = geneCol(c, i);
  const g = m.genes[i];
  const b = TRAYS[i];
  const y = b.y + p;
  rr(ctx, b.x, y + 5, b.w, b.h, 12);
  ctx.fillStyle = darken(mix(c.bgSurface, col, 0.1), 0.32);
  ctx.fill();
  rr(ctx, b.x, y, b.w, b.h, 12);
  ctx.fillStyle = mix(c.bgSurface, col, 0.1);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.85);
  ctx.lineWidth = 2;
  ctx.stroke();
  const x0 = COLX[i] - 79, x1 = COLX[i] + 79;
  pill(ctx, c, GENES[i].id, x0 + 2, LAY.trayHead + p, { bg: col, size: 14, align: 'left' });
  const alive = m.alive(i);
  const count = held.get(`c${i}n`, () => `${alive} alive`);
  pill(ctx, c, count, x1 - 2, LAY.trayHead + p, { bg: alive ? c.raised : c.bgSurface, ink: c.label, size: 14, align: 'right' });
  // slots: a recess, then the strip in it
  const gx = COLX[i] - 79, gy = LAY.gridY + p;
  for (let k = 0; k < m.cap; k++) {
    const cx = gx + (k % GRID) * LAY.gridDx;
    const cy = gy + Math.floor(k / GRID) * LAY.gridDy;
    const s = g.slots[k];
    rr(ctx, cx, cy, LAY.sw, LAY.sh, 3.5);
    ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.4);
    ctx.fill();
    if (!s) continue;
    if (s.dead) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.gone / 0.35);
      ctx.beginPath();
      ctx.arc(cx + LAY.sw / 2, cy - 3, 5, 0, TAU);
      ctx.fillStyle = c.labelMuted;
      ctx.fill();
      ctx.restore();
      continue;
    }
    const k2 = m.hold === i ? 0.9 : Math.max(0, 1 - s.age / s.life);
    const w = LAY.sw * (0.4 + 0.6 * k2);
    const off = (LAY.sw - w) / 2;
    rr(ctx, cx + off, cy + 2, w, LAY.sh, 3);
    ctx.fillStyle = darken(col, 0.45);
    ctx.fill();
    rr(ctx, cx + off, cy, w, LAY.sh, 3);
    ctx.fillStyle = mix(c.bgSurface, col, 0.3 + 0.7 * k2);
    ctx.fill();
    if (m.hold === i) {
      drawPadlock(ctx, c, cx + LAY.sw / 2, cy + 3, 0.62, c.warning);
    } else if (k2 < 0.28) {
      ctx.strokeStyle = darken(col, 0.6);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + off + w - 8, cy + 1);
      ctx.lineTo(cx + off + w - 3, cy + LAY.sh - 1);
      ctx.moveTo(cx + off + w - 3, cy + 1);
      ctx.lineTo(cx + off + w - 8, cy + LAY.sh - 1);
      ctx.stroke();
    }
  }
  // the grey bar: protein made that nobody asked for
  const wx = COLX[i] - 79, ww = 158;
  rr(ctx, wx, LAY.wasteY + p, ww, 5, 2.5);
  ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.4);
  ctx.fill();
  const f = Math.max(0, Math.min(1, g.waste / (m.pMax * 6)));
  if (f > 0.004) {
    rr(ctx, wx, LAY.wasteY + p, Math.max(5, ww * f), 5, 2.5);
    ctx.fillStyle = mix(c.bgDeep, c.warning, 0.62);
    ctx.fill();
  }
}

/** Protein level as a bar, with the demand marked on it. */
export function drawProteinBar(ctx, c, i, m, p = 0) {
  const col = geneCol(c, i);
  const g = m.genes[i];
  const b = BARS[i];
  const y = b.y + p;
  rr(ctx, b.x, y + 4, b.w, b.h, 10);
  ctx.fillStyle = darken(mix(c.bgSurface, col, 0.08), 0.3);
  ctx.fill();
  rr(ctx, b.x, y, b.w, b.h, 10);
  ctx.fillStyle = mix(c.bgSurface, col, 0.08);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  const x0 = COLX[i] - 79, w = 158, ty = y + 8, th = b.h - 16;
  rr(ctx, x0, ty, w, th, 6);
  ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.42);
  ctx.fill();
  // the band the cell counts as on target, drawn on the track
  const zx = Math.max(0, (g.target - ON_TARGET) / m.pMax), zw = Math.min(1, (g.target + ON_TARGET) / m.pMax);
  if (zw > zx) {
    ctx.save();
    rr(ctx, x0, ty, w, th, 6);
    ctx.clip();
    ctx.fillStyle = mix(c.bgDeep, c.warning, 0.2);
    ctx.fillRect(x0 + w * zx, ty, w * (zw - zx), th);
    ctx.restore();
  }
  const fw = w * m.level(i);
  if (fw > 2) {
    rr(ctx, x0, ty + 3, fw, th, 5);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    rr(ctx, x0, ty, Math.max(4, fw - 2), th - 4, 5);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, x0 + 8, ty + 4, 6, 2, 0);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
  // the demand, marked
  const dx = x0 + w * Math.max(0, Math.min(1, g.target / m.pMax));
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 3;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(dx, y + 2);
  ctx.lineTo(dx, y + b.h - 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(dx - 6, y + 1);
  ctx.lineTo(dx + 6, y + 1);
  ctx.lineTo(dx, y + 9);
  ctx.closePath();
  ctx.fillStyle = c.warning;
  ctx.fill();
}

// -- drawing: the demand clock, the tiles, the small props ---------------------

/** The demand schedule as three step rows on a clock, with the playhead. */
export function drawDemandStrip(ctx, c, m, held) {
  const s = LAY.strip;
  rr(ctx, s.x, s.y + 4, s.w, s.h, 10);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, s.x, s.y, s.w, s.h, 10);
  ctx.fillStyle = mix(c.bgSurface, c.accent, 0.07);
  ctx.fill();
  pill(ctx, c, 'demand', s.x + 8, s.y + s.h / 2, { bg: c.labelMuted, size: 14, align: 'left' });
  const x0 = 116, x1 = 560, w = x1 - x0;
  const hMax = m.sched.hours;
  const rowH = 9;
  const top = s.y + 7;
  for (let i = 0; i < 3; i++) {
    const col = geneCol(c, i);
    const y = top + i * 12;
    rr(ctx, x0, y, w, rowH, 3);
    ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.35);
    ctx.fill();
    for (let k = 0; k < m.sched.steps.length; k++) {
      const st = m.sched.steps[k];
      const nx = k + 1 < m.sched.steps.length ? m.sched.steps[k + 1].h : hMax;
      const a = x0 + (st.h / hMax) * w, b = x0 + (nx / hMax) * w;
      const bh = Math.max(2, (st.t[i] / m.pMax) * rowH);
      const past = st.h <= m.h;
      rr(ctx, a, y + rowH - bh, b - a, bh, 2);
      ctx.fillStyle = past ? col : mix(c.bgSurface, col, 0.5);
      ctx.fill();
    }
  }
  // the playhead
  const px = x0 + Math.max(0, Math.min(1, m.h / hMax)) * w;
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px, s.y + 4);
  ctx.lineTo(px, s.y + s.h - 4);
  ctx.stroke();
  const done = held.get('done', () => (m.running ? 'running' : m.h > 0 ? 'done' : 'idle'));
  pill(ctx, c, done, 650, s.y + s.h / 2, { bg: m.running ? c.accent : c.raised, ink: m.running ? undefined : c.label, size: 14, align: 'right' });
}

/** One stat tile: a small label and a big number that pops when it changes. */
export function drawTile(ctx, c, x, y, w, h, label, value, col, pop = 1) {
  rr(ctx, x, y + 4, w, h, 10);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = mix(c.bgSurface, col, 0.12);
  ctx.fill();
  pill(ctx, c, label, x + w / 2, y + 17, { bg: c.labelMuted, size: 14 });
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, Math.max(15, Math.round(30 * pop)), true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x + w / 2, y + 45);
}

export function tileRects() {
  const s = LAY.tiles;
  const n = 3, gap = 10;
  const w = (s.w - gap * (n - 1)) / n;
  return [0, 1, 2].map((i) => ({ x: s.x + i * (w + gap), y: s.y, w, h: s.h }));
}

/** A small padlock: the copies the what-if holds never get one of these off. */
export function drawPadlock(ctx, c, x, y, s, col, open = false) {
  const bw = 11 * s, bh = 9 * s;
  rr(ctx, x - bw / 2 + 1, y + 1, bw, bh, 2.5 * s);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  rr(ctx, x - bw / 2, y, bw, bh, 2.5 * s);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = open ? mix(col, c.bgSurface, 0.5) : col;
  ctx.lineWidth = 2.4 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (open) {
    ctx.moveTo(x - 3.2 * s, y - 0.5 * s);
    ctx.lineTo(x + 3.2 * s, y - 4.5 * s);
  } else {
    ctx.arc(x, y - 2.5 * s, 3.4 * s, Math.PI, 0);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y + bh * 0.5, 1.3 * s, 0, TAU);
  ctx.fillStyle = darken(col, 0.6);
  ctx.fill();
}

/** The master tape, drawn long and permanent, against a short fading strip. */
export function drawTape(ctx, c, x, y, w, col, o = {}) {
  const h = o.h ?? 12;
  rr(ctx, x, y + 2, w, h, 4.5);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 4.5);
  ctx.fillStyle = col;
  ctx.fill();
  const n = Math.max(2, Math.floor(w / 17));
  for (let i = 0; i < n; i++) {
    const px = x + 9 + i * ((w - 18) / n);
    ctx.beginPath();
    ctx.arc(px, y + h / 2, 3, 0, TAU);
    ctx.fillStyle = mix(col, c.bgDeep, 0.45);
    ctx.fill();
  }
  if (o.chained) {
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x + w + 4 + i * 6, y + 1);
      ctx.lineTo(x + w + 4 + i * 6, y + h - 1);
      ctx.stroke();
    }
  }
}

/** Ajji: retired biochemist, glasses and a bun, shoulders in a shawl. */
export function drawAjji(ctx, c, x, y, s, t) {
  const sk = lighten(mix(c.warning, c.waste, 0.32), 0.32);
  const cloth = c.s5;
  const bob = Math.sin(t * 1.7) * 1.2;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  // shawl
  ctx.beginPath();
  ctx.moveTo(-40, 0);
  ctx.quadraticCurveTo(-34, -40, 0, -42);
  ctx.quadraticCurveTo(34, -40, 40, 0);
  ctx.closePath();
  ctx.fillStyle = darken(cloth, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-40, -4);
  ctx.quadraticCurveTo(-34, -44, 0, -46);
  ctx.quadraticCurveTo(34, -44, 40, -4);
  ctx.closePath();
  ctx.fillStyle = cloth;
  ctx.fill();
  // head
  const hair = mix(c.labelMuted, c.waste, 0.3);
  ellipse(ctx, 0, -66, 25, 28);
  ctx.fillStyle = darken(sk, 0.3);
  ctx.fill();
  ellipse(ctx, 0, -68, 25, 28);
  ctx.fillStyle = sk;
  ctx.fill();
  ctx.strokeStyle = darken(sk, 0.55);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -68, 25, 28, 0, 0, TAU);
  ctx.stroke();
  // hair: a cap and a bun
  ctx.beginPath();
  ctx.arc(0, -70, 25, Math.PI * 1.03, Math.PI * 1.97);
  ctx.lineTo(0, -70);
  ctx.closePath();
  ctx.fillStyle = hair;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-26, -74, 12, 0, TAU);
  ctx.fillStyle = hair;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-26, -74, 12, 0, TAU);
  ctx.strokeStyle = darken(hair, 0.3);
  ctx.lineWidth = 2;
  ctx.stroke();
  // glasses
  ctx.strokeStyle = darken(cloth, 0.6);
  ctx.lineWidth = 2.5;
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(sgn * 9, -68, 8, 0, TAU);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-1, -68);
  ctx.lineTo(1, -68);
  ctx.stroke();
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(sgn * 9, -67, 2.4, 0, TAU);
    ctx.fillStyle = darken(sk, 0.75);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, -57, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(sk, 0.6);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

export { drawWall, drawCard };

// -- drawing: a one-gene panel, for the two-panel scenes ------------------------

/**
 * A panel showing one gene of a Cell: a tray of its copies, a protein bar with
 * the demand on it, and the two count chips. o:
 *   x, y, w, h   the panel box; the tray sits at (x+18, y+40, w-36, 104)
 *   m, i, held   the model, the gene index, the Held cache
 *   key          a prefix so two panels do not share held numbers
 *   accent       the colour of the panel's fittings
 *   sealed       true: the panel is shut, padlocked, not running
 */
export function drawPanel(ctx, c, o) {
  const { x, y, w, h, m, i, held, key = 'p' } = o;
  const accent = o.accent || geneCol(c, i);
  rr(ctx, x, y + 5, w, h, 14);
  ctx.fillStyle = darken(mix(c.bgSurface, accent, 0.12), 0.32);
  ctx.fill();
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = mix(c.bgSurface, accent, 0.12);
  ctx.fill();
  ctx.strokeStyle = alpha(accent, 0.55);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const x0 = x + 18, w0 = w - 36;
  // the tray
  const ty = y + 40, th = 104;
  rr(ctx, x0, ty + 4, w0, th, 10);
  ctx.fillStyle = darken(c.bgDeep, 0.2);
  ctx.fill();
  rr(ctx, x0, ty, w0, th, 10);
  ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.3);
  ctx.fill();
  const g = m.genes[i];
  const n = m.alive(i);
  const cnt = held.get(`${key}n`, () => `${n} alive`);
  pill(ctx, c, cnt, x0 + w0 - 4, ty + 16, { bg: c.raised, ink: c.label, size: 14, align: 'right' });
  const cols = 5, rows = Math.ceil(m.cap / cols);
  const sw = 30, sdx = Math.floor((w0 - 24) / cols), sdy = 15;
  const gx = x0 + (w0 - (cols * sdx - (sdx - sw))) / 2;
  for (let k = 0; k < m.cap; k++) {
    const cx = gx + (k % cols) * sdx;
    const cy = ty + 32 + Math.floor(k / cols) * sdy;
    if (cy + 8 > ty + th - 4) break;
    const s = g.slots[k];
    rr(ctx, cx, cy, sw, 7, 3.5);
    ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.5);
    ctx.fill();
    if (!s) continue;
    if (s.dead) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.gone / 0.35);
      ctx.beginPath();
      ctx.arc(cx + sw / 2, cy - 3, 5, 0, TAU);
      ctx.fillStyle = c.labelMuted;
      ctx.fill();
      ctx.restore();
      continue;
    }
    const k2 = m.hold === i ? 0.9 : Math.max(0, 1 - s.age / s.life);
    const ww = sw * (0.4 + 0.6 * k2);
    const off = (sw - ww) / 2;
    rr(ctx, cx + off, cy + 2, ww, 7, 3);
    ctx.fillStyle = darken(accent, 0.45);
    ctx.fill();
    rr(ctx, cx + off, cy, ww, 7, 3);
    ctx.fillStyle = mix(c.bgSurface, accent, 0.3 + 0.7 * k2);
    ctx.fill();
    if (m.hold === i) drawPadlock(ctx, c, cx + sw / 2, cy + 3, 0.6, c.warning);
    else if (k2 < 0.28) {
      ctx.strokeStyle = darken(accent, 0.6);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + off + ww - 8, cy + 1);
      ctx.lineTo(cx + off + ww - 3, cy + 6);
      ctx.moveTo(cx + off + ww - 3, cy + 1);
      ctx.lineTo(cx + off + ww - 8, cy + 6);
      ctx.stroke();
    }
  }
  // the protein bar, with the demand marked
  const by = ty + th + 12, bh = 44;
  rr(ctx, x0, by + 4, w0, bh, 10);
  ctx.fillStyle = darken(mix(c.bgSurface, accent, 0.08), 0.3);
  ctx.fill();
  rr(ctx, x0, by, w0, bh, 10);
  ctx.fillStyle = mix(c.bgSurface, accent, 0.08);
  ctx.fill();
  const tx = x0 + 12, tw = w0 - 24, tyy = by + 10, tth = bh - 20;
  rr(ctx, tx, tyy, tw, tth, 6);
  ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.42);
  ctx.fill();
  const zx = Math.max(0, (g.target - ON_TARGET) / m.pMax), zw = Math.min(1, (g.target + ON_TARGET) / m.pMax);
  if (zw > zx) {
    ctx.save();
    rr(ctx, tx, tyy, tw, tth, 6);
    ctx.clip();
    ctx.fillStyle = mix(c.bgDeep, c.warning, 0.2);
    ctx.fillRect(tx + tw * zx, tyy, tw * (zw - zx), tth);
    ctx.restore();
  }
  const fw = tw * m.level(i);
  if (fw > 2) {
    rr(ctx, tx, tyy + 3, fw, tth, 5);
    ctx.fillStyle = darken(accent, 0.35);
    ctx.fill();
    rr(ctx, tx, tyy, Math.max(4, fw - 2), tth - 4, 5);
    ctx.fillStyle = accent;
    ctx.fill();
    ellipse(ctx, tx + 8, tyy + 4, 6, 2, 0);
    ctx.fillStyle = lighten(accent, 0.55);
    ctx.fill();
  }
  const dx = tx + tw * Math.max(0, Math.min(1, g.target / m.pMax));
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 3;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(dx, by + 3);
  ctx.lineTo(dx, by + bh - 3);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(dx - 6, by + 2);
  ctx.lineTo(dx + 6, by + 2);
  ctx.lineTo(dx, by + 10);
  ctx.closePath();
  ctx.fillStyle = c.warning;
  ctx.fill();
  return { trayY: ty, trayH: th, barY: by, barH: bh, cx: x0 + w0 / 2, bottom: by + bh };
}

/** A small right-pointing flow arrow, to sit between two chips. */
export function drawFlowArrow(ctx, c, x, y, col, s = 1) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 7 * s, y);
  ctx.lineTo(x + 3 * s, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 8 * s, y);
  ctx.lineTo(x + 1 * s, y - 5 * s);
  ctx.lineTo(x + 1 * s, y + 5 * s);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
}

// APPEND-HERE
