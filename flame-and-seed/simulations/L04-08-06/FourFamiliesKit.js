/**
 * FourFamiliesKit - lesson IV.8, "Ledger duel IV": the Lens that walks a
 * sample tagging molecules by family, the four families and the drawings that
 * tell them apart, the walk model and its numbers, and the ledger the three
 * samples fill in.
 *
 * Not a scene: no class in here is a StoryScene. FourFamiliesScene drives it.
 *
 * The numbers are the sim's own. One walk is the Lens meeting WALK_N = 24
 * molecules, in a fixed crowd layout that both seeds share, so the two seed
 * rows differ only where the slide says they differ: the SHAPE of the
 * proteins. Nucleotide units come from the drawn molecules - RNA_UNITS per
 * drawn strand, DNA_UNITS per drawn helix - which is the second row of the
 * Lens card. Nothing is randomised at run time: one seed (11) shuffles all
 * three queues, so a comparison is never decided by luck.
 *
 * Colour language, kept apart on purpose:
 *   fats s8, sugars broth, proteins s5, nucleotide units s3, RNA s4, DNA s7.
 * RNA and DNA keep the colours the earlier IV.8 lessons gave them (TapeKit).
 */
import {
  rr, ellipse, font, alpha, mix, lighten, darken, mulberry32, blob,
} from '../shared/StoryKit.js';
import { bar, drawSugar, drawTape, drawDeadEyes } from '../L04-08-02/TapeKit.js';
import { drawSeed } from '../L00-01-03/SeedKit.js';

export { drawSeed, drawSugar, drawTape, drawDeadEyes };

// -- The lesson's numbers ---------------------------------------------------------------

/** Molecules the Lens meets in one walk. */
export const WALK_N = 24;
/** Seconds one walk takes on screen. */
export const WALK_S = 7.2;
/** Seconds the ledger keeps the row settling after the last tag. */
export const SETTLE_S = 0.7;
/** Nucleotide units one drawn RNA strand stands for. */
export const RNA_UNITS = 60;
/** Nucleotide units one drawn DNA helix stands for. */
export const DNA_UNITS = 600;

/** The three samples the slide puts out, in the slide's order. */
export const SAMPLES = [
  { key: 'oil', name: 'diya oil', row: 'oil', kind: 'oil' },
  { key: 'live', name: 'live seed', row: 'live', kind: 'seed' },
  { key: 'boiled', name: 'boiled seed', row: 'boiled', kind: 'seed', boiled: true },
];
export const SAMPLE_BY_KEY = Object.fromEntries(SAMPLES.map((s) => [s.key, s]));

/** The readout columns, in the order the Lens tags them. */
export const COLUMNS = [
  { key: 'fat', name: 'fats', col: 's8' },
  { key: 'sugar', name: 'sugars', col: 'broth' },
  { key: 'prot', name: 'proteins', col: 's5' },
  { key: 'nuc', name: 'nucleotide units', col: 's3' },
  { key: 'rna', name: 'RNA', col: 's4' },
  { key: 'dna', name: 'DNA', col: 's7' },
];

/**
 * The four families, as the glossary card names them. n(t) is how many of that
 * family a tally holds - proteins count folded AND unfolded, because a boiled
 * seed has nine of them just as surely as a live one has, and the fourth family
 * is counted in CHAINS here, the way the other three are counted in molecules.
 * The ledger's 'nucleotide units' column is the same chains at a finer
 * resolution, and is labelled as units so the two are never compared directly.
 */
export const FAMILIES = [
  { key: 'fat', name: 'fats', col: 's8', n: (t) => t.fat },
  { key: 'sugar', name: 'sugars', col: 'broth', n: (t) => t.sugar },
  { key: 'prot', name: 'proteins', col: 's5', n: (t) => t.folded + t.loose },
  { key: 'nuc', name: 'nucleotide chains', col: 's3', n: (t) => nucStrands(t) },
];

/** Colour of a molecule kind, from the theme only. */
export function molCol(c, kind) {
  if (kind === 'fat') return c.s8;
  if (kind === 'starch' || kind === 'sugar') return c.broth;
  if (kind === 'folded' || kind === 'loose') return c.s5;
  if (kind === 'rna' || kind === 'rna-cut') return c.s4;
  return c.s7;
}

