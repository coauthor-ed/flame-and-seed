/**
 * ProofreaderKit - the Goldilocks population of L08-01-05 ("Goldilocks"):
 * the copying-error dial, a field of a thousand simple organisms, the world
 * that shifts now and then, and the drawings both ProofreaderScene presets
 * share. Not a scene: it exports no scene class.
 *
 * The model. Every number here is the scene's own and is logged in
 * GENERATION-LOG.md:
 *   tape          12,000 letters on one genome
 *   loci          12 conditions, 520 letters of the tape each
 *   a slip        one letter miscopied at random; most land outside the twelve
 *                 conditions and change nothing
 *   P_BREAK       0.004 - a slip in a condition breaks its protein, and a broken
 *                 condition costs two matches; the rest swap the letter over
 *   the world     reads 6 of the 12 conditions; a shift turns one of them over
 *   founders      one spelling, copied: a clone field, exactly as L08-01-04 left it
 *   R0, FLOOR     a well suited organism leaves 1.12 children; one that fits
 *                 nothing at all still leaves 0.75 of that
 *   a run         10,000 generations, 600 a second
 *
 * So a rate of one in a thousand puts twelve slips on every copy, six of them in
 * the conditions, and the field is gone before the world ever turns. One in a
 * hundred thousand or one in a million leaves most copies clean and a few with
 * one, and the field rides out all three shifts. Zero leaves the field with
 * nothing at all to turn to, and it empties at the first shift.
 */
import {
  W, H, mix, alpha, lighten, darken, font, mulberry32, rr, stadium, ellipse,
  pill, popAt, drawWall, drawCard, drawClockIcon, leader,
} from '../shared/StoryKit.js';

// -- the model numbers --------------------------------------------------------

export const LOCI = 12;              // conditions the tape carries
export const ACTIVE = 6;             // how many the world reads at a time
export const TAPE = 12000;           // letters on one genome
export const LOCUS_LETTERS = 520;    // letters in one locus
export const START_N = 1000;         // the field
export const N_MAX = 1000;           // what the dish will carry
export const RUN_GENS = 10000;       // ten thousand generations
export const GENS_PER_S = 600;       // 17 seconds for the whole run
export const SHIFT_AT = [2600, 5400, 8000];
export const P_BREAK = 0.004;        // a slip in a locus breaks its protein
export const SHIFT_LOCI = 1;          // conditions a shift turns over
export const R0 = 1.12;              // children per organism, perfectly suited
export const FLOOR = 0.75;           // the share it keeps when nothing fits
export const SHARPNESS = 4;          // how hard the world leans on a mismatch
export const FOUND_SEED = 20250815;
export const FIELD_COLS = 40;
export const FIELD_ROWS = 25;
export const FIELD_STEP = 20;        // generations between drawn field refreshes
export const SPELLINGS = 531441;     // 3^LOCI: every spelling a tape can carry

/** The dial: k is the rate, one letter in 10^k. k = 0 is a copier that never errs. */
export const RATES = [
  { k: 0, short: 'zero', long: 'zero: no slips ever' },
  { k: 1, short: '1 in 10', long: '1 in 10' },
  { k: 2, short: '1 in 100', long: '1 in 100' },
  { k: 3, short: '1 in a thousand', long: '1 in 1,000' },
  { k: 4, short: '1 in 10,000', long: '1 in 10,000' },
  { k: 5, short: '1 in 100,000', long: '1 in 100,000' },
  { k: 6, short: '1 in a million', long: '1 in 1,000,000' },
  { k: 7, short: '1 in 10 million', long: '1 in 10,000,000' },
  { k: 8, short: '1 in 100 million', long: '1 in 100,000,000' },
  { k: 9, short: '1 in a billion', long: '1 in 1,000,000,000' },
];

export const rateShort = (k) => (RATES[k] ? RATES[k].short : 'zero');
export const rateLong = (k) => (RATES[k] ? RATES[k].long : 'zero');

/** Short enough to sit in the narrow runs card. */
const TICKS = ['zero', '1 in 10', '1 in 100', '1 in 1,000', '1 in 10,000', '1 in 100,000',
  '1 in a million', '1 in 10 million', '1 in 100 million', '1 in a billion'];
export const rateTick = (k) => TICKS[k] ?? 'zero';

