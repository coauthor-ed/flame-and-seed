/**
 * ColonyKit - L07-03-04 ("Cheaters and jammers"), the shared model and drawings
 * for the two GrowTheColonyScene presets. Not a scene: no scene class here.
 *
 * The lesson turns on one trade. A cell that reads the signal past the
 * threshold switches on the genes for glow and for a shared slime coat, and
 * pays for them out of its own food. The payoff only works when a quorum of
 * cells do it together, so the threshold exists because the payoff needs
 * numbers. Three sabotages break one side of that trade:
 *
 *   threshold of one  every cell still reads the same headcount, but it pays
 *                     from the first division, before there are enough of them
 *                     to pay each other back, so the whole colony burns its
 *                     food on light the quorum never returns. It grows slowly
 *                     and is out-run where the signal would leak away.
 *   cheaters          they read the signal, take the shared slime for free and
 *                     never pay. They out-divide, their share climbs, and when
 *                     they are most of the colony too few cells are left
 *                     secreting: the mat tears and the flow takes the colony,
 *                     cheaters and all.
 *   jammer            a molecule shaped for the switch's pocket that fits
 *                     without bending it: an inhibitor. The switch never
 *                     flips, the cells never build slime and stay loners, so a
 *                     wound clears. Then one cell's pocket changes by a single
 *                     letter, the jammer no longer fits, and that strain spreads.
 *
 * The model is a generation clock with a logistic ceiling, one coin purse
 * shared by the whole colony, and a mat that needs an honest majority to hold. Its outcome does not
 * depend on any random draw: the only randomness in the scenes is where the
 * dots sit, so a comparison never flips between runs. Every number here is the
 * scene's own (S11.4) and is logged with the batch.
 */
import {
  W, H, font, mix, alpha, darken, lighten, rr, stadium, ellipse, pill, mulberry32, drawWall, drawShelf, drawCard,
} from '../shared/StoryKit.js';
import { cytoCol, cytoHi, drawCellFace } from '../L05-03-01/MacrophageKit.js';

const TAU = Math.PI * 2;

// -- Numbers ---------------------------------------------------------------------

/** Seconds one generation takes on screen. Twenty of them fill a run. */
export const GEN_S = 0.55;
export const GENS = 20;
export const START = 24;                    // cells the pouch starts with

export const SIGNAL = 0.1;                  // signal units one cell leaks
export const T_NORMAL = 100;                // cells' worth of signal: the real threshold
export const T_ONE = 1;                      // "a threshold of one"
export const N_QUORUM = 100;                // the payoff needs this many cells
export const K_POUCH = 1200;                // the pouch's carrying capacity
export const K_WOUND = 90;                  // a wound holds far fewer

export const G_IDLE = 1.30;                 // switch off: no cost, no payoff
export const G_PAY = 1.34;                  // paying, and the quorum pays back
export const G_ALONE = 1.16;                // switched on, but too early to be paid back
export const G_CHEAT = 1.52;                // never pays, rides the mat free
export const STARVE = 0.88;                 // growth while the purse is empty

export const COIN0 = 5;                     // coins the colony's shared purse starts with
export const FOOD = 3;                      // coins a cell gains per generation
export const FOOD_LONER = 3.4;              // ... and only this much with no mat
export const PAY_GLOW = 2, PAY_SLIME = 2;   // what a switched-on cell spends

export const CHEAT0 = 0.10;                 // the slide's ten percent
export const MAT_SHARE = 0.45;              // honest share needed to hold the mat
export const NEAR_SHARE = 0.20;             // ... when the slime pays back its own maker
export const CHEAT_NEAR = 1.44;             // a cheater's edge when payback is local
export const TORN_LOSE = 0.38;              // what the flow takes once the mat tears

export const W_EAT = 0.34;                  // macrophages take this much a generation
export const W_EAT_FROM = 3;                // ... from this generation
export const W_GROW = 1.12;                 // a lone cell in a wound divides slowly
export const MUTANT_GEN = 15;               // when the pocket changes by one letter
export const MUTANT_GROW = 1.6;

export const MODES = { none: 'no sabotage', one: 'threshold of one', cheat: 'cheaters: 10%', jam: 'the jammer' };
export const SABS = ['none', 'one', 'cheat', 'jam'];

