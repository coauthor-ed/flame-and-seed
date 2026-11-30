/**
 * MeiosisKit - L08-03-01 ("Half"): the one cell behind all three
 * MeiosisShuffleScene presets, and every part they share - the microscope
 * field, the cell with its face, a homologous pair drawn as two rods of one
 * colour, the halving dance and the mitosis version of it, the tray of gametes
 * the learner checks one by one, and the field of pots the what-if watches
 * shrink. No scene class lives here.
 *
 * THE MODEL. One plant cell with `pairs` homologous pairs, so 2 x pairs
 * chromosomes, drawn two to a row. Chromosome p of the pair `which` (0 the one
 * from the mother, 1 the one from the father) is one rod. Both rods of a pair
 * are the SAME colour, because a pair is the same pair; which parent a rod came
 * from is told by its place, and on the explain slide by its letter.
 *
 *   'mitosis'  every rod gains a sister copy. The cell pinches, one sister to
 *              each side, so both sex cells carry the WHOLE set: 2 x pairs
 *              chromosomes each, and a child with 2 x that.
 *   'halving'  the pairs line up across the middle, and out of each pair one rod
 *              walks left and the other right. Each sex cell gets ONE of every
 *              pair: `pairs` chromosomes, and a child back at 2 x pairs.
 *
 * The honest world is 'halving'. The mitosis world is Kabir's answer on slide
 * s01, and putting the two side by side is what slides s02 and s03 ask for.
 *
 * NUMBERS. A moong (mung) cell has 22 chromosomes, eleven pairs, and a human
 * 23 pairs - all three from slide s03's Lens line. The drawn cell is Kabir's
 * toy cell of TWO pairs, four chromosomes, because that is what the Lens line
 * says is drawn. The what-if cell is three pairs, six chromosomes, because a
 * random half of a two-pair cell is one of each pair two times in three, and
 * the slide's "none of those sprouts" would be a lie at that size. Real odds: a
 * random half is one of each pair 2^n of C(2n,n), so 8 in 20 at three pairs,
 * but a SEED is viable only when every pair totals two across its two sex
 * cells, which is 88 of the 400 pairings, about one seed in five, and about
 * 1 in 6,600 at a moong's eleven. Colours from theme tokens only.
 */
import {
  mix, alpha, lighten, darken, font, rr, ellipse, mulberry32, outBack, drawCard,
} from '../shared/StoryKit.js';
import {
  drawField, drawBench, drawChrom, drawEnvelope, drawStepBadge, drawCell,
} from '../L08-01-03/MitosisKit.js';
import { drawCellFace } from '../L05-03-01/MacrophageKit.js';
import { seedCoat, rootColor, leafColor } from '../L00-01-03/SeedKit.js';

// -- Glyphs as escapes, so this file stays pure ASCII --------------------------

export const TIMES = String.fromCharCode(215);    // multiplication sign
export const ARROW = String.fromCharCode(8594);   // right arrow
export const TICK = String.fromCharCode(10003);   // tick
export const CROSS = String.fromCharCode(10007);  // cross

// -- The numbers ---------------------------------------------------------------

export const N_PAIRS = 2;                         // the drawn cell: two pairs, four chromosomes
export const N_PAIRS_W = 3;                       // the what-if cell: three pairs, six
export const PAIR_KEYS = ['s1', 's2', 's3'];
export const pairCol = (c, i) => c[PAIR_KEYS[i % PAIR_KEYS.length]];
export const MOONG = { chrom: 22, pairs: 11 };
export const HUMAN = { chrom: 46, pairs: 23 };

/** The whole set a sex cell made the honest way carries. */
export const gameteN = (pairs, mode) => (mode === 'mitosis' ? pairs * 2 : pairs);
/** What a child made from two of them carries. */
export const childN = (pairs, mode) => (mode === 'mitosis' ? pairs * 4 : pairs * 2);
/**
 * The child count of generation g (1, 2, 3). Meiosis holds it steady, because a
 * child of the halving dance carries the full set again and hands out half of it
 * a second time. Mitosis doubles it every generation, which is Kabir's answer.
 */