/** Slips a copy collects at rate k: on the whole tape, and in the loci. */
export const slipsPerCopy = (k) => (k <= 0 ? 0 : TAPE * Math.pow(10, -k));
export const locusSlipsPerCopy = (k) => (k <= 0 ? 0 : LOCI * LOCUS_LETTERS * Math.pow(10, -k));

function poisson(rnd, lam) {
  if (lam <= 0) return 0;
  if (lam > 12) {
    // Normal approximation, clamped: only reached at absurd rates.
    const u = Math.max(1e-6, rnd() + rnd() + rnd() - 1.5);
    return Math.max(0, Math.round(lam + Math.sqrt(lam) * u));
  }
  const l = Math.exp(-lam);
  let k = 0;
  let p = 1;
  do { k++; p *= rnd(); } while (p > l && k < 40);
  return k - 1;
}

/**
 * The population. One fixed field of START_N organisms, hard selection on the
 * world, and one copy of the tape per offspring with slips on it.
 */
export class Population {
  constructor(seed = FOUND_SEED) {
    this.a = new Uint8Array(N_MAX * LOCI);
    this.b = new Uint8Array(N_MAX * LOCI);
    this._cum = new Float64Array(N_MAX + 1);
    this._pick = new Int32Array(N_MAX + 1);
    this._field = new Uint8Array(SPELLINGS);   // which spellings the field holds
    this._touched = new Int32Array(SPELLINGS);
    this._touchedCount = 0;
    this._seen = new Set();
    this.shiftAt = SHIFT_AT.slice();
    this.runGens = RUN_GENS;
    this.reset(seed);
  }

  reset(seed = this.seed ?? FOUND_SEED) {
    this.seed = seed;
    this.rnd = mulberry32(seed);
    this.gen = 0;
    this.n = START_N;
    this.b.fill(0);              // the scratch buffers are generation-owned, not run-owned
    this._cum.fill(0);
    this._pick.fill(0);
    this.turned = [];
    this._nFit = 0;
    this.running = false;
    this.shifts = 0;
    this.shifting = 0;
    this.extinct = -1;
    this.founder = new Uint8Array(LOCI);
    for (let j = 0; j < LOCI; j++) this.founder[j] = this.rnd() < 0.5 ? 0 : 1;
    this.key = new Uint8Array(LOCI);
    this.active = new Uint8Array(LOCI);
    this._openWorld();
    this.prevActive = new Uint8Array(this.active);
    this.prevKey = new Uint8Array(this.key);
    this._seedField();
    this._seen.clear();
    this._seen.add(this._spell(this.a, 0));
    this.newSpellings = 0;
    this.spellings = 1;
    this.history = [];
    this._deadThisGen = 0;
    this._brokenTotal = 0;
    this._fitSum = START_N * ACTIVE;
    if (this._field) {
      for (let i = 0; i < this._touchedCount; i++) {
        this._field[this._touched[i]] = 0;
        this._touched[i] = 0;
      }
    }
    this._touchedCount = 0;
    this._pushHistory();
  }

  _seedField() {
    for (let i = 0; i < START_N; i++) this.a.set(this.founder, i * LOCI);
  }

  setRate(k) {
    this.k = Math.max(0, Math.min(RATES.length - 1, k | 0));
  }

  /** How long this scene's run is, and when its world shifts. */
  configure(o) {
    if (o.shiftAt) this.shiftAt = o.shiftAt.slice();
    if (o.gens) this.runGens = o.gens;
    return this;
  }

  /** Begin a fresh run at rate k (the current rate when k is left out). */
  run(k) {
    if (k != null) this.setRate(k);
    this.reset(this.seed);
    this.running = true;
  }

  get slips() { return slipsPerCopy(this.k); }
  get locusSlips() { return locusSlipsPerCopy(this.k); }
  get done() { return !this.running; }

  _spell(buf, i) {
    let v = 0;
    const o = i * LOCI;
    for (let j = LOCI - 1; j >= 0; j--) v = v * 3 + buf[o + j];
    return v;
  }

  /** Matches among the conditions the world reads now, less the broken ones. */
  _fit(buf, i) {
    const o = i * LOCI;
    const k = this.key;
    const a = this.active;
    let m = 0;
    for (let j = 0; j < LOCI; j++) {
      const v = buf[o + j];
      if (v > 1) m -= a[j] ? 2 : 1;
      else if (a[j] && v === k[j]) m++;
    }
    return m;
  }