/** Which preset the beat sets up, in beat order. */
export const BEAT_SAB = ['none', 'one', 'cheat', 'jam'];
export const BEAT_WORLD = ['squid', 'squid', 'squid', 'wound'];

// -- Colours ---------------------------------------------------------------------

export const honestCol = (c) => c.s1;
export const cheatCol = (c) => c.s5;
export const mutantCol = (c) => c.s2;
export const waterCol = (c) => mix(c.bgSurface, c.water, 0.22);
export const slimeCol = (c) => mix(c.bgSurface, c.mold, 0.45);
export const dimCol = (c) => mix(c.bgDeep, c.labelMuted, 0.18);
export const colFor = (c, who) => (who === 'cheat' ? cheatCol(c) : who === 'mutant' ? mutantCol(c) : honestCol(c));

// -- Readouts ---------------------------------------------------------------------

/** Coin purse as short state words, so no live number is ever drawn as text. */
export function coinWord(coins) {
  if (coins <= 0.4) return 'spent';
  if (coins < 4) return 'low';
  if (coins < 12) return 'some';
  return 'plenty';
}

export function shareWord(share) {
  if (share < 0.005) return 'none';
  if (share < 0.25) return 'few';
  if (share < 0.55) return 'half';
  if (share < 0.85) return 'most';
  return 'nearly all';
}

export function signalWord(total, threshold) {
  if (total < threshold) return 'below';
  if (total < N_QUORUM) return 'too few';
  return 'quorum';
}

/** The cell count, in words rather than digits, so the chip never changes text. */
export function cellsWord(n) {
  if (n < 1) return 'gone';
  if (n < 40) return 'a few';
  if (n < 90) return 'dozens';
  if (n < 180) return 'scores';
  return 'hundreds';
}

// -- The model ---------------------------------------------------------------------

/**
 * One colony's twenty generations. reset(sab, world) sets the stage; step(d)
 * advances the clock and returns the name of the phase that just ended, so the
 * scene can log a number, pop a chip or fire confetti at the right moment.
 * Everything the scene draws or reads is a field or getter here.
 */
export class Sabotage {
  constructor() { this.reset('none', 'squid'); }

  reset(sab = 'none', world = 'squid') {
    this.sab = sab;
    this.world = world;
    this.gen = 0;
    this.honest = START * (1 - (sab === 'cheat' ? CHEAT0 : 0));
    this.cheater = sab === 'cheat' ? START * CHEAT0 : 0;
    this.mutant = 0;
    this.coins = COIN0;
    this.eaten = 0;
    this.matHolds = false;
    this.torn = false;
    this.wash = 0;              // cells lost off the surface after the tear
    this.threshold = sab === 'one' ? T_ONE : T_NORMAL;
    this.jammer = sab === 'jam';
    this.cap = world === 'wound' ? K_WOUND : K_POUCH;
    this.running = false;
    this.acc = 0;
    this.peak = START;
    this.everUnblocked = false; // the day a mutant's pocket stopped fitting
    this.payback = false;    // the slime pays back the cell nearest its own maker
    return this;
  }

  /** The untouched colony beside it: same world, no sabotage. */
  control() { return new Sabotage().reset('none', this.world); }

  get total() { return this.honest + this.cheater + this.mutant; }
  get share() { return this.total ? this.cheater / this.total : 0; }
  get signal() { return this.total * SIGNAL; }
  get blocked() { return this.jammer && this.mutant <= 0; }
  get on() { return !this.blocked && this.total >= this.threshold; }
  get payoff() { return this.total >= N_QUORUM; }
  get jammerFits() { return this.jammer && this.mutant <= 0; }
  get starving() { return this.coins <= 0.4; }
  get glowAlone() { return this.on && !this.payoff; }
  get survivors() { return this.honest; }
  get cleared() { return this.world === 'wound' && this.honest < START * 0.05; }

  /** The cell's growth factor this generation. */
  rate(who) {
    if (this.world === 'wound') {
      if (who === 'mutant') return MUTANT_GROW;
      return this.starving ? W_GROW * STARVE : W_GROW;
    }
    let g;
    if (who === 'cheat') g = this.payback ? CHEAT_NEAR : G_CHEAT;
    else if (this.on) g = this.payoff ? G_PAY : G_ALONE;
    else g = G_IDLE;
    if (this.starving && who !== 'cheat') g *= STARVE;
    return g;
  }