const PARTNER = { A: 'T', T: 'A', G: 'C', C: 'G' };

// -- The walk model --------------------------------------------------------------------

export function emptyTally() {
  return { fat: 0, sugar: 0, folded: 0, loose: 0, rnaWhole: 0, rnaCut: 0, dnaWhole: 0, dnaCut: 0, nuc: 0 };
}

/** One molecule joins the tally. Nucleotides ride along with the two chain kinds. */
export function addMolecule(t, kind) {
  if (kind === 'fat') t.fat += 1;
  else if (kind === 'sugar' || kind === 'starch') t.sugar += 1;
  else if (kind === 'folded') t.folded += 1;
  else if (kind === 'loose') t.loose += 1;
  else if (kind === 'rna') { t.rnaWhole += 1; t.nuc += RNA_UNITS; }
  else if (kind === 'rna-cut') { t.rnaCut += 1; t.nuc += RNA_UNITS; }
  else if (kind === 'dna') { t.dnaWhole += 1; t.nuc += DNA_UNITS; }
  else if (kind === 'dna-cut') { t.dnaCut += 1; t.nuc += DNA_UNITS; }
  return t;
}

/** The Ledger's own line for each sample: what one walk of that sample found. */
export function queueFor(key, seed = 11) {
  const rnd = mulberry32(seed);
  let items;
  if (key === 'oil') {
    items = Array.from({ length: WALK_N }, () => 'fat');
  } else {
    const boiled = key === 'boiled';
    items = [];
    for (let i = 0; i < 4; i++) items.push('fat');
    for (let i = 0; i < 4; i++) items.push('starch');
    for (let i = 0; i < 4; i++) items.push('sugar');
    for (let i = 0; i < 9; i++) items.push(boiled ? 'loose' : 'folded');
    for (let i = 0; i < 2; i++) items.push(boiled ? 'rna-cut' : 'rna');
    items.push('dna');
  }
  for (let i = items.length - 1; i > 0; i--) {          // Fisher-Yates, one stream
    const j = Math.floor(rnd() * (i + 1));
    const tmp = items[i]; items[i] = items[j]; items[j] = tmp;
  }
  return items;
}

/**
 * The crowd under the Lens: WALK_N points in a golden-angle spiral, sorted
 * left to right so the scanning Lens meets them in the order it passes them.
 * The same layout for every sample, so only the tagging differs.
 */
export function crowdPositions(n = WALK_N, r = 78) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996;
    const rad = r * Math.sqrt((i + 0.5) / n);
    pts.push({ ax: Math.cos(a) * rad, ay: Math.sin(a) * rad, ph: i * 0.83 });
  }
  pts.sort((p, q) => p.ax - q.ax);
  return pts;
}

/** One walk in progress: the queue, the running tally, and how far it has got. */
export class Walk {
  constructor(key) { this.reset(key); }

  reset(key = this.key) {
    this.key = key;
    this.items = queueFor(key);
    this.pts = crowdPositions();
    this.tagged = 0;
    this.tally = emptyTally();
  }

  get n() { return this.items.length; }

  /** Tag everything the scan line has passed by progress u in [0, 1]. */
  advance(u) {
    const want = Math.min(this.n, Math.floor(Math.max(0, u) * this.n + 1e-6));
    while (this.tagged < want) {
      this.tagged += 1;
      addMolecule(this.tally, this.items[this.tagged - 1]);
    }
    return this.tagged;
  }

  /** How long ago (in walk-seconds) molecule i was tagged; Infinity if not yet. */
  tagAge(u, i) { return u * WALK_S - (i + 1) * (WALK_S / this.n); }

  /** The x the scan line has reached, in crowd-local units. */
  scanX(u) {
    const lo = this.pts[0].ax - 12;
    const hi = this.pts[this.n - 1].ax + 12;
    return lo + (hi - lo) * Math.max(0, Math.min(1, u));
  }
}

/**
 * How many nucleotide CHAINS a tally holds. The fourth family is counted in
 * chains, like the other three are counted in molecules; the ledger's
 * 'nucleotide units' cell is the same chains measured in their units.
 */
export function nucStrands(t) {
  return t.rnaWhole + t.rnaCut + t.dnaWhole + t.dnaCut;
}