  /** The first world reads six of the twelve, and suits the founders exactly. */
  _openWorld() {
    this.active.fill(0);
    for (let j = 0; j < LOCI; j++) this.key[j] = this.founder[j];
    const order = [];
    for (let j = 0; j < LOCI; j++) order.push(j);
    for (let i = order.length - 1; i > 0; i--) {
      const r = (this.rnd() * (i + 1)) | 0;
      const t = order[i]; order[i] = order[r]; order[r] = t;
    }
    for (let i = 0; i < ACTIVE; i++) this.active[order[i]] = 1;
  }

  /**
   * The world shifts: one of the six conditions it reads turns over. The spelling
   * the field was built on is now wrong at that locus, so every organism drops a
   * step at once - and the only ones that keep their step are the few whose tape
   * already said the other thing, from a slip that got through earlier.
   */
  _shift() {
    this.prevKey = new Uint8Array(this.key);
    const act = [];
    for (let j = 0; j < LOCI; j++) if (this.active[j]) act.push(j);
    for (let i = act.length - 1; i > 0; i--) {
      const r = (this.rnd() * (i + 1)) | 0;
      const t = act[i]; act[i] = act[r]; act[r] = t;
    }
    this.turned = act.slice(0, SHIFT_LOCI);
    for (const j of this.turned) this.key[j] ^= 1;
    this.shifts++;
    this.shifting = 1;
  }

  /** One generation. Returns 'shift' on the generation the world moves. */
  step() {
    if (!this.running) return null;
    this.gen++;
    if (this.shifting > 0) this.shifting = Math.max(0, this.shifting - 0.004);
    let event = null;
    if (this.shifts < this.shiftAt.length && this.gen >= this.shiftAt[this.shifts]) {
      this._shift();
      event = 'shift';
    }
    const { a, b, _cum: cum } = this;
    const n = this.n;
    let nv = 0;
    let fitSum = 0;
    let broken = 0;
    let births = 0;
    for (let i = 0; i < n; i++) {
      const f = this._fit(a, i);
      const o = i * LOCI;
      for (let j = 0; j < LOCI; j++) if (this.active[j] && a[o + j] > 1) broken++;
      const m = f < 0 ? 0 : f > ACTIVE ? ACTIVE : f;
      const w = FLOOR + (1 - FLOOR) * Math.pow(m / ACTIVE, SHARPNESS);
      fitSum += f;
      births += R0 * w;
      cum[nv] = w;
      this._pick[nv] = i;
      nv++;
      if (nv > 1) cum[nv - 1] += cum[nv - 2];
    }
    this._deadThisGen = broken;
    this._fitSum = fitSum;
    this._brokenTotal = broken;
    this._nFit = nv;
    let kids = Math.floor(births + this.rnd());
    if (kids > N_MAX) kids = N_MAX;
    if (kids < 1 || n < 20) {
      this.running = false;
      this.n = 0;
      this.extinct = this.gen;
      this._pushHistory();
      return 'extinct';
    }
    const total = cum[nv - 1];
    const lam = this.locusSlips;
    const rnd = this.rnd;
    for (let c = 0; c < kids; c++) {
      let u = rnd() * total;
      let lo = 0;
      let hi = nv - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cum[mid] < u) lo = mid + 1; else hi = mid;
      }
      const src = this._pick[lo] * LOCI;
      const dst = c * LOCI;
      for (let j = 0; j < LOCI; j++) b[dst + j] = a[src + j];
      const slips = poisson(rnd, lam);
      for (let s = 0; s < slips; s++) {
        const j = (rnd() * LOCI) | 0;
        if (rnd() < P_BREAK) b[dst + j] = 2;
        else b[dst + j] = b[dst + j] > 1 ? (rnd() < 0.5 ? 0 : 1) : 1 - b[dst + j];
      }
    }
    this.a = b;
    this.b = a;
    this.n = kids;
    if (this.gen % FIELD_STEP === 0) this._countSpellings();
    if (this.gen % FIELD_STEP === 0) this._pushHistory();
    if (this.gen >= this.runGens) {
      this.running = false;
      this._pushHistory();
      return event || 'end';
    }
    return event;
  }

  /** Distinct spellings in the field, and how many are new since the founders. */
  _countSpellings() {
    const arr = this._field;
    const touched = this._touched;
    for (let i = 0; i < this._touchedCount; i++) arr[touched[i]] = 0;
    let nt = 0;
    for (let i = 0; i < this.n; i++) {
      const s = this._spell(this.a, i);
      if (!arr[s]) { arr[s] = 1; touched[nt++] = s; }
      if (!this._seen.has(s)) { this._seen.add(s); this.newSpellings++; }
    }
    this._touchedCount = nt;
    this.spellings = nt;
  }

  /** 1 when that spelling is in the field right now, 0 when it is not. */
  inField(spell) {
    return this._field ? this._field[spell] : 0;
  }

  /** The spelling index of individual i, for the field drawing. */
  spellOf(i) {
    return this._spell(this.a, i);
  }

  /** How well individual i suits the world right now, 0..ACTIVE. */
  fitOf(i) {
    return this._fit(this.a, i);
  }

  _pushHistory() {
    this.history.push({ gen: this.gen, n: this.n, fit: this.meanFit, spell: this.spellings ?? 1 });
  }

  /** Average matches of the living, out of LOCI. */
  get meanFit() { return this.n ? this._fitSum / this.n / ACTIVE : 0; }

  /** Alive if it got through every shift with people left. */
  get survived() { return this.shifts >= this.shiftAt.length && this.n > 0; }
}