  /** Advance the clock; returns the name of the phase that ended, or null. */
  step(d) {
    if (!this.running) return null;
    this.acc += d;
    let ended = null;
    while (this.acc >= GEN_S && this.gen < GENS) {
      this.acc -= GEN_S;
      ended = this._generation();
    }
    if (this.gen >= GENS) { this.running = false; ended = 'end'; }
    return ended;
  }

  _generation() {
    this.gen += 1;
    let event = null;

    if (this.world === 'wound') {
      // A wound holds few cells, the jammer keeps every cell deaf, and the
      // body's macrophages take a bite out of the loners each generation, so
      // the wound clears. Then one cell's pocket changes by a single letter:
      // the jammer no longer fits it, and that strain starts to spread.
      this.honest *= this.starving ? W_GROW * STARVE : W_GROW;
      // With the jammer the cells are deaf and stay loose, so the macrophages
      // take them one at a time. Without it they build a mat and hold together,
      // and the same macrophages get nowhere.
      const bite = this.jammer ? W_EAT : W_EAT * 0.3;
      if (this.gen >= W_EAT_FROM) {
        const take = Math.min(this.honest, this.honest * bite);
        this.honest -= take;
        this.eaten += take;
      }
      if (this.jammer && this.gen === MUTANT_GEN) {
        this.mutant = 1;
        this.everUnblocked = true;
        event = 'mutant';
      }
      if (this.mutant > 0) this.mutant *= MUTANT_GROW;
      this.peak = Math.max(this.peak, this.total);
      if (event) return event;
      if (this.cleared && !this._wasCleared) { this._wasCleared = true; return 'cleared'; }
      return null;
    }

    // The pouch: honest and cheating cells share one mat and one ceiling.
    if (this.on) this.coins += this.payoff ? FOOD - PAY_GLOW - PAY_SLIME : FOOD_LONER - PAY_GLOW - PAY_SLIME;
    else this.coins += FOOD;
    if (this.coins < 0) this.coins = 0;

    const cap = this.cap;
    const honestRate = Math.min(this.rate('honest'), 3);
    const cheatRate = Math.min(this.rate('cheat'), 3);
    this.honest = Math.max(0.1, this.honest * honestRate * (1 - Math.min(0.92, this.honest / cap)));
    if (this.cheater > 0) this.cheater = Math.max(0.1, this.cheater * cheatRate * (1 - Math.min(0.92, this.cheater / cap)));

    // The mat needs an honest majority secreting into it.
    const honestShare = this.total ? this.honest / this.total : 0;
    const need = this.payback ? NEAR_SHARE : MAT_SHARE;
    const holding = this.on && this.payoff && honestShare > need;
    if (!holding && this.matHolds) { this.torn = true; event = 'torn'; }
    this.matHolds = holding;
    if (this.torn) {
      // The mat is gone, so the flow takes a fixed share of the whole colony
      // every generation - honest cells and cheaters alike.
      const lost = this.total * TORN_LOSE;
      const honestLost = lost * honestShare;
      this.honest = Math.max(0.1, this.honest - honestLost);
      this.cheater = Math.max(0, this.cheater - (lost - honestLost));
      this.wash += lost;
    }
    this.peak = Math.max(this.peak, this.total);
    if (event) return event;
    if (this.share > 0.5 && !this._wasHalf) { this._wasHalf = true; return 'half'; }
    return null;
  }
}

// -- Drawing ---------------------------------------------------------------------

/** The bench this course's apparatus stands on. */
export function drawBench(ctx, c, t = 0) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 10, 670, 452);
  void t;
}