export const genN = (pairs, mode, g) => (mode === 'mitosis' ? childN(pairs, mode) * 2 ** (g - 1) : childN(pairs, mode));

/** The one cell the observe and explain scenes look down the eyepiece at. */
export const CELL_A = { x: 190, y: 228, rx: 118, ry: 100 };
/** The three cells the what-if watches: a plant cell, a sex cell, a seed. */
export const TRIPLE = {
  plant: { x: 182, y: 152, rx: 76, ry: 64 },
  gam: { x: 388, y: 152, rx: 58, ry: 52 },
  seed: { x: 578, y: 152, rx: 56, ry: 50 },
};

const ROD_W = 18;
const ROD_L = 30;
const ROD_L_X = 40;            // a sister pair, crossed, before it is pulled apart
const LOBE = 0.52;             // how far a pinched cell's two lobes sit from its middle

/** Where n rods stand inside a cell: two to a row, the rows down the middle. */
export function gridXY(n) {
  const per = 2;
  const rows = Math.max(1, Math.ceil(n / per));
  const ys = { 1: [0], 2: [-30, 30], 3: [-58, 0, 58], 4: [-72, -24, 24, 72], 5: [-92, -46, 0, 46, 92] };
  const rowY = ys[rows] || ys[5];
  const out = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / per), col = i % per;
    const inRow = Math.min(per, n - r * per);
    out.push({ x: (col - (inRow - 1) / 2) * 62, y: rowY[r] || 0 });
  }
  return out;
}

/** Where the rods sit before the dance: loose in the nucleus, clear of the face. */
const SCATTER = [{ x: -52, y: 8 }, { x: 6, y: -6 }, { x: -30, y: 56 },
  { x: 44, y: 44 }, { x: -64, y: -16 }, { x: 60, y: 20 }];

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, u) => a + (b - a) * u;

// -- The one division -----------------------------------------------------------

/**
 * One cell making sex cells, and then a child. reset() lays the chromosomes
 * loose in the nucleus and waits; make() plays the division for the mode in
 * hand; fertilise() joins the two sex cells back into one child. step() returns
 * the name of the moment that just happened, so the scene can log and pop.
 */
export class MeiosisRun {
  constructor(pairs = N_PAIRS, cell = CELL_A) {
    this.pairs = pairs;
    this.cell = cell;
    this.reset('halving');
  }

  reset(mode = 'halving', seed = 6101) {
    this.mode = mode;
    this.rnd = mulberry32(seed);
    // which member of each pair walks left, decided once, so a replay of the
    // same seed gives the same sex cells
    this.pick = [];
    for (let p = 0; p < this.pairs; p++) this.pick.push(this.rnd() < 0.5 ? 0 : 1);
    const list = [];
    for (let p = 0; p < this.pairs; p++) {
      for (let w = 0; w < 2; w++) {
        if (mode === 'mitosis') { list.push({ p, w, cp: 0 }); list.push({ p, w, cp: 1 }); }
        else list.push({ p, w, cp: 0, side: this.pick[p] === w ? 0 : 1 });
      }
    }
    this.rods = list.map((r) => ({ ...r, x: 0, y: 0, ang: 0, len: ROD_L }));
    this.state = 'idle';       // idle | dividing | made | joining | joined
    this.phase = '';
    this.t = 0;
    this.dur = 1;
    this.splitD = 0;
    this._anchors();
    this._pose();
    return this;
  }

  get busy() { return this.state === 'dividing' || this.state === 'joining'; }
  /** What the cell is doing right now, for the chip on the bench. */
  get chip() {
    if (this.state === 'idle') return 'the cell, waiting';
    if (this.state === 'made') return 'two sex cells';
    if (this.state === 'joined') return 'one child';
    if (this.state === 'joining') return 'the two halves join';
    if (this.phase === 'copy') return 'each rod makes a copy';
    if (this.phase === 'line') return 'the pairs line up';
    return 'the pairs separate';
  }
  get gameteCount() { return gameteN(this.pairs, this.mode); }
  get childCount() { return childN(this.pairs, this.mode); }

