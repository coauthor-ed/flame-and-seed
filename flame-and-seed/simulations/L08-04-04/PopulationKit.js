/**
 * PopulationKit - the shared world behind every scene of L08-04-04 ("Carriers"):
 * a population of ten thousand, the sickle allele S against the normal allele N,
 * malaria as a parasite that kills a share of children each generation and fewer
 * of them if they carry S, and the three ways this lesson looks at the same
 * population (a fifty-generation run, a labelled comparison, a world where one
 * copy is enough to sicken). No scene class lives here.
 *
 * THE MODEL. One locus, two alleles. Everything a population carries is the
 * allele frequency p; Hardy-Weinberg gives the three genotypes, and one number
 * per genotype - how many of the children who have it will not live to grow up:
 *
 *     NN  (1-p)^2      carrier NS  2p(1-p)      sickle SS  p^2
 *
 *     with malaria    NN dies 0.22   NS dies 0.11   SS dies 0.90
 *     no malaria      NN dies 0      NS dies 0      SS dies 0.90
 *
 * The 0.22 is a real pre-control childhood malaria death rate for a child in
 * high transmission, the 0.11 is the well-known halving of severe malaria in
 * carriers (the parasite grows poorly in a carrier's red cells), and the 0.90 is
 * what HbSS without modern transfusion did to children. Selection then runs by
 * the usual fitness recursion, p -> (w_NS * p + w_SS * p^2) / wbar, with
 *
 *     p* = (w_NN - w_NS) / (w_SS - 2 w_NS + w_NN) = 0.78 - 0.89 over
 *           0.10 - 1.78 + 0.78 = 0.122
 *
 * so with malaria the allele settles at 12% and 2p(1-p) = 21% of the people are
 * carriers: one in five, which is the number Ajji quotes for parts of Africa and
 * India. Without malaria the recessive has nowhere to hide and p falls like
 * 1/(1 + 0.9 p0 t): 30% reaches 1% in 108 generations and 0.1% in 1 109.
 *
 * THE SAME NUMBER TWICE. The frequency that gives the fewest child deaths is
 *
 *     D(p) = 220 - 220 p + 900 p^2   per 1000 children, with malaria
 *
 * a clean quadratic whose minimum is at p = 0.122 and D = 206.6 - which is the
 * equilibrium p to three decimals. The place selection holds the allele is the
 * place the fewest children die, and the scene says so out loud, because that is
 * the one number a learner can check.
 *
 * Generations are the clock. A fifty-generation run is 6.5 s of animation and
 * the Lens card says so; the board turns over ten times in it, so a death is a
 * thing the learner watches happen.
 */
import {
  mix, alpha, lighten, darken, rr, stadium, ellipse, font, pill, sparkle, mulberry32, outBack,
} from '../shared/StoryKit.js';

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** The few glyphs the course font can print, written as code points (ASCII files only). */
export const ARROW = String.fromCharCode(0x2192);
export const TIMES = String.fromCharCode(0x00d7);
export const DOT = String.fromCharCode(0x00b7);
export const DEG = String.fromCharCode(0x00b0);
export const APPROX = String.fromCharCode(0x2248);

// -- The numbers --------------------------------------------------------------------

export const N_POP = 10000;
export const P0 = 0.30;
export const RUN_GENS = 50;
export const RUN_SECS = 6.5;
export const COHORTS = 10;                 // the board turns over this many times in a run
export const WAVE_GENS = RUN_GENS / COHORTS;
export const COHORT_SECS = RUN_SECS / COHORTS;

/** Per-generation child mortality. Real studies; the Lens card says so. */
export const MORT = { sickle: 0.90, malaria: 0.22, malariaCarrier: 0.11 };

/** With malaria the allele settles here, and the fewest deaths are here too. */
export const P_BEST = 0.1222;
export const D_BEST = 206.6;
export const D_ZERO = 220;
export const D_ALL = 900;

export const REGIONS = {
  none: { key: 'none', tag: 'no malaria', chip: 'malaria: absent', col: 's1' },
  malaria: { key: 'malaria', tag: 'malaria here', chip: 'malaria: present', col: 's5' },
};

/** p as the chip writes it. */
export const pct = (p, dp = 0) => `${(clamp(p, 0, 1) * 100).toFixed(dp)}%`;

// -- The model ----------------------------------------------------------------------

export function genotypes(p) {
  const q = clamp(p, 0, 1);
  return { nn: (1 - q) * (1 - q), ns: 2 * q * (1 - q), ss: q * q };
}

/** How many of each genotype live to grow up, per child born. */
export function fitness(region, dominant) {
  const malaria = region === 'malaria';
  if (dominant) {
    // one copy is the disease: every carrier is ill, so the malaria protection
    // is worth nothing to anyone who has the allele
    return { nn: malaria ? 1 - MORT.malaria : 1, ns: 1 - MORT.sickle, ss: 1 - MORT.sickle };
  }
  return {
    nn: malaria ? 1 - MORT.malaria : 1,
    ns: malaria ? 1 - MORT.malariaCarrier : 1,
    ss: 1 - MORT.sickle,
  };
}