/** A shallow glass dish of seawater, with a cushion, a rim and a highlight. */
export function drawDish(ctx, c, cx, cy, r, o = {}) {
  const water = o.water ?? waterCol(c);
  ctx.beginPath();
  ctx.arc(cx, cy + 5, r + 3, 0, TAU);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fillStyle = water;
  ctx.fill();
  if (o.haze) {                                   // the leaked signal, as a haze
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.94, 0, TAU);
    ctx.fillStyle = mix(c.bgDeep, c.s1, 0.10 + 0.34 * o.haze);
    ctx.fill();
  }
  if (o.mat > 0) {                                // the shared slime coat
    const h = r * 0.34 * o.mat;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 4, 0, TAU);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(cx - r, cy + r);
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      const x = cx - r + u * 2 * r;
      const y = cy + r - h + Math.sin(u * 7 + (o.phase ?? 0) * 1.6) * (2 + 3 * o.mat);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(cx + r, cy + r);
    ctx.closePath();
    ctx.fillStyle = slimeCol(c);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.lineWidth = 4;
  ctx.strokeStyle = darken(c.glass, 0.35);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 5, Math.PI * 1.06, Math.PI * 1.46);
  ctx.lineWidth = 3;
  ctx.strokeStyle = alpha(lighten(c.glass, 0.5), 0.75);
  ctx.stroke();
}