  /** Start the division. False when there is nothing to divide. */
  make() {
    if (this.state !== 'idle') return false;
    this.state = 'dividing';
    this.phase = this.mode === 'mitosis' ? 'copy' : 'line';
    this.dur = this.mode === 'mitosis' ? 0.85 : 0.7;
    this.t = 0;
    return true;
  }

  /** The whole division with no animation: straight to the child. */
  finish() {
    this.reset(this.mode);
    this.make();
    for (let i = 0; i < 8 && this.busy; i++) this.step(this.dur);
    this.fertilise();
    for (let i = 0; i < 8 && this.busy; i++) this.step(this.dur);
    return this;
  }

  /** Join the two sex cells into one child. */
  fertilise() {
    if (this.state !== 'made') return false;
    this.state = 'joining';
    this.dur = 0.95;
    this.t = 0;
    return true;
  }

  step(d) {
    let ended = null;
    if (this.busy) {
      this.t = Math.min(this.dur, this.t + d);
      this._pose();
      if (this.t >= this.dur) {
        if (this.state === 'dividing') {
          if (this.phase === 'copy' || this.phase === 'line') { this.phase = 'pull'; this.dur = 1.05; this.t = 0; }
          else { this.state = 'made'; ended = 'made'; }
        } else { this.state = 'joined'; ended = 'joined'; }
      }
    } else this._pose();
    return ended;
  }

  /** The places every rod can be, all in cell-relative coordinates. */
  _anchors() {
    const n2 = this.pairs * 2;
    const mitosis = this.mode === 'mitosis';
    this.aHome = this.rods.map((r) => SCATTER[r.p * 2 + r.w] || { x: 0, y: 0 });
    const line = gridXY(n2);
    this.aLine = this.rods.map((r) => line[r.p * 2 + r.w]);
    const gam = gridXY(mitosis ? n2 : this.pairs);
    const child = gridXY(this.rods.length);
    this.rods.forEach((r, i) => {
      const side = mitosis ? r.cp : r.side;
      const j = mitosis ? r.p * 2 + r.w : r.p;
      r.aGam = { x: side * LOBE * this.cell.rx + gam[j].x, y: gam[j].y };
      r.aChild = child[i];
    });
  }

  _pose() {
    const dividing = this.state === 'dividing';
    const joining = this.state === 'joining';
    const e = dividing || joining ? clamp01(this.t / this.dur) : this.state === 'made' ? 1 : 0;
    const mitosis = this.mode === 'mitosis';
    let A, B, split;
    if (this.state === 'idle') { A = this.aHome; B = this.aHome; split = 0; }
    else if (dividing && (this.phase === 'copy' || this.phase === 'line')) { A = this.aHome; B = this.aLine; split = 0; }
    else if (dividing || this.state === 'made') { A = this.aLine; B = this.rods.map((r) => r.aGam); split = 1; }
    else if (joining) { A = this.rods.map((r) => r.aGam); B = this.rods.map((r) => r.aChild); split = 1; }
    else { A = this.rods.map((r) => r.aChild); B = this.rods.map((r) => r.aChild); split = 0; }
    this.splitD = split;
    for (let i = 0; i < this.rods.length; i++) {
      const r = this.rods[i];
      r.x = lerp(A[i].x, B[i].x, e);
      r.y = lerp(A[i].y, B[i].y, e);
      // the sisters cross only while they are still joined at the centromere
      const joined = mitosis && (this.state === 'idle'
        || (this.phase === 'copy') || (this.phase === 'line')
        || (this.phase === 'pull' && e < 0.55));
      r.ang = joined ? (r.cp ? 0.55 : -0.55) : 0;
      r.len = joined ? ROD_L_X : ROD_L;
    }
  }
}