/** One generation of selection. */
export function stepP(p, region, dominant) {
  const w = fitness(region, dominant);
  const g = genotypes(p);
  const a = g.nn * w.nn, b = g.ns * w.ns, d = g.ss * w.ss;
  const wbar = a + b + d;
  if (wbar <= 0) return 0;
  return (b / 2 + d) / wbar;
}

/** Child deaths per 1000 children in one generation, split by cause. */
export function childDeaths(p, region, dominant) {
  const g = genotypes(p);
  const mal = region === 'malaria' ? MORT.malaria : 0;
  const malCar = region === 'malaria' ? MORT.malariaCarrier : 0;
  const malaria = 1000 * (dominant ? g.nn * mal : g.nn * mal + g.ns * malCar);
  const sickle = 1000 * (dominant ? (g.ns + g.ss) * MORT.sickle : g.ss * MORT.sickle);
  return { malaria, sickle, total: malaria + sickle };
}

/** Deaths at the frequency, minus the deaths at the best frequency. */
export const extraDeaths = (p) => childDeaths(p, 'malaria', false).total - D_BEST;

/** p after n generations. */
export function runTo(p0, region, dominant, n) {
  let p = p0;
  for (let i = 0; i < n; i++) p = stepP(p, region, dominant);
  return p;
}

/** The whole p trace of a run, one entry per generation. */
export function traceTo(p0, region, dominant, n) {
  const out = [p0];
  for (let i = 0; i < n; i++) out.push(stepP(out[i], region, dominant));
  return out;
}

/**
 * How many generations the allele takes to fall below `target`, in this world.
 * The recessive is the number the slide quotes: from 30 per cent it needs 1 109
 * generations to reach 0.1 per cent, and a made-dominant allele needs three.
 */
export function gensTo(p0, region, dominant, target) {
  let p = p0;
  for (let g = 0; g < 200000; g++) {
    p = stepP(p, region, dominant);
    if (p < target) return g;
  }
  return 200000;
}

// -- One generation's cohort of children --------------------------------------------

/**
 * n children born this generation: their genotype (0 NN, 1 carrier, 2 sickle),
 * when each appears, and when each dies. Deterministic for a given seed, and the
 * seed moves with the cohort, so the board churns instead of flickering.
 * `died` is a fraction of the cohort's life, and 0.36..0.96 of it, so the deaths
 * come after the children are all up and are spread out.
 */
export function makeCohort(p, region, dominant, n, seed) {
  const g = genotypes(p);
  const w = fitness(region, dominant);
  const rnd = mulberry32((seed | 0) * 977 + 13);
  const nSS = Math.round(g.ss * n);
  const nNS = Math.round(g.ns * n);
  const slots = [];
  for (let i = 0; i < nSS; i++) slots.push(2);
  for (let i = 0; i < nNS; i++) slots.push(1);
  for (let i = slots.length; i < n; i++) slots.push(0);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const t = slots[i]; slots[i] = slots[j]; slots[j] = t;
  }
  const people = slots.map((k) => {
    const d = Math.max(0, 1 - w[k]);
    const cause = k === 2 || (dominant && k === 1) ? 'sickle' : 'malaria';
    const dies = d > 0.001 && rnd() < d;
    return {
      k,
      cause,
      ill: k === 2 || (dominant && k === 1),
      born: rnd() * 0.22,
      died: dies ? 0.36 + 0.6 * Math.sqrt(rnd()) * Math.min(1, d) : Infinity,
    };
  });
  return { people, p, n };
}

/**
 * The whole population: p, the generation clock, the cohort on the board and a
 * run in progress. `busy` is what keeps the loop awake for the whole 6.5 s.
 */
export class Population {
  constructor(o = {}) {
    this.reset(o);
  }

  reset(o = {}) {
    this.region = o.region ?? 'none';
    this.dominant = !!o.dominant;
    this.p0 = o.p ?? P0;
    this.n = o.n ?? 40;
    this.seed = o.seed ?? 7;
    this.runGens = o.gens ?? RUN_GENS;
    this.runSecs = o.secs ?? RUN_SECS;
    this.cohorts = o.cohorts ?? COHORTS;
    this.p = this.p0;
    this.gens = 0;
    this.gensF = 0;
    this.trace = [this.p0];
    this.phase = 'idle';
    this.runT = 0;
    this.cohortIdx = 0;
    this.cohortT = 0;
    this.cohort = makeCohort(this.p0, this.region, this.dominant, this.n, this.seed);
    this.ran = false;
    this.done = false;
    return this;
  }

  get busy() { return this.phase === 'run'; }
  /** 0..1 through the current cohort's life; 0.35 shows a living generation. */
  get cohortSecs() { return this.runSecs / this.cohorts; }
  get cohortU() { return this.phase === 'run' ? Math.min(1, this.cohortT / this.cohortSecs) : 0.35; }
  /** Deaths of the generation on the clock right now. */
  get deaths() { return childDeaths(this.p, this.region, this.dominant); }
  get carriers() { return genotypes(this.p).ns; }

  run() {
    if (this.phase === 'run') return false;
    this.phase = 'run';
    this.runT = 0;
    this.gens = 0;
    this.gensF = 0;
    this.trace = [this.p0];
    this.cohortIdx = 0;
    this.cohortT = 0;
    this.cohort = makeCohort(this.p0, this.region, this.dominant, this.n, this.seed);
    this.ran = true;
    this.done = false;
    return true;
  }