// -- layout ---------------------------------------------------------------------
// One 680x520 design space, shared by both presets.

export const BOX = {
  field: { x: 20, y: 46, w: 440, h: 272 },
  curve: { x: 20, y: 322, w: 440, h: 116 },
  read: { x: 474, y: 46, w: 186, h: 158 },
  world: { x: 474, y: 214, w: 186, h: 104 },
  runs: { x: 474, y: 328, w: 186, h: 110 },
};

/** Colour of one organism: how well its tape suits the world right now. */
export function fitColour(c, m) {
  if (m >= ACTIVE) return c.good;
  if (m === ACTIVE - 1) return mix(c.good, c.s2, 0.45);
  if (m === ACTIVE - 2) return c.s2;
  if (m === ACTIVE - 3) return mix(c.s2, c.warning, 0.5);
  return c.warning;
}

/** A panel with the house lift, used for the dish, the plot and the cards. */
export function panel(ctx, c, b, r = 11) {
  rr(ctx, b.x, b.y + 4, b.w, b.h, r);
  ctx.fillStyle = darken(c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, r);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.85);
  ctx.lineWidth = 2;
  ctx.stroke();
}

/**
 * The dish: a culture plate seen from above, a grid of organisms. One cell is
 * one organism, so a clone field is a field of one colour and a population that
 * carries variation is a field with a few bright ones in it.
 */
export function drawDish(ctx, c, pop, t) {
  const b = BOX.field;
  panel(ctx, c, b);
  rr(ctx, b.x + 5, b.y + 5, b.w - 10, b.h - 10, 8);
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.10);
  ctx.fill();
  const cw = (b.w - 14) / FIELD_COLS;
  const ch = (b.h - 14) / FIELD_ROWS;
  const ox = b.x + 7;
  const oy = b.y + 7;
  const a = pop.a;
  const n = pop.n;
  for (let i = 0; i < n; i++) {
    const col = i % FIELD_COLS;
    const row = (i / FIELD_COLS) | 0;
    const x = ox + col * cw + cw / 2;
    const y = oy + row * ch + ch / 2;
    const m = pop.fitOf(i);
    const col2 = fitColour(c, m);
    const r = 3.6;
    ctx.beginPath();
    ctx.arc(x, y + 1.3, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col2, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = col2;
    ctx.fill();
  }
  // The glass rim catches the light.
  ctx.strokeStyle = alpha(c.glass, 0.5);
  ctx.lineWidth = 2;
  rr(ctx, b.x + 4, b.y + 4, b.w - 8, b.h - 8, 9);
  ctx.stroke();
  if (n === 0) {
    const bob = 1 + 0.02 * Math.sin(t * 2);
    pill(ctx, c, 'gone', b.x + b.w / 2, b.y + b.h / 2, { bg: c.bad, size: 22, scale: bob });
  }
}