/** A bacterium: a rod with a cushion, a highlight, a face when there is room. */
export function drawCell(ctx, c, x, y, r, who, t, o = {}) {
  const col = colFor(c, who);
  const wob = Math.sin(t * 1.6 + (o.ph ?? 0) * 3) * 0.06;
  const rx = r * (1 + wob), ry = r * 0.78;
  const rot = (o.ang ?? 0) + Math.sin(t * 0.9 + (o.ph ?? 0)) * 0.12;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  if (o.glow) {                                   // literal light, so a soft halo
    ctx.beginPath();
    ctx.arc(0, 0, rx * 2.6, 0, TAU);
    ctx.fillStyle = alpha(c.warning, 0.20 * o.glow);
    ctx.fill();
  }
  stadium(ctx, -rx - 2, -ry - 2 + 3, (rx + 2) * 2, (ry + 2) * 2);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  stadium(ctx, -rx, -ry, rx * 2, ry * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -rx * 0.35, -ry * 0.34, rx * 0.42, ry * 0.24, -0.4);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (r >= 7 && o.face !== false) {
    const er = r * 0.19, ex = r * 0.28, ey = -r * 0.06;
    for (const s of [-1, 1]) {
      ellipse(ctx, s * ex, ey, er, er * 1.1);
      ctx.fillStyle = lighten(col, 0.9);
      ctx.fill();
      ellipse(ctx, s * ex + er * 0.25, ey + er * 0.15, er * 0.5, er * 0.6);
      ctx.fillStyle = darken(col, 0.8);
      ctx.fill();
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = darken(col, 0.7);
    ctx.beginPath();
    if (who === 'cheat') ctx.arc(0, r * 0.34, r * 0.2, 0.1 * Math.PI, 0.9 * Math.PI);
    else if (o.mood === 'worried') ctx.arc(0, r * 0.54, r * 0.2, 1.1 * Math.PI, 1.9 * Math.PI);
    else ctx.arc(0, r * 0.18, r * 0.2, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
  if (o.jammed) drawJammerIn(ctx, c, x, y, r, rot, t);
  if (o.mutant) {                                // the one-letter change, marked
    ctx.beginPath();
    ctx.arc(x + r * 0.5, y - r * 0.85, 3.4, 0, TAU);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + r * 0.5, y - r * 0.85, 2.4, 0, TAU);
    ctx.fillStyle = c.s2;
    ctx.fill();
  }
}

// -- Colonies on a surface ---------------------------------------------------------

/** Where the dots of a colony sit: a hex-packed blob, seeded so it never jitters. */
export function colonyLayout(seed, n) {
  const rnd = mulberry32(seed);
  const pts = [];
  const cols = Math.ceil(Math.sqrt(n * 1.25));
  for (let i = 0; i < n; i++) {
    const gx = i % cols, gy = Math.floor(i / cols);
    pts.push([gx + (gy % 2 ? 0.5 : 0) + 0.18 + rnd() * 0.2, gy + 0.18 + rnd() * 0.2]);
  }
  let w = 0, h = 0;
  for (const p of pts) { w = Math.max(w, p[0]); h = Math.max(h, p[1]); }
  return pts.map(([x, y]) => [(x / (w + 1)) * 2 - 1, (y / (h + 1)) * 2 - 1]);
}

/**
 * How many dots to stand for a real cell count. Every dot is the same cell, at
 * the same size, so the crowd only ever fills up; the exact number is in the
 * bars and the pips, never in changing text.
 */
export function dotCount(cells, maxDots) {
  return Math.max(1, Math.min(maxDots, Math.round(cells / 3)));
}

/**
 * A colony inside a round area: honest cells first, then cheaters, then mutants,
 * each in its own shade. o: { cells, cheater, mutant, seed, cx, cy, rx, ry,
 * r, glow, jammed, t, phase }.
 */
export function drawColony(ctx, c, o) {
  const nH = dotCount(o.cells, o.maxH ?? 26);
  const nC = o.cheater > 0 ? dotCount(o.cheater, o.maxC ?? 20) : 0;
  const nM = o.mutant > 0 ? Math.max(1, Math.min(16, Math.round(o.mutant))) : 0;
  const total = nH + nC + nM;
  if (total < 1) return;
  const pts = colonyLayout(o.seed ?? 3, total);
  const glow = o.glow ?? 0;
  // the dots shrink a little as the crowd thickens, so a packed colony still reads
  const r = o.r * Math.min(1, 24 / Math.max(10, total));
  for (let i = 0; i < total; i++) {
    const [ux, uy] = pts[i];
    const who = i < nH ? 'honest' : i < nH + nC ? 'cheat' : 'mutant';
    const bob = Math.sin(o.t * 1.7 + i * 1.9) * 1.1;
    drawCell(ctx, c, o.cx + ux * o.rx, o.cy + uy * o.ry + bob, r, who, o.t, {
      ph: i * 0.7,
      ang: ux * 1.2,
      glow: glow * (who === 'mutant' ? 1.15 : 1),
      jammed: o.jammed && who === 'honest',
      face: r >= 7,
      mutant: who === 'mutant',
      mood: glow > 0.2 && !o.matHolds ? 'worried' : 'calm',
    });
  }
}

// -- The switch, magnified -----------------------------------------------------------

/**
 * The switch protein with its two pockets, from Book V.4, at the size a cell
 * needs to see it. o: { cx, cy, s, bent, jammed, signal, t, label }.
 * The pocket is a notch in the lobe; a signal molecule bends the lobe shut and
 * the jammer sits in the same notch without bending it at all.
 */
export function drawSwitch(ctx, c, o) {
  const s = o.s ?? 40;
  const k = s / 40;
  const open = o.signal ?? 0;
  // how far the two halves have swung together: 0 wide open, 1 shut on the signal
  const shut = o.jammed ? 0 : Math.max(0, Math.min(1, open));
  const prot = mix(c.s5, c.bgSurface, 0.12);
  const away = (3 + 8.5 * (1 - shut)) * k;
  ctx.save();
  ctx.translate(o.cx, o.cy);
  // cushion, as one rounded block under both halves
  rr(ctx, -22 * k - 4, -15 * k - 4, 44 * k + 8, 30 * k + 8, 9 * k);
  ctx.fillStyle = darken(c.bgSurface, 0.34);
  ctx.fill();
  // the two halves of the protein, each with a fill and a highlight
  const half = (dir) => {
    const x = dir * away;
    rr(ctx, x - 10 * k - 2, -13 * k - 2 + 3, 20 * k + 4, 26 * k + 4, 7 * k);
    ctx.fillStyle = darken(prot, 0.3);
    ctx.fill();
    rr(ctx, x - 10 * k, -13 * k, 20 * k, 26 * k, 7 * k);
    ctx.fillStyle = prot;
    ctx.fill();
    ellipse(ctx, x - dir * 3 * k, -7 * k, 5 * k, 2.6 * k, -dir * 0.3);
    ctx.fillStyle = lighten(prot, 0.5);
    ctx.fill();
  };
  half(-1);
  half(1);
  // the pocket between the halves, and whatever is sitting in it
  ctx.beginPath();
  ctx.ellipse(0, 0, 5.4 * k, 9 * k, 0, 0, TAU);
  ctx.fillStyle = darken(c.bgDeep, 0.25);
  ctx.fill();
  if (shut >= 0.999) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.4 * k, 6.4 * k, 0, 0, TAU);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ellipse(ctx, -1.4 * k, -2.2 * k, 1.8 * k, 2.4 * k, -0.3);
    ctx.fillStyle = lighten(c.warning, 0.6);
    ctx.fill();
  }
  if (o.jammed) {
    // the inhibitor plugs the pocket and the halves stay wide open
    const j = 8 * k;
    ctx.beginPath();
    ctx.moveTo(-j, j * 0.9);
    ctx.lineTo(0, -j * 1.2);
    ctx.lineTo(j, j * 0.9);
    ctx.lineTo(j * 0.5, j * 0.9);
    ctx.lineTo(0, -j * 0.15);
    ctx.lineTo(-j * 0.5, j * 0.9);
    ctx.closePath();
    ctx.fillStyle = darken(c.s6, 0.42);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-j + 1.4, j * 0.9 - 1.4);
    ctx.lineTo(0, -j * 1.2 + 1.4);
    ctx.lineTo(j - 1.4, j * 0.9 - 1.4);
    ctx.lineTo(j * 0.5, j * 0.9 - 1.4);
    ctx.lineTo(0, -j * 0.15 - 1.4);
    ctx.lineTo(-j * 0.5, j * 0.9 - 1.4);
    ctx.closePath();
    ctx.fillStyle = c.s6;
    ctx.fill();
    ellipse(ctx, 0, j * 0.3, 2.4 * k, 1.6 * k, -0.2);
    ctx.fillStyle = lighten(c.s6, 0.55);
    ctx.fill();
  }
  if (o.chip !== false) {
    pill(ctx, c, o.jammed ? 'no bend' : (shut >= 0.999 ? 'switch on' : 'switch off'), 0, 26 * k,
      { bg: o.jammed ? c.bad : shut >= 0.999 ? c.good : c.labelMuted, size: 13 });
  }
  if (o.label) pill(ctx, c, o.label, 0, -24 * k, { bg: c.s5, size: 14 });
  ctx.restore();
}