  /** Advance by d seconds. Returns 'done' on the frame a run ends. */
  step(d) {
    if (this.phase !== 'run') return null;
    this.cohortT += d;
    this.runT = Math.min(this.runSecs, this.runT + d);
    const gF = (this.runT / this.runSecs) * this.runGens;
    while (this.trace.length <= Math.floor(gF) && this.trace.length <= this.runGens) {
      this.trace.push(stepP(this.trace[this.trace.length - 1], this.region, this.dominant));
    }
    this.gensF = gF;
    this.gens = this.trace.length - 1;
    this.p = this.trace[this.trace.length - 1];
    const cF = (this.runT / this.runSecs) * this.cohorts;
    const ci = Math.min(this.cohorts - 1, Math.floor(cF));
    if (ci !== this.cohortIdx) {
      this.cohortIdx = ci;
      this.cohortT = 0;
      const at = Math.min(this.trace.length - 1, Math.round((ci * this.runGens) / this.cohorts));
      this.cohort = makeCohort(this.trace[at], this.region, this.dominant, this.n, this.seed + ci);
    }
    if (this.runT >= this.runSecs) {
      this.phase = 'idle';
      this.gensF = this.runGens;
      this.gens = this.runGens;
      this.cohortT = 0;
      this.done = true;
      return 'done';
    }
    return null;
  }
}

// -- A person ------------------------------------------------------------------------

/**
 * The two allele dots, the way a chest badge, on their own plate so they read
 * against any shirt. k: 0 none, 1 one copy, 2 two. o: { r, grey }
 */
export function drawCopies(ctx, c, x, y, k, o = {}) {
  const r = o.r ?? 2.5;
  const gap = r * 1.4;
  const a = o.grey ? mix(c.stroke, c.bgSurface, 0.5) : c.s1;
  const b = o.grey ? mix(c.stroke, c.bgSurface, 0.5) : c.s6;
  ctx.save();
  const pw = gap + r + 1.4;
  const ph = r + 1.4;
  const plate = mix(c.bgSurface, c.label, 0.32);
  stadium(ctx, x - pw, y - ph + 2.2, pw * 2, ph * 2);
  ctx.fillStyle = darken(plate, 0.4);
  ctx.fill();
  stadium(ctx, x - pw, y - ph, pw * 2, ph * 2);
  ctx.fillStyle = plate;
  ctx.fill();
  const put = (dx, col) => {
    ctx.beginPath(); ctx.arc(x + dx, y + 1, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.45); ctx.fill();
    ctx.beginPath(); ctx.arc(x + dx, y, r, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
    ctx.beginPath(); ctx.arc(x + dx - r * 0.32, y - r * 0.34, r * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.6); ctx.fill();
  };
  if (k === 0) { put(-gap, a); put(gap, a); }
  else if (k === 1) { put(-gap, a); put(gap, b); }
  else { put(-gap, b); put(gap, b); }
  ctx.restore();
}

/**
 * One child, about 34 px tall at s = 1. o: { k, ill, dead, cause, pop, t, ph }.
 * The copies badge is the science; the face says whether the child is well.
 */
export function drawPerson(ctx, c, x, y, s, o) {
  const dead = !!o.dead;
  const ill = !!o.ill;
  const pop = o.pop ?? 1;
  const t = o.t ?? 0;
  const ph = o.ph ?? 0;
  const bob = dead ? 0 : Math.sin(t * 1.6 + ph * 1.7) * 0.7;
  const tone = ph % 3;
  let skin = mix(c.s8, c.bgDeep, tone === 1 ? 0.16 : tone === 2 ? 0.38 : 0.27);
  let shirt = mix(c.s3, c.bgDeep, 0.16);
  let hair = mix(c.bgDeep, c.s8, 0.25);
  if (ill) { skin = mix(c.label, c.s6, 0.4); shirt = mix(c.s4, c.bgDeep, 0.24); }
  if (dead) {
    skin = mix(c.stroke, c.bgDeep, 0.3);
    shirt = mix(o.cause === 'sickle' ? c.s4 : c.mold, c.bgDeep, 0.42);
  }
  ctx.save();
  ctx.translate(x, y + bob);
  // the ground the child stands on
  ellipse(ctx, 0, 15.5, 8.5, 2.6);
  ctx.fillStyle = alpha(darken(c.bgDeep, 0.2), 0.5);
  ctx.fill();
  ctx.scale(s * pop, s * pop);
  if (dead) ctx.globalAlpha *= 0.8;
  ctx.lineCap = 'round';
  // legs
  ctx.strokeStyle = darken(shirt, 0.5);
  ctx.lineWidth = 2.5;
  for (const dx of [-3.4, 3.4]) {
    ctx.beginPath(); ctx.moveTo(dx, 6); ctx.lineTo(dx, 14); ctx.stroke();
  }
  // body: cushion then fill
  rr(ctx, -9, -2, 18, 16, 5);
  ctx.fillStyle = darken(shirt, 0.38);
  ctx.fill();
  rr(ctx, -9, -5, 18, 16, 5);
  ctx.fillStyle = shirt;
  ctx.fill();
  ellipse(ctx, -4, -2.6, 4, 1.8, -0.3);
  ctx.fillStyle = lighten(shirt, 0.45);
  ctx.fill();
  // the copies badge
  drawCopies(ctx, c, 0, 2.2, o.k, { r: 2.7, grey: dead });
  // head: cushion then fill
  ctx.beginPath(); ctx.arc(0, -9.4, 7.6, 0, Math.PI * 2);
  ctx.fillStyle = darken(skin, 0.34);
  ctx.fill();
  ctx.beginPath(); ctx.arc(0, -11, 7.6, 0, Math.PI * 2);
  ctx.fillStyle = skin;
  ctx.fill();
  // hair
  ctx.beginPath();
  ctx.arc(0, -11.4, 7.5, Math.PI * 1.08, Math.PI * 1.98);
  ctx.lineTo(6.6, -10.4);
  ctx.quadraticCurveTo(3.2, -13.6, -0.4, -12.8);
  ctx.quadraticCurveTo(-4.4, -12.2, -6.8, -9.6);
  ctx.closePath();
  ctx.fillStyle = dead ? darken(skin, 0.3) : hair;
  ctx.fill();
  ellipse(ctx, -3, -13.6, 2.9, 1.6, -0.5);
  ctx.fillStyle = lighten(skin, 0.4);
  ctx.fill();
  // eyes
  const ex = 2.8, ey = -11.6, er = 1.2;
  if (dead || ill) {
    ctx.strokeStyle = darken(skin, 0.75);
    ctx.lineWidth = 1.5;
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sgn * ex - er, ey - er); ctx.lineTo(sgn * ex + er, ey + er);
      ctx.moveTo(sgn * ex + er, ey - er); ctx.lineTo(sgn * ex - er, ey + er);
      ctx.stroke();
    }
  } else {
    for (const sgn of [-1, 1]) {
      ctx.beginPath(); ctx.arc(sgn * ex, ey, er, 0, Math.PI * 2);
      ctx.fillStyle = darken(skin, 0.82); ctx.fill();
      ctx.beginPath(); ctx.arc(sgn * ex - 0.35, ey - 0.4, er * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = lighten(skin, 0.85); ctx.fill();
    }
  }
  // mouth
  ctx.beginPath();
  if (dead) ctx.arc(0, -5.4, 1.7, Math.PI * 1.15, Math.PI * 1.85);
  else if (ill) ctx.arc(0, -5.2, 1.7, Math.PI * 1.1, Math.PI * 1.9);
  else ctx.arc(0, -6.2, 1.9, Math.PI * 0.15, Math.PI * 0.85);
  ctx.strokeStyle = darken(skin, 0.66);
  ctx.lineWidth = 1.4;
  ctx.stroke();
  if (ill && !dead) {                       // a sweat drop: the sign of the disease
    ctx.beginPath();
    ctx.moveTo(7.2, -13);
    ctx.quadraticCurveTo(9, -9.8, 7.2, -8.6);
    ctx.quadraticCurveTo(5.4, -9.8, 7.2, -13);
    ctx.closePath();
    ctx.fillStyle = c.glass;
    ctx.fill();
  }
  ctx.restore();
}