/**
 * The spellings trace is on a scale of its own, and that scale is printed on
 * its pill: the top of the dashed line is this number of distinct spellings, so
 * it is never read against the population axis. A plain running maximum would
 * pin the line to the top of the panel at every new high, which reads as a flat
 * maximum instead of variation accumulating, so the maximum is rounded up to a
 * round number and the line keeps headroom above it.
 */
const SPELL_STEPS = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];

function spellScale(h) {
  let m = 10;
  for (let i = 0; i < h.length; i++) if (h[i].spell > m) m = h[i].spell;
  for (const s of SPELL_STEPS) if (m <= s) return s;
  return m;
}

/** The plot: population against generation, with the shifts marked. */
export function drawCurve(ctx, c, pop, o = {}) {
  const b = BOX.curve;
  panel(ctx, c, b);
  const px = b.x + 12;
  const py = b.y + 30;
  const pw = b.w - 24;
  const ph = b.h - 48;
  const h = pop.history;
  const sy = spellScale(h);
  pill(ctx, c, 'population', b.x + 12, b.y + 14, { bg: c.good, size: 13, align: 'left' });
  pill(ctx, c, `spellings \u00b7 ${sy.toLocaleString('en-IN')}`, b.x + b.w - 16, b.y + 14, { bg: c.s1, size: 13, align: 'right' });
  const gens = pop.runGens;
  const gx = (g) => px + (g / gens) * pw;
  const gy = (v) => py + ph - (v / N_MAX) * ph;
  // the curve itself
  if (h.length > 1) {
    ctx.beginPath();
    ctx.moveTo(gx(h[0].gen), gy(h[0].n));
    for (let i = 1; i < h.length; i++) ctx.lineTo(gx(h[i].gen), gy(h[i].n));
    ctx.lineTo(gx(h[h.length - 1].gen), py + ph);
    ctx.lineTo(gx(h[0].gen), py + ph);
    ctx.closePath();
    ctx.fillStyle = mix(c.bgSurface, c.good, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(gx(h[0].gen), gy(h[0].n));
    for (let i = 1; i < h.length; i++) ctx.lineTo(gx(h[i].gen), gy(h[i].n));
    ctx.strokeStyle = c.good;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  // the number of spellings in the dish, on the scale printed on its pill
  if (h.length > 1) {
    ctx.beginPath();
    ctx.moveTo(gx(h[0].gen), py + ph - Math.min(1, h[0].spell / sy) * ph);
    for (let i = 1; i < h.length; i++) {
      ctx.lineTo(gx(h[i].gen), py + ph - Math.min(1, h[i].spell / sy) * ph);
    }
    ctx.strokeStyle = c.s1;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // shift marks
  pop.shiftAt.forEach((g, i) => {
    if (g > gens) return;
    ctx.strokeStyle = alpha(c.warning, 0.55);
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(gx(g), py + 12);
    ctx.lineTo(gx(g), py + ph);
    ctx.stroke();
    ctx.setLineDash([]);
    pill(ctx, c, `s${i + 1}`, gx(g), py + 12, { bg: c.warning, size: 12 });
  });
  // where the run is now
  if (o.showNow !== false) {
    const nx = gx(pop.gen);
    ctx.strokeStyle = alpha(c.accent, 0.9);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(nx, py + 12);
    ctx.lineTo(nx, py + ph);
    ctx.stroke();
  }
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 13);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('0', px, py + ph + 11);
  ctx.textAlign = 'right';
  ctx.fillText(`${gens.toLocaleString('en-IN')} generations`, px + pw, py + ph + 11);
}

/** The world: twelve conditions, the six the world is reading lit up. */
export function drawWorld(ctx, c, pop, t) {
  const b = BOX.world;
  panel(ctx, c, b);
  pill(ctx, c, 'the world', b.x + 12, b.y + 14, { bg: c.labelMuted, size: 14, align: 'left' });
  const cols = 6;
  const cw = (b.w - 28) / cols;
  const ch = 28;
  for (let j = 0; j < LOCI; j++) {
    const cx = b.x + 14 + (j % cols) * cw + cw / 2;
    const cy = b.y + 44 + ((j / cols) | 0) * ch;
    const live = pop.active[j];
    const on = pop.a.length && pop.key[j] === 1;
    const flash = pop.shifting > 0 && pop.turned?.includes(j);
    const r = 9;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgSurface, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = live ? (flash ? c.warning : on ? c.s1 : c.s4) : alpha(c.labelMuted, 0.22);
    ctx.fill();
    if (live) {
      ctx.beginPath();
      ctx.arc(cx - 2.6, cy - 2.8, 3, 0, Math.PI * 2);
      ctx.fillStyle = lighten(live ? (flash ? c.warning : on ? c.s1 : c.s4) : c.labelMuted, 0.55);
      ctx.fill();
    }
  }
}

/** Readouts: how many, how well, how many spellings. */
export function drawRead(ctx, c, pop, o = {}) {
  const b = BOX.read;
  panel(ctx, c, b);
  pill(ctx, c, 'the field', b.x + 12, b.y + 14, { bg: c.labelMuted, size: 14, align: 'left' });
  const n = o.n;
  ctx.fillStyle = pop.n ? c.label : c.bad;
  ctx.font = font(c, 800, 30, true);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(n, b.x + 14, b.y + 44);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.fillText(pop.extinct >= 0 ? 'organisms left' : 'organisms', b.x + 14, b.y + 78);
  const rows = [
    ['fitness', o.fit],
    ['spellings', o.spell],
    ['new spellings', String(pop.newSpellings)],
  ];
  rows.forEach((r, i) => {
    const y = b.y + 100 + i * 20;
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.fillText(r[0], b.x + 14, y);
    ctx.fillStyle = i === 1 && pop.spellings <= 1 ? c.warning : c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'right';
    ctx.fillText(r[1], b.x + b.w - 14, y);
  });
}

/**
 * A filled dot carrying a drawn tick (`live`) or cross. The mark is stroked, not
 * typed: the U+2713 / U+2717 code points live in the dingbats block, and a font
 * stack with no glyph for them renders an empty box.
 */
export function markBadge(ctx, c, x, y, ok, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = ok ? c.good : c.bad;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = Math.max(1.8, r * 0.36);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.45, y);
    ctx.lineTo(x - r * 0.13, y + r * 0.36);
    ctx.lineTo(x + r * 0.47, y - r * 0.34);
  } else {
    ctx.moveTo(x - r * 0.34, y - r * 0.34);
    ctx.lineTo(x + r * 0.34, y + r * 0.34);
    ctx.moveTo(x + r * 0.34, y - r * 0.34);
    ctx.lineTo(x - r * 0.34, y + r * 0.34);
  }
  ctx.stroke();
  ctx.restore();
}