/** The inhibitor: a wedge with a notch, jammed into the switch's pocket. */export function drawJammerIn(ctx, c, x, y, r, rot, t) {
  ctx.save();
  ctx.translate(x, y - r * 0.5);
  ctx.rotate(rot - 0.35);
  const s = Math.max(3, r * 0.5);
  ctx.beginPath();
  ctx.moveTo(-s, s * 0.7);
  ctx.lineTo(0, -s);
  ctx.lineTo(s, s * 0.7);
  ctx.closePath();
  ctx.fillStyle = darken(c.s6, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-s + 1.2, s * 0.7 - 1.2);
  ctx.lineTo(0, -s + 1.2);
  ctx.lineTo(s - 1.2, s * 0.7 - 1.2);
  ctx.closePath();
  ctx.fillStyle = c.s6;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(s * 0.1, s * 0.1, s * 0.22 + 0.6 * Math.sin(t * 5), 0, TAU);
  ctx.fillStyle = lighten(c.s6, 0.5);
  ctx.fill();
  ctx.restore();
}

/** A free-floating jammer molecule drifting toward a cell. */
export function drawJammer(ctx, c, x, y, s, t, o = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((o.ang ?? 0) + Math.sin(t * 1.2 + (o.ph ?? 0)) * 0.2);
  ctx.beginPath();
  ctx.moveTo(-s, s * 0.75);
  ctx.lineTo(0, -s * 1.05);
  ctx.lineTo(s, s * 0.75);
  ctx.quadraticCurveTo(0, s * 0.35, -s, s * 0.75);
  ctx.closePath();
  ctx.fillStyle = darken(c.s6, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-s + 1.4, s * 0.75 - 1.4);
  ctx.lineTo(0, -s * 1.05 + 1.4);
  ctx.lineTo(s - 1.4, s * 0.75 - 1.4);
  ctx.quadraticCurveTo(0, s * 0.35 - 1.4, -s + 1.4, s * 0.75 - 1.4);
  ctx.closePath();
  ctx.fillStyle = c.s6;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -s * 0.1, s * 0.2, 0, TAU);
  ctx.fillStyle = lighten(c.s6, 0.55);
  ctx.fill();
  ctx.restore();
}