/** The six ledger cells of a finished tally: a number and, where it matters, a word. */
export function cells(t) {
  const prot = t.folded + t.loose;
  const rna = t.rnaWhole + t.rnaCut;
  const dna = t.dnaWhole + t.dnaCut;
  return {
    fat: { n: t.fat, sub: '' },
    sugar: { n: t.sugar, sub: '' },
    prot: { n: prot, sub: t.folded ? 'folded' : (t.loose ? 'unfolded' : '') },
    nuc: { n: t.nuc, sub: '' },
    rna: { n: rna, sub: rna ? (t.rnaCut ? 'pieces' : 'short') : '' },
    dna: { n: dna, sub: dna ? (t.dnaCut ? 'broken' : 'intact') : '' },
  };
}

/** The one word a finished sample is read out as. */
export function verdict(key, t) {
  if (key === 'oil') return 'fats only';
  if (t.folded) return 'all folded';
  if (t.loose) return 'all unfolded';
  return 'read';
}

// -- Drawings --------------------------------------------------------------------------

/** A triglyceride: a glycerol head with three long tails. A face, because it is a molecule here. */
export function drawFat(ctx, c, x, y, s, o = {}) {
  const col = o.col ?? c.s8;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  for (const th of [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6]) {
    const x0 = x + Math.cos(th) * s * 0.45, y0 = y + Math.sin(th) * s * 0.45;
    const x1 = x + Math.cos(th) * s * 1.7, y1 = y + Math.sin(th) * s * 1.7;
    const lw = Math.max(2, Math.min(4, s * 0.42));
    bar(ctx, x0, y0 + 2, x1, y1 + 2, lw + 1.5);
    ctx.fillStyle = darken(col, 0.42);
    ctx.fill();
    bar(ctx, x0, y0, x1, y1, lw);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, x1, y1 + 2, s * 0.28, s * 0.28);
    ctx.fillStyle = darken(col, 0.42);
    ctx.fill();
    ellipse(ctx, x1, y1, s * 0.28, s * 0.28);
    ctx.fillStyle = lighten(col, 0.3);
    ctx.fill();
  }
  ellipse(ctx, x, y + 2.5, s * 0.82, s * 0.82);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ellipse(ctx, x, y, s * 0.82, s * 0.82);
  ctx.fillStyle = lighten(col, 0.18);
  ctx.fill();
  ellipse(ctx, x - s * 0.26, y - s * 0.3, s * 0.22, s * 0.13, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  for (const sg of [-1, 1]) {
    ellipse(ctx, x + sg * s * 0.22, y - s * 0.04, s * 0.1, s * 0.13);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + s * 0.24, s * 0.19, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(col, 0.72);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/**
 * A sugar chain: starch bows, cellulose runs straight. Both are sugars, and
 * the slide counts them in the same column.
 */
export function drawSugars(ctx, c, x, y, s, o = {}) {
  const n = o.n ?? 2;
  const starch = o.kind === 'starch';
  const r = s * 0.5;
  const gap = s * 0.82;
  const at = (i) => {
    const u = n === 1 ? 0 : i / (n - 1);
    return { x: x + (u - 0.5) * (n - 1) * gap, y: y - (starch ? Math.sin(u * Math.PI) * s * 0.5 : 0) };
  };
  ctx.save();
  for (let i = 0; i < n - 1; i++) {
    const a = at(i), b = at(i + 1);
    bar(ctx, a.x + r * 0.8, a.y, b.x - r * 0.8, b.y, 3);
    ctx.fillStyle = darken(o.col ?? c.broth, 0.4);
    ctx.fill();
    bar(ctx, a.x + r * 0.8, a.y, b.x - r * 0.8, b.y, 2);
    ctx.fillStyle = (o.col ?? c.broth);
    ctx.fill();
  }
  ctx.restore();
  for (let i = 0; i < n; i++) {
    const p = at(i);
    drawSugar(ctx, c, p.x, p.y, r, { col: o.col ?? c.broth, mood: o.mood ?? 'calm', alpha: o.alpha });
  }
}

/**
 * A protein. Folded: a blob with a pocket, and the molecule sitting in it.
 * Unfolded: the same chain as a tangle, with nothing in the pocket.
 */
export function drawProtein(ctx, c, x, y, s, folded, o = {}) {
  const col = o.col ?? c.s5;
  const t = o.t ?? 0;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (folded) {
    blob(ctx, x, y + 2.5, s * 0.98, s * 0.86, 7, 0.08, t * 1.1);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    blob(ctx, x, y, s * 0.98, s * 0.86, 7, 0.08, t * 1.1);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, x - s * 0.36, y - s * 0.4, s * 0.3, s * 0.16, -0.5);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
    // the pocket, and the molecule that fits it
    blob(ctx, x + s * 0.42, y - s * 0.08, s * 0.34, s * 0.28, 6, 0.1, t * 1.1 + 1);
    ctx.fillStyle = darken(col, 0.5);
    ctx.fill();
    ellipse(ctx, x + s * 0.42, y - s * 0.1, s * 0.2, s * 0.15);
    ctx.fillStyle = c.broth;
    ctx.fill();
    ellipse(ctx, x + s * 0.36, y - s * 0.16, s * 0.08, s * 0.05, -0.5);
    ctx.fillStyle = lighten(c.broth, 0.55);
    ctx.fill();
    for (const sg of [-1, 1]) {
      ellipse(ctx, x - s * 0.36 + sg * s * 0.2, y + s * 0.1, s * 0.09, s * 0.12);
      ctx.fillStyle = darken(col, 0.8);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x - s * 0.16, y + s * 0.34, s * 0.18, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = darken(col, 0.72);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  } else {
    const pts = [];
    for (let i = 0; i <= 44; i++) {
      const th = (i / 44) * Math.PI * 2;
      const rad = s * (0.9 + 0.17 * Math.sin(th * 5 + 1.1));
      pts.push([x + Math.cos(th) * rad, y + Math.sin(th) * rad * 0.88]);
    }
    ctx.lineCap = 'round';
    for (const [wd, cc] of [[Math.max(3, Math.min(4, s * 0.42)), darken(col, 0.42)], [Math.max(2.5, Math.min(4, s * 0.3)), col]]) {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.strokeStyle = cc;
      ctx.lineWidth = wd;
      ctx.stroke();
    }
    // a head in the middle of the tangle, looking about
    ellipse(ctx, x, y + 2, s * 0.4, s * 0.36);
    ctx.fillStyle = darken(col, 0.42);
    ctx.fill();
    ellipse(ctx, x, y, s * 0.4, s * 0.36);
    ctx.fillStyle = lighten(col, 0.25);
    ctx.fill();
    for (const sg of [-1, 1]) {
      ellipse(ctx, x + sg * s * 0.14, y - s * 0.05, s * 0.07, s * 0.1);
      ctx.fillStyle = darken(col, 0.8);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y + s * 0.16, s * 0.1, 0, Math.PI * 2);
    ctx.strokeStyle = darken(col, 0.72);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/** One nucleotide, as a token with its letter on a plate of its own colour. */
export function drawNucToken(ctx, c, x, y, r, letter, col, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ellipse(ctx, x, y + 2, r, r);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ellipse(ctx, x, y, r, r);
  ctx.fillStyle = col;
  ctx.fill();
  if (r >= 9) {
    ellipse(ctx, x - r * 0.3, y - r * 0.36, r * 0.3, r * 0.17, -0.5);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
  if (letter && r >= 11) {
    const pw = Math.max(24, r * 2.1);
    rr(ctx, x - pw / 2, y - pw / 2, pw, pw, pw / 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 800, 14, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, x, y + 1);
  }
  ctx.restore();
}

/**
 * A stretch of double helix, the DNA colour throughout. o: { n, half, h, r,
 * letters, drift, alpha, t }. o.n is the number of rungs.
 */
export function drawHelix(ctx, c, x, y, o = {}) {
  const n = o.n ?? 3;
  const half = o.half ?? 16;
  const h = o.h ?? 48;
  const r = o.r ?? 5;
  const col = o.col ?? c.s7;
  const drift = o.drift ?? 0;
  const top = y - h / 2;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    for (const [wd, cc] of [[6, darken(col, 0.42)], [4, col]]) {
      ctx.beginPath();
      for (let k = 0; k <= n * 8; k++) {
        const f = k / (n * 8);
        const th = f * Math.PI * 1.7 + drift;
        const px = x + side * half * Math.cos(th);
        const py = top + f * h;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = cc;
      ctx.lineWidth = wd;
      ctx.stroke();
    }
  }
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n;
    const th = f * Math.PI * 1.7 + drift;
    const px = half * Math.cos(th);
    const py = top + f * h;
    bar(ctx, x - px, py, x + px, py, 3);
    ctx.fillStyle = mix(c.bgSurface, col, 0.5);
    ctx.fill();
    const L = o.letters ? o.letters[i] : '';
    drawNucToken(ctx, c, x - px, py, r, L, col, { alpha: o.alpha });
    drawNucToken(ctx, c, x + px, py, r, L ? PARTNER[L] : '', col, { alpha: o.alpha });
  }
  ctx.restore();
}

/** A short RNA strand. o: { n, beadH, cut, alpha }. */
export function drawRna(ctx, c, x, y, w, o = {}) {
  const n = o.n ?? 4;
  const cut = o.cut ? Math.max(1, n - 2) : -1;
  const cuts = Array.from({ length: n }, (_, i) => (i === cut ? 1 : 0));
  drawTape(ctx, c, {
    x, y, w, col: o.col ?? c.s4, cuts, beadH: o.beadH ?? 8, dim: o.alpha,
  });
}

/** One molecule of any kind, at a size that suits where it is drawn. */
export function drawMolecule(ctx, c, kind, x, y, s, o = {}) {
  const t = o.t ?? 0;
  const a = o.alpha;
  const col = o.col ?? molCol(c, kind);
  if (kind === 'fat') { drawFat(ctx, c, x, y, s, { alpha: a, col }); return; }
  if (kind === 'starch' || kind === 'sugar') {
    drawSugars(ctx, c, x, y, s, { kind: kind === 'starch' ? 'starch' : 'cell', n: o.n ?? 2, alpha: a, col, mood: o.mood });
    return;
  }
  if (kind === 'folded' || kind === 'loose') { drawProtein(ctx, c, x, y, s, kind === 'folded', { alpha: a, t, col }); return; }
  if (kind === 'rna' || kind === 'rna-cut') {
    drawRna(ctx, c, x - s * 1.3, y, s * 2.6, { n: 4, beadH: Math.max(6, s * 0.8), cut: kind === 'rna-cut', alpha: a, col });
    return;
  }
  drawHelix(ctx, c, x, y, {
    n: 3, half: s * 0.78, h: s * 2.1, r: Math.max(4, s * 0.42),
    letters: o.letters, alpha: a, col, drift: t * 0.6,
  });
}

// -- The bench: dish, Lens, sample props -------------------------------------------------

/** A drop of oil, seen from above. */
export function drawDrop(ctx, c, x, y, s, col) {
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(x, y - s * 1.7);
    ctx.quadraticCurveTo(x + s * 1.0, y - s * 0.2, x + s * 0.75, y + s * 0.4);
    ctx.quadraticCurveTo(x + s * 0.38, y + s * 1.0, x, y + s * 1.0);
    ctx.quadraticCurveTo(x - s * 0.38, y + s * 1.0, x - s * 0.75, y + s * 0.4);
    ctx.quadraticCurveTo(x - s * 1.0, y - s * 0.2, x, y - s * 1.7);
    ctx.closePath();
  };
  ctx.save();
  ctx.save(); ctx.translate(0, 3); path(); ctx.fillStyle = darken(col, 0.4); ctx.fill(); ctx.restore();
  path();
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - s * 0.22, y + s * 0.28, s * 0.16, s * 0.3, -0.35);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  ctx.restore();
}

/** The sample dish, and the sample sitting in it. */
export function drawDish(ctx, c, o) {
  const { cx, cy, r, key, t } = o;
  const sample = SAMPLE_BY_KEY[key] ?? SAMPLE_BY_KEY.oil;
  // the glass dish
  ellipse(ctx, cx, cy + 5, r, r);
  ctx.fillStyle = darken(c.glass, 0.55);
  ctx.fill();
  ellipse(ctx, cx, cy, r, r);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.12);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx, cy, r - 7, r - 7, 0, Math.PI * 1.06, Math.PI * 1.74);
  ctx.strokeStyle = lighten(c.glass, 0.45);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  // the sample itself
  if (sample.kind === 'oil') {
    const pool = mix(c.broth, c.flame, 0.35);
    ellipse(ctx, cx, cy + 16, r * 0.9, r * 0.6);
    ctx.fillStyle = darken(pool, 0.4);
    ctx.fill();
    ellipse(ctx, cx, cy + 13, r * 0.9, r * 0.6);
    ctx.fillStyle = pool;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy + 13, r * 0.72, r * 0.44, 0, Math.PI * 1.1, Math.PI * 1.8);
    ctx.strokeStyle = lighten(pool, 0.5);
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();
  } else {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.35;
      const px = cx + Math.cos(a) * r * 0.86;
      const py = cy + Math.sin(a) * r * 0.86;
      const sq = sample.boiled ? 0.3 : 0;
      drawSeed(ctx, c, px, py, 1.35, t, {
        boiled: !!sample.boiled, squash: sq, ang: a + 1.2,
        swell: 0.5, root: sample.boiled ? 0 : 0.2, shoot: sample.boiled ? 0 : 0.16,
      });
      if (sample.boiled) drawDeadEyes(ctx, c, px, py, 7);
    }
  }
}