/**
 * The population board: `rows` by `cols` children, drawn at the cohort's own
 * clock. o: { cols, rows, cohort, u, t }
 */
export function drawBoard(ctx, c, x, y, w, h, o) {
  const cols = o.cols, rows = o.rows;
  const cell = Math.min(w / cols, h / rows);
  const x0 = x + (w - cell * cols) / 2 + cell / 2;
  const y0 = y + (h - cell * rows) / 2 + cell / 2;
  const u = o.u;
  const s = cell / 43;
  for (let i = 0; i < o.cohort.people.length; i++) {
    const per = o.cohort.people[i];
    if (u < per.born) continue;
    const pop = u < per.born + 0.22 ? outBack((u - per.born) / 0.22) : 1;
    const dead = u >= per.died;
    const cx = x0 + (i % cols) * cell;
    const cy = y0 + Math.floor(i / cols) * cell;
    drawPerson(ctx, c, cx, cy, s, { k: per.k, ill: per.ill, dead, cause: per.cause, pop, t: o.t, ph: i });
  }
  return { cell, x0, y0 };
}

/** A mosquito, for the region that has one. o: { alpha, dir } */
export function drawMosquito(ctx, c, x, y, s, t, o = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * (o.dir ?? 1), s);
  ctx.globalAlpha *= o.alpha ?? 1;
  const flap = 0.55 + 0.45 * Math.abs(Math.sin(t * 22));
  ellipse(ctx, 0, 2.5, 9, 9);
  ctx.fillStyle = darken(c.waste, 0.15);
  ctx.fill();
  ellipse(ctx, 0, 0, 9, 9);
  ctx.fillStyle = mix(c.stroke, c.label, 0.42);
  ctx.fill();
  ellipse(ctx, -2.6, -3, 3.2, 1.7, -0.5);
  ctx.fillStyle = lighten(mix(c.stroke, c.label, 0.42), 0.45);
  ctx.fill();
  for (const sgn of [-1, 1]) {
    ellipse(ctx, sgn * 8, -5.5, 6.4, 2.6 * flap, sgn * 0.5);
    ctx.fillStyle = alpha(c.glass, 0.55);
    ctx.fill();
  }
  ctx.strokeStyle = darken(c.bgDeep, 0.1);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-1 + i * 3.4, 6);
    ctx.lineTo(-5 + i * 4.2, 13);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(8, 1);
  ctx.lineTo(17, 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(5.4, -1.6, 2.4, 0, Math.PI * 2);
  ctx.fillStyle = lighten(mix(c.stroke, c.label, 0.42), 0.5);
  ctx.fill();
  ctx.restore();
}