/** A macrophage from Book V.3, drawn with that lesson's own face. */
export function drawMacrophage(ctx, c, x, y, r, mood, t) {
  const wob = 0.09 + 0.04 * Math.sin(t * 1.4 + x * 0.02);
  ctx.beginPath();
  ctx.ellipse(x, y + 4, r * 1.02, r * 0.96, 0, 0, TAU);
  ctx.fillStyle = darken(cytoCol(c), 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.94, 0, 0, TAU);
  ctx.fillStyle = cytoCol(c);
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.36, r * 0.2, -0.5);
  ctx.fillStyle = lighten(cytoHi(c), 0.4);
  ctx.fill();
  drawCellFace(ctx, c, x, y - r * 0.06, r * 0.92, mood, t);
}

/** The wound the jammer is tried in: torn tissue, vessels, a raw gash. */
export function drawWound(ctx, c, t = 0) {
  const rnd = mulberry32(7);
  ctx.fillStyle = mix(c.bgDeep, c.s6, 0.26);
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 4; i++) {
    ellipse(ctx, 110 + i * 190, 190 + (i % 2) * 180, 250, 150, 0.3);
    ctx.fillStyle = alpha(i % 2 ? c.s4 : c.s2, 0.05);
    ctx.fill();
  }
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const x = -40 + rnd() * (W + 80), y = 80 + rnd() * (H - 100);
    const a = -0.5 + rnd() * 1.0, L = 120 + rnd() * 170, bow = 24 + rnd() * 26;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(a) * L * 0.5 - Math.sin(a) * bow * s,
        y + Math.sin(a) * L * 0.5 + Math.cos(a) * bow * s,
        x + Math.cos(a) * L, y + Math.sin(a) * L);
      ctx.strokeStyle = alpha(lighten(c.s6, 0.5), 0.13 + rnd() * 0.07);
      ctx.lineWidth = 3 + rnd() * 2.5;
      ctx.stroke();
    }
  }
  ctx.restore();
  // The gash the colony is sitting in, with a raised bright lip.
  const g = (dx, dy) => {
    ctx.beginPath();
    ctx.moveTo(70 + dx, 176 + dy);
    ctx.lineTo(420 + dx, 160 + dy);
    ctx.lineTo(392 + dx, 214 + dy);
    ctx.lineTo(286 + dx, 226 + dy);
    ctx.lineTo(150 + dx, 214 + dy);
    ctx.closePath();
  };
  g(0, 5);
  ctx.fillStyle = darken(mix(c.s6, c.bgDeep, 0.45), 0.35);
  ctx.fill();
  g(0, 0);
  ctx.fillStyle = mix(c.s6, c.bgDeep, 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(84, 172);
  ctx.quadraticCurveTo(250, 150, 408, 158);
  ctx.strokeStyle = alpha(lighten(c.s6, 0.4), 0.6);
  ctx.lineWidth = 3;
  ctx.stroke();
  void t;
}

/**
 * A colony sitting in a patch of tissue, for the wound: a torn opening with a
 * raised bright lip, drawn instead of a glass dish so the two worlds look
 * different. o: { haze, mat, phase }.
 */
export function drawPatch(ctx, c, cx, cy, r, o = {}) {
  const tear = (grow, dy) => {
    ctx.beginPath();
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const wob = 1 + 0.09 * Math.sin(a * 5 + 1.2) + 0.05 * Math.sin(a * 9);
      const x = cx + Math.cos(a) * (r * wob + grow);
      const y = cy + Math.sin(a) * (r * 0.82 * wob + grow) + dy;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  };
  tear(6, 5);
  ctx.fillStyle = darken(mix(c.s6, c.bgDeep, 0.5), 0.4);
  ctx.fill();
  tear(0, 0);
  ctx.fillStyle = mix(c.s6, c.bgDeep, 0.5);
  ctx.fill();
  if (o.haze) {
    ctx.save();
    tear(-4, 0);
    ctx.clip();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.94, 0, TAU);
    ctx.fillStyle = mix(c.bgDeep, c.s1, 0.08 + 0.26 * o.haze);
    ctx.fill();
    ctx.restore();
  }
  if (o.mat > 0) {
    ctx.save();
    tear(-5, 0);
    ctx.clip();
    const h = r * 0.36 * o.mat;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy + r);
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      const x = cx - r + u * 2 * r;
      const y = cy + r - h + Math.sin(u * 7 + (o.phase ?? 0) * 1.6) * (2 + 3 * o.mat);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(cx + r, cy + r);
    ctx.closePath();
    ctx.fillStyle = slimeCol(c);
    ctx.fill();
    ctx.restore();
  }
  // the raw lip, catching the light
  ctx.beginPath();
  tear(1.5, 0);
  ctx.strokeStyle = alpha(lighten(c.s6, 0.35), 0.75);
  ctx.lineWidth = 3;
  ctx.stroke();
}