/**
 * A little sample mark for a ledger row: a drop of oil, or a seed. `s` is the
 * mark's height in pixels; drawSeed's own scale is a multiplier on a 26 x 18
 * seed, so it is derived from s rather than passed as s.
 */
export function drawSampleIcon(ctx, c, key, x, y, s, t, o = {}) {
  const sample = SAMPLE_BY_KEY[key] ?? SAMPLE_BY_KEY.oil;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (sample.kind === 'oil') {
    drawDrop(ctx, c, x, y + s * 0.14, s * 0.34, o.col ?? c.s8);
  } else {
    drawSeed(ctx, c, x, y, s / 21, t, {
      boiled: !!sample.boiled, squash: sample.boiled ? 0.28 : 0, ang: 0.4, swell: 0.45,
      root: sample.boiled ? 0 : 0.25, shoot: sample.boiled ? 0 : 0.22,
    });
    if (sample.boiled) drawDeadEyes(ctx, c, x, y, s * 0.28);
  }
  ctx.restore();
}

/**
 * The brass Lens, resting over the dish: rim and handle drawn as filled
 * shapes, and the glass tinted. o: { cx, cy, r, t, handle }
 */
export function drawLens(ctx, c, o) {
  const { cx, cy, r, t } = o;
  const brass = mix(c.s2, c.wood, 0.4);
  if (o.handle !== false) {
    const a = (3 * Math.PI) / 4;
    const x0 = cx + Math.cos(a) * r * 0.94, y0 = cy + Math.sin(a) * r * 0.94;
    const x1 = cx + Math.cos(a) * (r + 46), y1 = cy + Math.sin(a) * (r + 46);
    bar(ctx, x0, y0 + 4, x1, y1 + 4, 17);
    ctx.fillStyle = darken(brass, 0.5);
    ctx.fill();
    bar(ctx, x0, y0, x1, y1, 15);
    ctx.fillStyle = darken(brass, 0.2);
    ctx.fill();
    bar(ctx, x0 - 2, y0 - 2, x1 - 2, y1 - 2, 5);
    ctx.fillStyle = lighten(brass, 0.35);
    ctx.fill();
  }
  // the glass, tinted
  ellipse(ctx, cx, cy, r, r);
  ctx.fillStyle = alpha(c.glass, 0.07);
  ctx.fill();
  // the rim: an annulus drawn as one filled shape, so no line-width advisory
  const ring = (rad, lift) => {
    ctx.beginPath();
    ctx.arc(cx, cy + lift, rad, 0, Math.PI * 2);
    ctx.arc(cx, cy, r - 2, 0, Math.PI * 2, true);
    ctx.closePath();
  };
  ring(r + 6, 4);
  ctx.fillStyle = darken(brass, 0.45);
  ctx.fill();
  ring(r + 6, 0);
  ctx.fillStyle = brass;
  ctx.fill();
  // a highlight arc on the rim
  ctx.beginPath();
  ctx.ellipse(cx, cy, r + 3.5, r + 3.5, 0, Math.PI * 1.08, Math.PI * 1.62);
  ctx.strokeStyle = lighten(brass, 0.45);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** The Lens's own highlight streak across the glass. */
export function drawLensGlint(ctx, c, cx, cy, r, t) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.3, cy - r * 0.36, r * 0.3, r * 0.14, -0.7, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.5);
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}