// -- The allele bar and readouts ----------------------------------------------------

/** One stadium split at p, with a bright notch on the split. No text inside. */
export function drawAlleleBar(ctx, c, x, y, w, h, p, col = c.s6) {
  const lo = mix(c.bgDeep, col, 0.5);
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(lo, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = lo;
  ctx.fill();
  const wA = Math.max(h, w * clamp(p, 0, 1));
  if (wA > h * 0.5) {
    ctx.save();
    rr(ctx, x, y, wA, h, h / 2);
    ctx.clip();
    ctx.fillStyle = col;
    ctx.fillRect(x, y, wA, h);
    ctx.fillStyle = lighten(col, 0.45);
    ctx.fillRect(x + 4, y + 3, Math.max(0, wA - 8), Math.max(2, h * 0.2));
    ctx.restore();
  }
  const mx = x + w * clamp(p, 0, 1);
  ctx.beginPath();
  ctx.moveTo(mx, y - 3);
  ctx.lineTo(mx + 5, y - 9);
  ctx.lineTo(mx - 5, y - 9);
  ctx.closePath();
  ctx.fillStyle = c.label;
  ctx.fill();
}

/**
 * A big number on its own chip, so the fill it sits on is its own. `x` is the
 * chip's right edge; an optional label is set to its left, clear of the chip.
 */
export function drawBigNumber(ctx, c, x, y, text, o = {}) {
  const px = o.px ?? 30;
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.font = font(c, 800, px, true);
  const w = ctx.measureText(text).width + 30;
  const h = px + 12;
  const x0 = x - w;
  stadium(ctx, x0, y - h / 2 + 3, w, h);
  ctx.fillStyle = darken(o.bg ?? c.accent, 0.4);
  ctx.fill();
  rr(ctx, x0, y - h / 2, w, h, h / 2);
  ctx.fillStyle = o.bg ?? c.accent;
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = c.bgDeep;
  ctx.fillText(text, x0 + w / 2, y + 2);
  if (o.label) {
    ctx.textAlign = 'right';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText(o.label, x0 - 18, y + 1);
  }
  ctx.restore();
  return { x: x0, y: y - h / 2, w, h };
}

/**
 * One row of the deaths tally: a label chip, a bar scaled to `max`, and the
 * number. The label sits in a fixed column so two rows are directly comparable.
 */
export const DEATH_LABEL_W = 86;
export function drawDeathBar(ctx, c, x, y, w, h, v, max, col, label) {
  const mid = y + h / 2;
  pill(ctx, c, label, x, mid, { bg: col, size: 14, align: 'left' });
  const bx = x + DEATH_LABEL_W;
  rr(ctx, bx, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(mix(c.bgSurface, c.stroke, 0.5), 0.3);
  ctx.fill();
  rr(ctx, bx, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.42);
  ctx.fill();
  const wv = Math.max(0, Math.min(1, v / max)) * w;
  if (wv > 2) {
    ctx.save();
    rr(ctx, bx, y, wv, h, h / 2);
    ctx.clip();
    ctx.fillStyle = col;
    ctx.fillRect(bx, y, wv, h);
    ctx.fillStyle = lighten(col, 0.4);
    ctx.fillRect(bx + 3, y + 3, Math.max(0, wv - 6), Math.max(2, h * 0.24));
    ctx.restore();
  }
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 16);
  ctx.fillText(String(Math.round(v)), bx + w + 12, mid + 1);
  ctx.restore();
  return bx + w + 12;
}

// -- The two graphs -------------------------------------------------------------------

/** How each of the two causes is split, as a stacked bar with a live-outside label. */
export function drawSplitBar(ctx, c, x, y, w, h, malaria, sickle, total) {
  const n = total || 1;
  const wm = (w * malaria) / n;
  const ws = (w * sickle) / n;
  const wd = w - wm - ws;
  rr(ctx, x, y + 4, w, h, h / 2);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgDeep, c.s3, 0.35);
  ctx.fill();
  const seg = (dx, ww, col) => {
    if (ww < 0.6) return;
    ctx.save();
    rr(ctx, x + dx, y, Math.max(ww, h), h, h / 2);
    ctx.clip();
    ctx.fillStyle = col;
    ctx.fillRect(x + dx, y, Math.max(ww, h), h);
    ctx.fillStyle = lighten(col, 0.4);
    ctx.fillRect(x + dx + 3, y + 3, Math.max(0, Math.max(ww, h) - 6), Math.max(2, h * 0.24));
    ctx.restore();
  };
  seg(0, wm, c.s6);
  seg(wm, ws, c.s4);
  return { wm, ws };
}