/** The cell as the model stands it, with every chromosome in it. */
export function drawRun(ctx, c, run, t) {
  const C = run.cell;
  const mood = run.state === 'made' || run.state === 'joined'
    ? (run.mode === 'halving' ? 'full' : 'hunt')
    : run.phase === 'pull' ? 'grip' : 'full';
  drawCell(ctx, c, C.x, C.y, C.rx, C.ry, { split: run.splitD, face: null, t, ph: 0 });
  // the nuclear envelope, only while the chromosomes are still inside it
  if (run.splitD < 0.35) {
    const k = 1 - run.splitD / 0.35;
    drawEnvelope(ctx, c, C.x, C.y, C.rx * 0.6 * (0.72 + 0.28 * k), k, { two: false });
  }
  // the face is drawn first, so a chromosome is never hidden behind an eye
  if (run.splitD < 0.3) drawCellFace(ctx, c, C.x - C.rx * 0.5, C.y - C.ry * 0.62, 19, mood, t);
  else {
    for (const s of [-1, 1]) drawCellFace(ctx, c, C.x + s * run.splitD * LOBE * C.rx, C.y - C.ry * 0.44, 17, mood, t);
  }
  for (const r of run.rods) {
    drawChrom(ctx, c, C.x + r.x, C.y + r.y, pairCol(c, r.p), { len: r.len, w: ROD_W, ang: r.ang, ph: r.p });
  }
}

// -- A sex cell, on its own -------------------------------------------------------

/** A sex cell's set: a list of pair indices, a repeat meaning two of that pair. */
export function gameteSet(pairs, mode) {
  const s = [];
  for (let p = 0; p < pairs; p++) mode === 'mitosis' ? s.push(p, p) : s.push(p);
  return s;
}

const counts = (sets, pairs) => {
  const n = new Array(pairs).fill(0);
  for (const s of sets) for (const p of s) n[p]++;
  return n;
};

/** Is this sex cell one of every pair, no more and no fewer? */
export const gameteOk = (set, pairs) => counts([set], pairs).every((v) => v === 1);

/** What to call a sex cell on a chip: a label, never a sentence. */
export const gameteChip = (set, pairs) => {
  const n = counts([set], pairs);
  if (n.every((v) => v === 1)) return 'one of each pair';
  const two = n.findIndex((v) => v > 1), none = n.findIndex((v) => v === 0);
  if (two >= 0 && none >= 0) return 'two of one, none of another';
  return 'both of every pair';
};

/** What to call the child of two of them. */
export function childChip(a, b, pairs, mode) {
  if (mode !== 'on') return 'pairs all matched';
  const n = counts([a, b], pairs);
  const hi = Math.max(...n);
  if (hi >= 3) return `carrying ${hi} of one`;
  if (n.some((v) => v === 0)) return 'a pair missing';
  return 'pairs all matched';
}

/** One sex cell as a small round cell with its own chromosomes, for the tray. */
export function drawGamete(ctx, c, x, y, r, set, pairs, t, o = {}) {
  const s = o.scale ?? 0.8;
  const face = { x, y: y - r * 0.56, s: r * 0.36 };
  drawCell(ctx, c, x, y, r, r * 0.88, { face: null, t, ph: o.ph ?? 0 });
  const g = gridXY(set.length);
  for (let i = 0; i < set.length; i++) {
    drawChrom(ctx, c, x + g[i].x * s, y + g[i].y * s + (o.dy ?? 10), pairCol(c, set[i]),
      { len: ROD_L * s, w: ROD_W * s, ph: set[i] });
  }
  drawCellFace(ctx, c, face.x, face.y, face.s, gameteOk(set, pairs) ? 'full' : 'grip', t, o.ph ?? 0);
  if (o.badge != null) drawStepBadge(ctx, c, x, y - r - 10, o.badge);
}

// -- The what-if's field ---------------------------------------------------------