// -- Readout furniture ---------------------------------------------------------------

/** A labelled bar: cushion, fill, a threshold notch. Never carries live text. */
export function drawBar(ctx, c, x, y, w, h, frac, col, o = {}) {
  const f = Math.max(0, Math.min(1, frac));
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgDeep, 0.25);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgDeep, c.labelMuted, 0.16);
  ctx.fill();
  if (f > 0.005) {
    rr(ctx, x + 2, y + 2, Math.max(h - 4, (w - 4) * f), h - 4, (h - 4) / 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  if (o.mark != null) {
    const mx = x + 3 + (w - 6) * o.mark;
    ctx.beginPath();
    ctx.moveTo(mx, y - 4);
    ctx.lineTo(mx, y + h + 4);
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mx, y - 4);
    ctx.lineTo(mx, y + h + 4);
    ctx.strokeStyle = lighten(c.warning, 0.2);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** A row of pips: one per generation, filled as the run goes. */
export function drawPips(ctx, c, x, y, n, filled, col) {
  const step = 13, r = 4.4;
  for (let i = 0; i < n; i++) {
    const px = x + i * step;
    ctx.beginPath();
    ctx.arc(px, y + 3, r, 0, TAU);
    ctx.fillStyle = darken(c.bgDeep, 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, y, r, 0, TAU);
    ctx.fillStyle = i < filled ? col : mix(c.bgDeep, c.labelMuted, 0.22);
    ctx.fill();
  }
  return n * step - (step - r * 2);
}

/**
 * A readouts card: one row per reading, laid out as label chip, then a bar,
 * then a value chip, each in its own stretch of the row so nothing overlaps.
 * Values are short state words; the numbers live in the bar and in the pips.
 */
export function drawGaugeCard(ctx, c, x, y, w, title, rows) {
  const row = 32;
  const h = 30 + rows.length * row;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, title, x + 10, y + 15, { bg: c.labelMuted, size: 13, align: 'left' });
  const barX = x + 112, barW = w - 112 - 100;
  rows.forEach((r, i) => {
    const ry = y + 38 + i * row;
    pill(ctx, c, r.label, x + 10, ry, { bg: c.bgSurface, size: 13, align: 'left', ink: c.labelMuted });
    if (r.bar != null) drawBar(ctx, c, barX, ry - 6, barW, 12, r.bar, r.col ?? c.accent);
    if (r.chip) pill(ctx, c, r.chip, x + w - 10, ry, { bg: r.col ?? c.accent, size: 13, align: 'right' });
  });
  return h;
}

/** A running log of the numbers the learner can compare. */
export function drawLog(ctx, c, x, y, w, title, rows) {
  const row = 28;
  const h = 26 + Math.max(1, rows.length) * row;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, rows.length ? title : 'your run', x + 10, y + 14, { bg: c.labelMuted, size: 13, align: 'left' });
  if (!rows.length) {
    pill(ctx, c, 'nothing logged yet', x + w / 2, y + 40, { bg: c.bgSurface, size: 13, ink: c.labelMuted });
    return h;
  }
  rows.forEach((e, i) => {
    const ry = y + 34 + i * row;
    pill(ctx, c, e.text, x + 10, ry, { bg: c.bgSurface, size: 13, align: 'left', ink: c.labelMuted });
    pill(ctx, c, e.n, x + w - 10, ry, { bg: e.col ?? c.s1, size: 13, align: 'right' });
  });
  return h;
}