const PLOT_INK = (c) => mix(c.bgSurface, c.stroke, 0.55);

/**
 * The allele-frequency graph: p against generations, one or two runs.
 * o: { x, y, w, h, yMax, xMax, series: [{ pts, col, ghost }], now, tick }
 */
export function drawFreqGraph(ctx, c, o) {
  const { x, y, w, h } = o;
  const yMax = o.yMax ?? 0.5;
  const xMax = o.xMax ?? RUN_GENS;
  const px = (g) => x + (g / xMax) * w;
  const py = (p) => y + h - (clamp(p, 0, yMax) / yMax) * h;
  ctx.save();
  // gridlines and tick labels
  for (const f of [0, 0.5, 1]) {
    const gy = py(yMax * f);
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
    ctx.lineWidth = 2;
    ctx.strokeStyle = f === 0 ? PLOT_INK(c) : alpha(PLOT_INK(c), 0.5);
    ctx.stroke();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(yMax * f * 100)}%`, x - 8, gy);
  }
  for (const f of [0, 0.5, 1]) {
    const gx = px(xMax * f);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = f === 0 ? 'left' : f === 1 ? 'right' : 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(String(Math.round(xMax * f)), gx, y + h + 6);
  }
  // the runs
  for (const s of o.series || []) {
    if (!s.pts || s.pts.length < 2) continue;
    const upto = s.ghost ? s.pts.length - 1 : Math.max(1, Math.min(s.pts.length - 1, Math.floor(s.now ?? 0)));
    const frac = s.ghost ? 1 : clamp((s.now ?? 0) - upto, 0, 1);
    ctx.beginPath();
    ctx.moveTo(px(0), py(s.pts[0]));
    for (let i = 1; i <= upto; i++) ctx.lineTo(px(i), py(s.pts[i]));
    if (!s.ghost) ctx.lineTo(px(upto + frac), py(s.pts[upto] + (s.pts[upto + 1] - s.pts[upto]) * frac));
    ctx.lineWidth = s.ghost ? 3 : 4;
    ctx.strokeStyle = s.ghost ? mix(c.bgSurface, s.col, 0.4) : s.col;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (s.ghost) ctx.setLineDash([7, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (!s.ghost) {
      const ex = px(upto + frac), ey = py(s.pts[upto] + (s.pts[upto + 1] - s.pts[upto]) * frac);
      ctx.beginPath();
      ctx.arc(ex, ey + 2, 7, 0, Math.PI * 2);
      ctx.fillStyle = darken(s.col, 0.4);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex, ey, 7, 0, Math.PI * 2);
      ctx.fillStyle = s.col;
      ctx.fill();
    }
  }
  // where the run started, so an empty plot is not a blank one
  if (o.start != null) {
    const sy = py(o.start);
    ctx.beginPath();
    ctx.moveTo(x, sy);
    ctx.lineTo(x + w, sy);
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = alpha(c.accent, 0.45);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(x + 4, sy, 5, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.accent, 0.7);
    ctx.fill();
  }
  // the target line, when the run has one to settle at
  if (o.mark != null) {
    const my = py(o.mark);
    ctx.beginPath();
    ctx.moveTo(x, my);
    ctx.lineTo(x + w, my);
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 5]);
    ctx.strokeStyle = alpha(c.good, 0.75);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
  return { px, py };
}

/**
 * The deaths graph: how many more children die per 1000 than at the best
 * frequency, against the starting frequency. The curve is the whole answer.
 * o: { x, y, w, h, now, best }
 */
export function drawDeathsGraph(ctx, c, o) {
  const { x, y, w, h } = o;
  const yMax = 700;
  const px = (p) => x + clamp(p, 0, 1) * w;
  const py = (e) => y + h - clamp(e / yMax, 0, 1) * h;
  ctx.save();
  for (const e of [0, 350, 700]) {
    const gy = py(e);
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
    ctx.lineWidth = 2;
    ctx.strokeStyle = e === 0 ? PLOT_INK(c) : alpha(PLOT_INK(c), 0.5);
    ctx.stroke();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(e), x - 8, gy);
  }
  for (const f of [0, 0.5, 1]) {
    const gx = px(f);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = f === 0 ? 'left' : f === 1 ? 'right' : 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`${Math.round(f * 100)}%`, gx, y + h + 6);
  }
  // the curve
  ctx.beginPath();
  for (let i = 0; i <= 100; i++) {
    const p = i / 100;
    const gx = px(p), gy = py(extraDeaths(p));
    if (i === 0) ctx.moveTo(gx, gy); else ctx.lineTo(gx, gy);
  }
  ctx.lineWidth = 4;
  ctx.strokeStyle = c.s1;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
  // the floor: no extra deaths at all
  ctx.beginPath();
  ctx.moveTo(px(o.best), py(0));
  ctx.lineTo(px(1), py(0));
  ctx.lineWidth = 3;
  ctx.strokeStyle = alpha(c.good, 0.8);
  ctx.stroke();
  // the best frequency
  const bx = px(o.best), by = py(0);
  ctx.beginPath();
  ctx.arc(bx, by + 2, 8, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.good, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx, by, 8, 0, Math.PI * 2);
  ctx.fillStyle = c.good;
  ctx.fill();
  // the marker's own crosshair
  const mx = px(o.now), my = py(extraDeaths(o.now));
  ctx.beginPath();
  ctx.moveTo(mx, y);
  ctx.lineTo(mx, y + h);
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = alpha(c.warning, 0.85);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(mx, my + 2, 9, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.warning, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(mx, my, 9, 0, Math.PI * 2);
  ctx.fillStyle = c.warning;
  ctx.fill();
  sparkle(ctx, mx - 3, my - 3, 3.4, lighten(c.warning, 0.7));
  ctx.restore();
  return { px, py, bx, by };
}

// -- The map of the malaria belt ---------------------------------------------------------

const AFRICA = [
  [-5.9, 35.8], [-9.5, 32], [-13, 27], [-17, 21], [-16.5, 16], [-17.5, 14.7], [-16, 12], [-13, 9],
  [-11, 7.5], [-8, 5], [3, 6], [6, 4], [9, 4], [9, -1], [12, -6], [13, -9], [15, -18], [18, -29],
  [20, -34.8], [25, -34], [28, -32.5], [32, -29], [33, -26], [35, -24], [36, -21], [40, -16],
  [40.5, -12], [39.5, -8], [43, -2], [48, 2], [51, 11], [48, 12], [44, 11], [43, 11], [39, 15],
  [37, 19], [37, 22], [35, 25], [34, 28], [32, 31], [27, 31], [25, 32], [20, 32], [17, 31],
  [15, 32], [11, 33], [10, 37], [8, 37], [3, 37], [-2, 35.5],
];

const EURASIA = [
  [-9.5, 37], [-9.5, 43], [-2, 43.5], [-4.5, 48.5], [0, 49.5], [4, 51.5], [8, 54], [7, 57.5],
  [11, 58.5], [13, 55], [19, 54.5], [21, 56], [24, 57.5], [28, 60], [24, 60], [21, 63], [25, 66],
  [31, 70], [35, 68], [40, 66], [45, 68], [55, 68], [60, 71], [70, 73], [80, 73], [90, 76],
  [100, 77], [112, 74], [112, 22], [110, 21], [108, 16], [106, 10], [103, 4], [100, 6], [98, 12],
  [94, 16], [92, 21], [88, 22], [85, 20], [81, 16], [80, 10], [77, 8], [73, 15], [70, 20],
  [68, 24], [62, 25], [57, 26], [52, 27], [48, 30], [43, 30], [38, 36], [35, 36], [30, 36],
  [26, 38], [22, 39], [19, 40], [15, 40], [12, 38], [16, 41], [13, 44], [10, 44], [7, 43],
  [3, 43], [0, 40], [-2, 37], [-9.5, 36],
];

/** The historical malaria range, as fat strokes in lon/lat, drawn over the land. */
const BELT = [
  { pts: [[-17, 11], [-10, 7], [0, 6], [10, 4], [20, 7]], w: 17 },
  { pts: [[25, 1], [31, 8], [36, 14], [39, 21]], w: 12 },
  { pts: [[-6, 36], [10, 36], [25, 36], [37, 33]], w: 9 },
  { pts: [[40, 24], [49, 22], [56, 20]], w: 8 },
  { pts: [[70, 21], [78, 25], [88, 24]], w: 12 },
];

export const MAP_LON0 = -22;
export const MAP_LON1 = 112;
export const MAP_LAT1 = 80;
export const MAP_LAT0 = -44;
export const MAP_RATIO = (MAP_LAT1 - MAP_LAT0) / (MAP_LON1 - MAP_LON0);

/** The three places the slide names, and the carrier rate the model gives each. */
export const PLACES = [
  { n: 1, name: 'West Africa', rate: '1 in 4', lon: 2, lat: 8 },
  { n: 2, name: 'Mediterranean', rate: '1 in 10', lon: 18, lat: 34.5 },
  { n: 3, name: 'India', rate: '1 in 12', lon: 78, lat: 22 },
];

export function mapProject(x, y, w, lon, lat) {
  const k = w / (MAP_LON1 - MAP_LON0);
  return [x + (lon - MAP_LON0) * k, y + (MAP_LAT1 - lat) * k];
}

function landPath(ctx, x, y, w) {
  ctx.beginPath();
  for (const poly of [AFRICA, EURASIA]) {
    poly.forEach(([lon, lat], i) => {
      const [px, py] = mapProject(x, y, w, lon, lat);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath();
  }
}

/** The malaria map: sea, the Old World, the belt clipped to the land, three pins. */
export function drawMap(ctx, c, x, y, w, o = {}) {
  const h = w * MAP_RATIO;
  const land = mix(c.wood, c.bgDeep, 0.42);
  const sea = mix(c.water, c.bgDeep, 0.62);
  ctx.save();
  rr(ctx, x - 6, y - 6, w + 12, h + 12, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, x - 6, y - 6, w + 12, h + 12, 11);
  ctx.fillStyle = sea;
  ctx.fill();
  ctx.save();
  rr(ctx, x - 6, y - 6, w + 12, h + 12, 11);
  ctx.clip();
  // the cushion under the land
  ctx.save();
  ctx.translate(0, 4);
  landPath(ctx, x, y, w);
  ctx.fillStyle = darken(land, 0.4);
  ctx.fill();
  ctx.restore();
  landPath(ctx, x, y, w);
  ctx.fillStyle = land;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = lighten(land, 0.25);
  ctx.stroke();
  // the belt, only on the land
  ctx.save();
  landPath(ctx, x, y, w);
  ctx.clip();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const b of BELT) {
    const k = w / (MAP_LON1 - MAP_LON0);
    ctx.beginPath();
    b.pts.forEach(([lon, lat], i) => {
      const [px, py] = mapProject(x, y, w, lon, lat);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.lineWidth = b.w * k;
    ctx.strokeStyle = alpha(c.bad, o.beltA ?? 0.3);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
  // the pins
  for (const pl of PLACES) {
    const [px, py] = mapProject(x, y, w, pl.lon, pl.lat);
    // a plate, not a bare disc, so the number sits on its own fill; the lift
    // is drawn as arcs so it is never mistaken for the plate
    stadium(ctx, px - 15, py - 12, 30, 30);
    ctx.fillStyle = darken(c.accent, 0.4);
    ctx.fill();
    rr(ctx, px - 15, py - 15, 30, 30, 15);
    ctx.fillStyle = c.accent;
    ctx.fill();
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 800, 17);
    ctx.fillText(String(pl.n), px, py + 1);
    ctx.restore();
  }
  ctx.restore();
  return { h };
}

/** The legend card that names the three places and the belt. */
export function drawMapLegend(ctx, c, x, y, w, h, o = {}) {
  const land = mix(c.wood, c.bgDeep, 0.42);
  ctx.save();
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.stroke();
  pill(ctx, c, o.title ?? 'where it is common', x + 16, y + 24, { bg: c.s5, size: 15, align: 'left' });
  PLACES.forEach((pl, i) => {
    const ry = y + 66 + i * 58;
    stadium(ctx, x + 17, ry - 13, 26, 28);
    ctx.fillStyle = darken(c.accent, 0.4); ctx.fill();
    rr(ctx, x + 17, ry - 16, 26, 28, 13);
    ctx.fillStyle = c.accent; ctx.fill();
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 800, 15);
    ctx.fillText(String(pl.n), x + 29, ry);
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.fillText(pl.name, x + 52, ry - 10);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText(`${pl.rate} carry it`, x + 52, ry + 11);
  });
  const by = y + 66 + 3 * 58 + 6;
  ctx.beginPath();
  ctx.moveTo(x + 16, by - 12);
  ctx.lineTo(x + w - 16, by - 12);
  ctx.lineWidth = 2;
  ctx.strokeStyle = alpha(c.stroke, 0.7);
  ctx.stroke();
  rr(ctx, x + 16, by + 6, 30, 16, 5);
  ctx.fillStyle = darken(mix(land, c.bad, 0.4), 0.35);
  ctx.fill();
  rr(ctx, x + 16, by + 3, 30, 16, 5);
  ctx.fillStyle = mix(land, c.bad, 0.4);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 15);
  ctx.fillText('malaria belt', x + 56, by + 11);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.fillText('for thousands of years', x + 16, by + 42);
  ctx.restore();
  return { by };
}

/** A little map of a coast, for the Lens card row about malaria. */
export function drawBeltIcon(ctx, c, x, y) {
  ctx.save();
  rr(ctx, x - 18, y - 12, 36, 24, 5);
  ctx.fillStyle = mix(c.water, c.bgDeep, 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 10);
  ctx.lineTo(x - 6, y - 10);
  ctx.lineTo(x + 4, y + 2);
  ctx.lineTo(x + 13, y - 9);
  ctx.lineTo(x + 15, y + 10);
  ctx.closePath();
  ctx.fillStyle = mix(c.wood, c.bgDeep, 0.42);
  ctx.fill();
  ctx.strokeStyle = alpha(c.bad, 0.85);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 12, y + 5);
  ctx.quadraticCurveTo(x - 1, y - 1, x + 12, y - 4);
  ctx.stroke();
  ctx.restore();
}

/**
 * A tick or a cross in a disc, drawn as strokes: the course font has no glyph
 * for either, so a chip carrying one would print as an empty box.
 */
export function drawMark(ctx, c, x, y, r, ok, col) {
  ctx.save();
  rr(ctx, x - r, y - r + 3, r * 2, r * 2, r * 0.6);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  rr(ctx, x - r, y - r, r * 2, r * 2, r * 0.6);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = Math.max(2, r * 0.32);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.44, y + r * 0.04);
    ctx.lineTo(x - r * 0.1, y + r * 0.38);
    ctx.lineTo(x + r * 0.46, y - r * 0.36);
  } else {
    ctx.moveTo(x - r * 0.38, y - r * 0.38);
    ctx.lineTo(x + r * 0.38, y + r * 0.38);
    ctx.moveTo(x + r * 0.38, y - r * 0.38);
    ctx.lineTo(x - r * 0.38, y + r * 0.38);
  }
  ctx.stroke();
  ctx.restore();
}