export const FIELD = { y: 442, n: 15, x0: 92, pitch: 39, potW: 27, potH: 19 };
/** The seed the field's odds were fixed with: 15 sown, 3 up, then 3 sown, 1 up, then 1 sown, none. */
export const FIELD_SEED = 6;
const CELLS = 1.7;                                  // s: the one division the learner watches
const RESOLVE = 0.5;                                // s: before the first seed is scored

const matched = (a, b, pairs) => counts([a, b], pairs).every((v) => v === 2);

/** A random half of the set by count alone: shuffle every rod, take the first half. */
function halfByCount(rnd, pairs) {
  const pool = [];
  for (let p = 0; p < pairs; p++) pool.push(p, p);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
  }
  return pool.slice(0, pairs);
}

/**
 * A crop of plants and three generations of the seeds they make. Off, every
 * seed is viable and the field never thins. On, each sex cell is a random half
 * of the set by count alone, so a seed is viable only when every pair totals two
 * across its two halves: 88 of the 400 pairings here, about one seed in five,
 * and about 1 in 6,600 in a moong's eleven pairs.
 *
 * step() walks one 'cell' (the division the learner watches) and then a 'wave'
 * per generation, ending on 'done'. Each wave keeps its own list of seeds, so
 * the field can show fifteen sown and the three that came up, then thin to
 * those three, sow their seeds, and thin again.
 */
export class FieldRun {
  constructor(pairs = N_PAIRS_W, plants = FIELD.n, seed = FIELD_SEED) {
    this.pairs = pairs;
    this.plants = plants;
    this.seed = seed;
    this.reset();
  }

  reset() {
    this.rnd = mulberry32(this.seed);
    this.mode = 'off';
    this.wave = 0;
    this.alive = this.plants;
    this.waves = [];
    this.cleared = false;
    this.gamA = gameteSet(this.pairs, 'halving');
    this.gamB = gameteSet(this.pairs, 'halving');
    this.childCount = new Array(this.pairs).fill(2);
    this.stage = 'rest';        // rest | cell | wave | clear | done
    this.t = 0;
    this.cellU = 0;             // latched, so the division stays drawn once it has played
    return this;
  }

  get busy() { return this.stage === 'cell' || this.stage === 'wave' || this.stage === 'clear'; }
  get cellS() { return CELLS; }
  get waveS() { return Math.max(1.3, 0.95 + 0.07 * this.alive); }
  /** The seeds in the wave in hand. */
  get row() { return this.waves[this.wave] || null; }
  /** How many pots stand in the field right now. */
  get shown() {
    if (this.stage === 'rest' || this.stage === 'cell') return this.plants;
    const r = this.row;
    return r ? r.seeds.length : 0;
  }
  /** How many of the seeds in the wave in hand came up. */
  get got() { const r = this.row; return r ? r.up : 0; }

  start(mode) {
    this.mode = mode;
    this.rnd = mulberry32(this.seed);
    this.wave = 0;
    this.alive = this.plants;
    this.waves = [];
    this.cleared = false;
    // the one division the learner watches: in Kabir's world it has to be a
    // child that really is lopsided, or the cell would be teaching the wrong thing
    let a = this.gamA, b = this.gamB;
    if (mode === 'on') {
      for (let k = 0; k < 40; k++) {
        a = halfByCount(this.rnd, this.pairs);
        b = halfByCount(this.rnd, this.pairs);
        if (!matched(a, b, this.pairs)) break;
      }
    } else { a = gameteSet(this.pairs, 'halving'); b = gameteSet(this.pairs, 'halving'); }
    this.gamA = a;
    this.gamB = b;
    this.childCount = counts([a, b], this.pairs);
    this.stage = 'cell';
    this.t = 0;
    this.cellU = 0;
    return this;
  }