/** The ladder: every rate the dial offers, and what it did. */
export function drawLadder(ctx, c, o) {
  const x = o.x;
  const y = o.y;
  const w = o.w;
  const h = 13;
  const n = RATES.length;
  const cell = w / n;
  const band = o.band;
  rr(ctx, x, y + 3, w, h, 6);
  ctx.fillStyle = darken(c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, x, y, w, h, 6);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.35);
  ctx.fill();
  if (band) {
    const i0 = Math.min(band[0], band[1]);
    const i1 = Math.max(band[0], band[1]);
    rr(ctx, x + i0 * cell, y, (i1 - i0 + 1) * cell, h, 6);
    ctx.fillStyle = mix(c.bgSurface, c.good, 0.55);
    ctx.fill();
  }
  for (let k = 0; k < n; k++) {
    const done = o.tried[k];
    if (!done) continue;
    const cx = x + k * cell + cell / 2;
    // The mark is drawn as strokes, never as the U+2713 / U+2717 characters:
    // those code points live in the dingbats block, and a font stack with no
    // glyph for them renders an empty box, so "this one is live" would ride on
    // colour alone.
    markBadge(ctx, c, cx, y + h / 2 + 0.5, done === 'live', 5.5);
  }
  if (o.at != null) {
    const cx = x + o.at * cell + cell / 2;
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, y - 4);
    ctx.lineTo(cx, y + h + 4);
    ctx.stroke();
  }
}

/** One tape: twelve gene marks, the six the world is reading picked out. */
export function drawTape(ctx, c, pop, x, y, w, h) {
  const cols = LOCI;
  const cw = w / cols;
  for (let j = 0; j < cols; j++) {
    const bx = x + j * cw;
    const live = pop.active[j];
    rr(ctx, bx + 1, y + 1, cw - 2, h - 2, 3);
    ctx.fillStyle = live ? mix(c.bgDeep, c.s1, 0.5) : mix(c.bgDeep, c.stroke, 0.35);
    ctx.fill();
  }
}