  step(d) {
    if (!this.busy) return null;
    this.t += d;
    if (this.stage === 'cell') this.cellU = clamp01(this.t / CELLS);
    if (this.stage === 'cell') {
      if (this.t >= this.cellS) { this._sow(); this.stage = 'wave'; this.t = 0; return 'cell'; }
    } else if (this.stage === 'wave') {
      if (this.t >= this.waveS) { this.stage = 'clear'; this.t = 0; return 'wave'; }
    } else if (this.stage === 'clear') {
      if (this.t >= 0.5) {
        this.cleared = true;
        if (this.wave >= 2 || this.alive === 0) { this.stage = 'done'; this.t = 0; return 'done'; }
        this.wave++;
        this._sow();
        this.stage = 'wave';
        this.t = 0;
      }
    }
    return null;
  }

  /** Sow the seeds the plants alive now can make, and score every one of them. */
  _sow() {
    const seeds = [];
    for (let i = 0; i < this.alive; i++) {
      seeds.push(this.mode === 'off'
        || matched(halfByCount(this.rnd, this.pairs), halfByCount(this.rnd, this.pairs), this.pairs));
    }
    this.waves.push({ sown: this.alive, seeds, up: seeds.filter(Boolean).length });
    this.alive = seeds.filter(Boolean).length;
  }

  /** One seed's own progress, so the pots come up one after another. */
  seedU(i) {
    if (this.stage !== 'wave') return this.stage === 'rest' || this.stage === 'cell' ? 0 : 1;
    return clamp01((this.t - (RESOLVE + 0.06 * i)) / 0.45);
  }
  /** 1 while the field still holds this pot, easing to 0 as a failure sinks. */
  potFade(i) {
    const r = this.row;
    if (!r || r.seeds[i]) return 1;
    if (this.stage === 'clear') return 1 - clamp01(this.t / 0.5);
    return this.cleared ? 0 : 1;
  }
  potDrop(i) { return (1 - this.potFade(i)) * 14; }
}

// -- Pots, seeds and sprouts -----------------------------------------------------

/** One pot of soil. */
export function drawPot(ctx, c, x, y, o = {}) {
  const w = o.w ?? FIELD.potW, h = o.h ?? FIELD.potH;
  const pot = mix(c.wood, c.bgDeep, 0.32);
  const soil = mix(c.waste, c.bgDeep, 0.55);
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 2, y + 4);
  ctx.lineTo(x + w / 2 + 2, y + 4);
  ctx.lineTo(x + w / 2 - 4, y + h);
  ctx.lineTo(x - w / 2 + 4, y + h);
  ctx.closePath();
  ctx.fillStyle = darken(pot, 0.4); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.lineTo(x + w / 2, y);
  ctx.lineTo(x + w / 2 - 4, y + h - 4);
  ctx.lineTo(x - w / 2 + 4, y + h - 4);
  ctx.closePath();
  ctx.fillStyle = pot; ctx.fill();
  rr(ctx, x - w / 2, y - 4, w, 8, 3);
  ctx.fillStyle = darken(pot, 0.24); ctx.fill();
  rr(ctx, x - w / 2 + 2, y - 3, w - 4, 5, 2.5);
  ctx.fillStyle = soil; ctx.fill();
}

/** A moong seed lying on the soil, before it has decided anything. */
export function drawSeedOn(ctx, c, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ellipse(ctx, 0, 3, 7, 6, -0.2);
  ctx.fillStyle = darken(seedCoat(c), 0.35); ctx.fill();
  ellipse(ctx, 0, 0, 7, 6, -0.2);
  ctx.fillStyle = seedCoat(c); ctx.fill();
  ellipse(ctx, -1.8, -1.6, 2.6, 1.7, -0.4);
  ctx.fillStyle = alpha(lighten(seedCoat(c), 0.5), 0.9); ctx.fill();
  ctx.restore();
}

/** A sprout out of the soil, up to full height. */
export function drawSprout(ctx, c, x, y, u, t, ph = 0) {
  const k = outBack(clamp01(u));
  const hgt = 28 * k;
  const sway = Math.sin(t * 1.7 + ph) * 2.2 * k;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + sway * 0.4, y - hgt * 0.6, x + sway, y - hgt);
  ctx.strokeStyle = darken(rootColor(c), 0.3);
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + sway * 0.4, y - hgt * 0.6, x + sway, y - hgt);
  ctx.strokeStyle = rootColor(c);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  for (const s of [-1, 1]) {
    const lx = x + sway + s * 4, ly = y - hgt + s * 2;
    ellipse(ctx, lx + s * 5, ly, 7, 4, s * 0.5);
    ctx.fillStyle = darken(leafColor(c), 0.3); ctx.fill();
    ellipse(ctx, lx + s * 5, ly - 1, 7, 4, s * 0.5);
    ctx.fillStyle = leafColor(c); ctx.fill();
  }
  ctx.restore();
}

/** One pot as the run stands it: a sown seed, a sprout, or a seed that failed. */
export function drawFieldPot(ctx, c, run, i, t) {
  const r = run.row;
  const fade = run.potFade(i);
  if (fade <= 0.02) return;
  const x = FIELD.x0 + FIELD.pitch * i;
  const drop = run.potDrop(i);
  const y = FIELD.y + drop;
  const u = run.seedU(i);
  const ok = r ? r.seeds[i] : false;
  ctx.save();
  ctx.globalAlpha *= fade;
  drawPot(ctx, c, x, y);
  if (u > 0) {
    if (ok) drawSprout(ctx, c, x, y - 4, u, t, i * 0.7);
    else {
      drawSeedOn(ctx, c, x, y - 9, 0.85);
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 8, y - 16); ctx.lineTo(x + 8, y - 5);
      ctx.moveTo(x + 8, y - 16); ctx.lineTo(x - 8, y - 5);
      ctx.stroke();
    }
  } else {
    drawSeedOn(ctx, c, x, y - 9, 0.85);
  }
  ctx.restore();
}

/** The strip of soil the pots stand in. */
export function drawSoil(ctx, c) {
  const x0 = FIELD.x0 - FIELD.pitch * 0.7;
  const x1 = FIELD.x0 + FIELD.pitch * (FIELD.n - 1) + FIELD.pitch * 0.7;
  const soil = mix(c.waste, c.bgDeep, 0.62);
  rr(ctx, x0, FIELD.y + 11, x1 - x0, 22, 8);
  ctx.fillStyle = darken(soil, 0.3); ctx.fill();
  rr(ctx, x0, FIELD.y + 8, x1 - x0, 22, 8);
  ctx.fillStyle = soil; ctx.fill();
  ctx.save();
  ctx.strokeStyle = alpha(darken(soil, 0.4), 0.7);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 1; i < 7; i++) {
    const sx = x0 + ((x1 - x0) * i) / 7;
    ctx.moveTo(sx, FIELD.y + 11); ctx.lineTo(sx, FIELD.y + 27);
  }
  ctx.stroke();
  ctx.restore();
}

// -- Small shared parts ----------------------------------------------------------

/** The panel every reading in this lesson sits on. */
export const panel = (ctx, c, x, y, w, h) => drawCard(ctx, c, x, y, w, h);

/** The gene letter on a rod: the rod's own colour is the plate it sits on. */
export function geneLetter(ctx, c, x, y, letter, col, size = 17) {
  ctx.fillStyle = darken(col, 0.3);
  rr(ctx, x - 14, y - 12, 28, 28, 8); ctx.fill();
  ctx.fillStyle = col;
  rr(ctx, x - 13, y - 13, 26, 26, 7); ctx.fill();
  ctx.fillStyle = c.bgDeep;
  ctx.font = font(c, 800, size);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, x, y - 0.5);
}

/** A rod seen big, with its letter on it: one chromosome of a homologous pair. */
export function drawLabelledRod(ctx, c, x, y, col, letter, len = 62) {
  drawChrom(ctx, c, x + 3, y + 4, col, { len, w: 32 });
  drawChrom(ctx, c, x, y, col, { len, w: 28 });
  geneLetter(ctx, c, x, y, letter, col, 19);
}

export { drawField, drawBench, drawStepBadge, drawCell, drawChrom, drawCellFace };
