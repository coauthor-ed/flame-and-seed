/**
 * MeiosisShuffleKit - the model and the drawing for the three L08-03-03
 * MeiosisShuffleScene presets. Homologous pairs that line up at random, the
 * gametes they make, the Punnett board those gametes fill, the pollen-tube rail
 * that ends in a moong seed, and the doubling lineage of the what-if.
 *
 * Not a scene: nothing here extends a scene base class, so the checks can see
 * through it. The course look (palette, chips, wall, confetti) comes from
 * ../shared/StoryKit.js and is re-exported, so a scene imports one file.
 * The moong seed itself is drawn by L00-01-03/SeedKit.js, so the seed looks the
 * same in this lesson as in Book I.
 */
import {
  mulberry32, mix, lighten, darken, alpha, rr, ellipse, font, pill, popAt, outBack, drawMicrobe,
  drawCard, drawShelf,
} from '../shared/StoryKit.js';
import { drawSeed } from '../L00-01-03/SeedKit.js';

export * from '../shared/StoryKit.js';

// -- The crosses, as the slide names them -------------------------------------

/**
 * Each case is a set of homologous pairs (`homsets`), the gamete pool a parent
 * makes (`pool`, with weights), and the classes of child the count falls into.
 * Gene positions are fractions along a chromosome: close together means both on
 * the same arm, far apart means one on each side of the centromere.
 */
export const CASES = {
  one: {
    id: 'one',
    cross: 'Tt \u00d7 Tt',
    where: 'one pair, T and t',
    loci: ['T'],
    homsets: [{ loci: ['T'], members: ['T', 't'], lociAt: [0.26] }],
    pool: [{ g: 'T', w: 2 }, { g: 't', w: 2 }],
    classes: ['has T', 'no T'],
    linked: false,
    target: '3 : 1',
    part: 'the pair separates',
  },
  two: {
    id: 'two',
    cross: 'TtRr \u00d7 TtRr',
    where: 'T and R on separate pairs',
    loci: ['T', 'R'],
    homsets: [
      { loci: ['T'], members: ['T', 't'], lociAt: [0.26] },
      { loci: ['R'], members: ['R', 'r'], lociAt: [0.26] },
    ],
    pool: [{ g: 'TR', w: 1 }, { g: 'Tr', w: 1 }, { g: 'tR', w: 1 }, { g: 'tr', w: 1 }],
    classes: ['T and R', 'T only', 'R only', 'neither'],
    linked: false,
    target: '9 : 3 : 3 : 1',
    part: 'each pair on its own',
  },
  bundled: {
    id: 'bundled',
    cross: 'TtRr \u00d7 TtRr',
    where: 'T and R on one pair, close',
    loci: ['T', 'R'],
    homsets: [{ loci: ['T', 'R'], members: ['TR', 'tr'], lociAt: [0.17, 0.35] }],
    pool: [{ g: 'TR', w: 2 }, { g: 'tr', w: 2 }],
    classes: ['T and R', 'neither'],
    linked: true,
    xover: false,
    target: '3 : 1',
    part: 'they travel together',
  },
  far: {
    id: 'far',
    cross: 'TtRr \u00d7 TtRr',
    where: 'T and R on one pair, far apart',
    loci: ['T', 'R'],
    homsets: [{ loci: ['T', 'R'], members: ['TR', 'tr'], lociAt: [0.13, 0.76] }],
    pool: [{ g: 'TR', w: 3 }, { g: 'Tr', w: 1 }, { g: 'tR', w: 1 }, { g: 'tr', w: 3 }],
    classes: ['T and R', 'T only', 'R only', 'neither'],
    linked: true,
    xover: true,
    target: 'between',
    part: 'a swapped stretch',
  },
};

/** Class 0 is "every dominant letter showing", then one letter, then none. */
function classIndex(x, z) {
  const n = x.loci.length;
  let idx = 0;
  for (let k = 0; k < n; k++) {
    const up = x.loci[k];
    idx = idx * 2 + (z[k] === up || z[n + k] === up ? 1 : 0);
  }
  const full = (Math.pow(2, n) - 1) - idx;
  // A bundled pair can only ever show both spellings or neither, so a case with
  // two classes has no room for the in-between ones.
  if (x.classes.length < Math.pow(2, n)) return full === 0 ? 0 : 1;
  return full;
}

/** A gamete that is not one of the cell's own spellings: a swapped stretch. */
export function isRecombinant(x, g) {
  return !!(x.linked && !x.homsets[0].members.includes(g));
}

/** The 16 (or 64) equally likely combinations, each with the class it falls in. */
export function zygoteCells(x) {
  const n = x.pool.length;
  const cells = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const a = x.pool[i].g, b = x.pool[j].g, z = a + b;
      cells.push({
        i, j, z, w: x.pool[i].w * x.pool[j].w, cls: classIndex(x, z),
        rec: isRecombinant(x, a) || isRecombinant(x, b),
      });
    }
  }
  const totals = x.classes.map(() => 0);
  let total = 0;
  for (const cell of cells) { totals[cell.cls] = (totals[cell.cls] || 0) + cell.w; total += cell.w; }
  return { cells, n, total, totals };
}

/** "2 of 8 gametes are new": recombinant gametes per parent, over both parents. */
export function recombinantNote(x) {
  if (!x.linked) return null;
  const pool = x.pool.reduce((s, p) => s + p.w, 0);
  const rec = x.pool.reduce((s, p) => s + (isRecombinant(x, p.g) ? p.w : 0), 0);
  return { rec, pool, text: rec + ' of ' + pool + ' gametes are new' };
}

// -- Chromosomes, genes and gametes -------------------------------------------

/** One chromosome: a dumbbell with a centromere, and a plate at every locus. */
export function drawChrom(ctx, c, x, y, h, alleles, o = {}) {
  const col = o.col ?? c.s1;
  const w = o.w ?? 16;
  const at = o.lociAt ?? [0.5];
  const cen = y + h * 0.46;
  const a = o.alpha ?? 1;
  ctx.save();
  ctx.globalAlpha *= a;
  // cushion, then the flat body of the two arms and the centromere neck
  ctx.fillStyle = darken(col, 0.34);
  rr(ctx, x - w / 2, y + 3.5, w, cen - y + 5, w * 0.44);
  ctx.fill();
  rr(ctx, x - w / 2, cen - 2, w, y + h - cen + 5, w * 0.44);
  ctx.fill();
  ctx.fillStyle = col;
  rr(ctx, x - w / 2, y, w, cen - y + 5, w * 0.44);
  ctx.fill();
  rr(ctx, x - w / 2, cen - 5, w, y + h - cen + 5, w * 0.44);
  ctx.fill();
  ellipse(ctx, x - w * 0.2, y + w * 0.34, w * 0.2, w * 0.13, -0.5);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  ellipse(ctx, x + w * 0.2, y + h - w * 0.3, w * 0.18, w * 0.12, 0.5);
  ctx.fill();
  // the centromere, a darker pinch where the arms meet
  ellipse(ctx, x, cen, w * 0.19, w * 0.13);
  ctx.fillStyle = darken(col, 0.5);
  ctx.fill();
  // one plate per gene, with its letter - only while the chromosome is still,
  // because a letter that travels with its chromosome reads as two labels
  if ((o.gene ?? 1) <= 0) { ctx.restore(); return; }
  for (let k = 0; k < alleles.length; k++) {
    const ly = y + h * (at[k] ?? 0.5);
    rr(ctx, x - w * 0.5, ly - 10, w, 20, 6);
    ctx.fillStyle = darken(col, 0.5);
    ctx.fill();
    ctx.fillStyle = lighten(col, 0.92);
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(alleles[k], x, ly + 1);
  }
  ctx.restore();
}

/** The two arcs that cross where a pair exchanges a stretch. */
export function drawCrossoverMark(ctx, c, x, y, k) {
  ctx.save();
  ctx.globalAlpha *= k;
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + s * 11, y - 10);
    ctx.quadraticCurveTo(x - s * 11, y, x + s * 11, y + 10);
    ctx.stroke();
  }
  ctx.restore();
}

/** Just a face, for a big shape that should read as a cell doing something. */
export function drawFace(ctx, c, x, y, r, ink, t, mood = 'calm') {
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  const blink = Math.sin(t * 1.1) > 0.96 ? 0.18 : 1;
  for (const s of [-1, 1]) {
    const ex = x + s * r * 0.72;
    if (mood === 'dead') {
      ctx.beginPath();
      ctx.moveTo(ex - r * 0.3, y - r * 0.3);
      ctx.lineTo(ex + r * 0.3, y + r * 0.3);
      ctx.moveTo(ex + r * 0.3, y - r * 0.3);
      ctx.lineTo(ex - r * 0.3, y + r * 0.3);
      ctx.stroke();
    } else if (mood === 'strain' || mood === 'lopsided') {
      ctx.beginPath();
      ctx.moveTo(ex - r * 0.32, y - r * 0.22);
      ctx.lineTo(ex + r * 0.32, y + r * 0.22);
      ctx.stroke();
    } else {
      ellipse(ctx, ex, y, r * 0.3, r * 0.38 * blink);
      ctx.fill();
    }
  }
  ellipse(ctx, x - r * 0.95, y + r * 0.45, r * 0.28, r * 0.17, -0.4);
  ctx.fillStyle = alpha(ink, 0.35);
  ctx.fill();
  ctx.beginPath();
  if (mood === 'dead') ctx.arc(x, y + r * 0.82, r * 0.42, 1.16 * Math.PI, 1.84 * Math.PI);
  else if (mood === 'strain') { ctx.moveTo(x - r * 0.36, y + r * 0.76); ctx.lineTo(x + r * 0.36, y + r * 0.76); }
  else if (mood === 'calm') { ctx.moveTo(x - r * 0.26, y + r * 0.68); ctx.lineTo(x + r * 0.26, y + r * 0.68); }
  else if (mood === 'lopsided') {
    ctx.moveTo(x - r * 0.44, y + r * 0.68);
    ctx.quadraticCurveTo(x - r * 0.22, y + r * 1.04, x, y + r * 0.72);
    ctx.quadraticCurveTo(x + r * 0.22, y + r * 0.4, x + r * 0.44, y + r * 0.76);
  }
  else ctx.arc(x, y + r * 0.5, r * 0.5, 0.14 * Math.PI, 0.86 * Math.PI);
  ctx.stroke();
  if (mood === 'strain') {
    ellipse(ctx, x + r * 1.15, y - r * 0.5, r * 0.22, r * 0.34);
    ctx.fillStyle = alpha(c.accent, 0.85);
    ctx.fill();
  }
  ctx.restore();
}

/** A gamete: a small cell with the spellings it carries. */
export function drawGamete(ctx, c, x, y, alleles, o = {}) {
  const rec = !!o.rec;
  const w = o.w ?? 54, h = o.h ?? 38;
  const fill = rec ? mix(c.s5, c.bgSurface, 0.22) : c.raised;
  const s = o.scale ?? 1;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  if (s !== 1) { ctx.translate(x, y); ctx.scale(s, s); ctx.translate(-x, -y); }
  rr(ctx, x - w / 2, y - h / 2 + 3, w, h, 11);
  ctx.fillStyle = darken(fill, 0.35);
  ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, 11);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = rec ? c.s5 : alpha(c.stroke, 0.9);
  ctx.lineWidth = rec ? 3 : 2;
  ctx.stroke();
  ctx.fillStyle = rec ? lighten(c.s5, 0.55) : c.label;
  ctx.font = font(c, 800, 17);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(alleles, x, y + 1);
  ctx.restore();
}

/** A zygote pip on the board: a small cell in the colour of its class. */
export function drawPip(ctx, c, x, y, r, col) {
  ellipse(ctx, x, y + r * 0.22, r, r * 0.82);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ellipse(ctx, x, y, r, r * 0.82);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.3, r * 0.28, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
}

// -- One parent's meiosis -----------------------------------------------------

export const RUN_LINEUP = 0.85;   // the pairs move together across the middle
export const RUN_CROSS = 1.15;    // a stretched pair exchanges a piece
export const RUN_SPLIT = 2.05;    // the pairs separate
export const RUN_END = 2.6;       // the gametes are out
export const RUN_MS = RUN_END;

const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

/**
 * One parent cell making four gametes. `side[i]` is which pole homolog i of
 * pair i goes to, chosen at random per pair - that is the whole of independent
 * sorting. When this meiosis crosses over, the chromatid that takes part comes
 * out recombined and its sister comes out unchanged.
 */
export class MeiosisRun {
  constructor() { this.reset(null, 3, false); }

  reset(x, seed, xover) {
    this.x = x;
    this.xover = !!(x && x.xover && xover);
    const rnd = mulberry32(seed);
    this.side = x ? x.homsets.map(() => (rnd() < 0.5 ? 0 : 1)) : [];
    this.t = 0;
    this.done = !x;
    this.gametes = x ? this.gametesOf() : [];
  }

  get busy() { return !this.done; }
  get phase() {
    if (!this.x) return 'idle';
    if (this.t >= RUN_END) return 'done';
    if (this.t >= RUN_SPLIT) return 'open';
    if (this.t >= RUN_CROSS) return 'split';
    if (this.t >= RUN_LINEUP) return this.xover ? 'cross' : 'wait';
    return 'lineup';
  }
  get phaseName() {
    return { lineup: 'the pairs line up', cross: 'crossing over', split: 'the pairs separate', open: 'gametes ready', done: 'gametes ready', wait: 'crossing over', idle: 'idle' }[this.phase];
  }

  /** Alleles of homolog `m` of pair `i`; `copy` 1 is the chromatid that crossed. */
  allelesOf(i, m, copy) {
    const hs = this.x.homsets[i];
    if (!this.xover || hs.members[0].length < 2 || copy === 0) return hs.members[m];
    const at = hs.lociAt;
    const mid = (at[0] + at[1]) / 2;
    return hs.members[m].split('').map((ch, k) => (at[k] > mid ? hs.members[1 - m][k] : ch)).join('');
  }

  gametesOf() {
    const out = [];
    for (let side = 0; side < 2; side++) {
      for (let copy = 0; copy < 2; copy++) {
        let s = '';
        for (let i = 0; i < this.x.homsets.length; i++) s += this.allelesOf(i, this.side[i] === side ? 0 : 1, copy);
        out.push(s);
      }
    }
    return out;
  }

  step(d) { this.t += d; if (this.t >= RUN_END) this.done = true; }
}

/** How far along each phase is, 0..1. */
export function runProgress(run) {
  const t = run.t;
  if (t >= RUN_END) return { lineup: 1, cross: 1, split: 1, open: 1 };
  return {
    lineup: Math.min(1, t / RUN_LINEUP),
    cross: Math.max(0, Math.min(1, (t - RUN_LINEUP) / (RUN_CROSS - RUN_LINEUP))),
    split: Math.max(0, Math.min(1, (t - RUN_CROSS) / (RUN_SPLIT - RUN_CROSS))),
    open: Math.max(0, Math.min(1, (t - RUN_SPLIT) / (RUN_END - RUN_SPLIT))),
  };
}

/** The cell: an outline with its cytoplasm, and the chromosomes inside it. */
export function drawMeiosisCell(ctx, c, box, run, t, o = {}) {
  const { x, y, w, h } = box;
  const col = o.cellCol ?? c.s5;
  rr(ctx, x, y + 5, w, h, 22);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 22);
  ctx.fillStyle = mix(mix(c.bgSurface, c.s1, 0.16), col, 0.18);
  ctx.fill();
  rr(ctx, x + 5, y + 5, w - 10, h - 10, 18);
  ctx.fillStyle = mix(c.bgDeep, col, 0.07);
  ctx.fill();
  ctx.strokeStyle = alpha(col, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  drawFace(ctx, c, x + w - 34, y + 30, 12, darken(col, 0.55), t);
  const geo = { x, y, w, h, mid: x + w / 2, poleL: x + w * 0.18, poleR: x + w * 0.82, pairY: [] };
  if (!run || !run.x) return geo;
  const p = runProgress(run);
  const xMid = geo.mid;
  const poleL = geo.poleL, poleR = geo.poleR;
  const nPairs = run.x.homsets.length;
  const gap = nPairs > 1 ? 14 : 0;
  const chH = (h - 20 - gap * (nPairs - 1)) / nPairs;
  const half = 18;   // far enough apart that the two gene plates never meet
  const still = (u) => (u <= 0 || u >= 0.93) ? 1 : 0;
  const gene = Math.min(still(p.lineup), still(p.split));
  geo.chH = chH;
  geo.chW = 16;
  for (let i = 0; i < nPairs; i++) {
    const hs = run.x.homsets[i];
    const cy = y + 10 + chH * (i + 0.5) + gap * i;
    geo.pairY.push(cy);
    const top = cy - chH / 2;
    const colP = [c.s1, c.s2, c.s3, c.s4][i % 4];
    for (let m = 0; m < 2; m++) {
      const goLeft = run.side[i] === m;
      const sx = goLeft ? xMid - half : xMid + half;
      const from = goLeft ? x + w * 0.24 : x + w * 0.76;
      const to = goLeft ? poleL : poleR;
      const kIn = outBack(p.lineup);
      const xIn = from + (sx - from) * kIn;
      const xOut = xIn + (to - xIn) * ease(p.split);
      const alleles = run.allelesOf(i, m, p.cross > 0.55 ? 1 : 0);
      const fade = 1 - 0.62 * p.open;
      drawChrom(ctx, c, xOut, top, chH, alleles.split(''), {
        col: m === 0 ? colP : darken(colP, 0.34), lociAt: hs.lociAt, alpha: fade, gene,
      });
      if (run.xover && p.cross > 0.02 && p.cross < 0.99) {
        const mid = (hs.lociAt[0] + hs.lociAt[1]) / 2;
        drawCrossoverMark(ctx, c, xMid, top + chH * mid, Math.sin(p.cross * Math.PI));
      }
    }
  }
  return geo;
}

// -- The Punnett board --------------------------------------------------------

/** Fills cell by cell in a random order, so the count is made, not printed. */
export class PunnettBoard {
  constructor() { this.reset(null, 7); }

  reset(x, seed) {
    this.x = x;
    this.shown = 0;
    this.acc = 0;
    this.done = !x;
    if (!x) {
      this.cells = []; this.n = 0; this.total = 0; this.totals = []; this.filled = []; this.order = [];
      return;
    }
    const z = zygoteCells(x);
    this.cells = z.cells; this.n = z.n; this.total = z.total; this.totals = z.totals;
    this.filled = z.cells.map(() => 0);
    this.order = [];
    for (let k = 0; k < z.cells.length; k++) for (let q = 0; q < z.cells[k].w; q++) this.order.push(k);
    const rnd = mulberry32(seed);
    for (let k = this.order.length - 1; k > 0; k--) {
      const j = Math.floor(rnd() * (k + 1));
      const tmp = this.order[k]; this.order[k] = this.order[j]; this.order[j] = tmp;
    }
    this.rate = 3.4 / Math.max(1, this.total);
  }

  step(d) {
    if (this.done) return;
    this.acc += d;
    while (this.acc >= this.rate && this.shown < this.total) {
      this.acc -= this.rate;
      this.filled[this.order[this.shown]]++;
      this.shown++;
    }
    if (this.shown >= this.total) { this.done = true; this.acc = 0; }
  }
}

function pipLayout(n, cw, ch) {
  const cols = n <= 1 ? 1 : n <= 4 ? 2 : 3;
  const rows = Math.max(1, Math.ceil(n / cols));
  const r = Math.max(4, Math.min(cw / (cols * 2.5), ch / (rows * 2.9)));
  return { cols, rows, r, px: r * 2.5, py: r * 2.9 };
}

/** Gamete types across the top and down the side, then the cells filling up. */
export function drawPunnettGrid(ctx, c, board, box) {
  if (!board || !board.n) return;
  const { x, y, w, h } = box;
  const n = board.n;
  const gap = n > 2 ? 6 : 8;
  const cw = (w - (n - 1) * gap) / n;
  const ch = (h - (n - 1) * gap) / n;
  // one pip size for the whole board, so a full cell reads as more, not bigger
  const maxW = board.cells.reduce((m, k) => Math.max(m, k.w), 1);
  const lay = pipLayout(maxW, cw, ch);
  for (let i = 0; i < n; i++) {
    pill(ctx, c, board.x.pool[i].g, x + cw * (i + 0.5), y - 14, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, board.x.pool[i].g, x - 20, y + ch * (i + 0.5), { bg: c.labelMuted, size: 14 });
  }
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const k = j * n + i;
      const cx = x + cw * (i + 0.5), cy = y + ch * (j + 0.5);
      const f = board.filled[k] || 0;
      rr(ctx, cx - cw / 2, cy - ch / 2 + 3, cw, ch, 8);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, cx - cw / 2, cy - ch / 2, cw, ch, 8);
      ctx.fillStyle = f > 0 ? mix(c.bgSurface, c.s1, 0.06) : c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.75);
      ctx.lineWidth = 2;
      ctx.stroke();
      if (f <= 0) continue;
      const cell = board.cells[k];
      const col = [c.s1, c.s2, c.s3, c.s4][cell.cls % 4];
      for (let q = 0; q < f; q++) {
        const cc = q % lay.cols, rr2 = Math.floor(q / lay.cols);
        const ox = (lay.cols - 1) * lay.px / 2, oy = (lay.rows - 1) * lay.py / 2;
        drawPip(ctx, c, cx - ox + cc * lay.px, cy - oy + rr2 * lay.py, lay.r, col);
      }
    }
  }
}

/** One stacked bar of the class proportions: the ratio the count actually made. */
export function drawRatioBar(ctx, c, x, y, w, h, totals, total) {
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgSurface, c.s1, 0.06);
  ctx.fill();
  if (!total) return;
  const cols = [c.s1, c.s2, c.s3, c.s4];
  let px = x + 2;
  totals.forEach((v, i) => {
    if (v <= 0) return;
    const sw = Math.max(6, (v / total) * (w - 4) - 2);
    rr(ctx, px, y + 2, sw, h - 4, (h - 4) / 2);
    ctx.fillStyle = cols[i % 4];
    ctx.fill();
    px += sw + 2;
  });
}

// -- The whole run: two parents, then the board --------------------------------

/**
 * Two parents each run one meiosis, then their gametes meet at random on the
 * Punnett board. The stretched pair crosses over in parent A's meiosis only,
 * which is exactly the one crossover in four that gives a quarter of the
 * gametes a swapped stretch.
 */
export class ShuffleRig {
  constructor() {
    this.runA = new MeiosisRun();
    this.runB = new MeiosisRun();
    this.board = new PunnettBoard();
    this.state = 'idle';
    this.t = 0;
    this.x = null;
  }

  reset(x, seed = 7) {
    this.x = x || null;
    this.runA.reset(x, seed, true);
    this.runB.reset(x, seed + 17, false);
    this.board.reset(x, seed + 41);
    this.state = x ? 'idle' : 'idle';
    this.t = 0;
  }

  get busy() { return this.state === 'meiosis' || this.state === 'fertilising'; }
  get ready() { return this.state === 'counted'; }
  get phaseName() {
    if (this.state === 'fertilising') return 'the gametes meet';
    if (this.t >= RUN_MS * 2) return 'gametes ready';
    return this.t < RUN_MS ? this.runA.phaseName : this.runB.phaseName;
  }
  /** Which parent the cell is showing right now. */
  get activeIsA() { return this.t < RUN_MS; }

  start() {
    if (!this.x || this.busy) return;
    this.state = 'meiosis';
    this.t = 0;
  }

  fertilise() {
    if (!this.x || this.busy || this.t < RUN_MS * 2) return;
    this.state = 'fertilising';
  }

  step(d) {
    if (this.state === 'meiosis') {
      this.t += d;
      this.runA.step(this.t);
      this.runB.step(this.t - RUN_MS);
      if (this.t >= RUN_MS * 2) { this.state = 'ready'; return 'gametes'; }
    } else if (this.state === 'fertilising') {
      this.board.step(d);
      if (this.board.done) { this.state = 'counted'; return 'counted'; }
    }
    return null;
  }

  /** Which run the cell is showing, and whether it is the one moving now. */
  showing() {
    if (!this.x) return { run: null, active: false };
    const a = this.t < RUN_MS;
    return { run: a ? this.runA : this.runB, active: a };
  }
  /** The run already finished (its gametes are on the shelf), or null. */
  finished(which) {
    if (!this.x) return null;
    if (which === 'A') return this.t >= RUN_MS ? this.runA : null;
    return this.t >= RUN_MS * 2 ? this.runB : null;
  }
}

// -- Layout: the two halves the Lens card describes --------------------------

/** Left is Mendel's cross, right is the chromosomes in meiosis. */
export const LAYOUT = {
  cross: 'TtRr \u00d7 TtRr',
  title: { x: 24, y: 28 },
  where: { x: 24, y: 56 },
  grid: { x: 58, y: 96, w: 272, h: 204 },
  combos: { x: 330, y: 316, align: 'right' },
  bar: { x: 24, y: 338, w: 306, h: 22 },
  tally: { x: 24, y1: 380, y2: 412, max: 330, gap: 10 },
  verdict: { x: 24, y: 436, w: 306, h: 76 },
  cellChip: { x: 364, y: 60, align: 'left' },
  cell: { x: 364, y: 78, w: 300, h: 172 },
  shelfA: { y: 300, x: 392, pitch: 64 },
  shelfB: { y: 368, x: 392, pitch: 64 },
  phase: { x: 512, y: 412 },
  note: { x: 512, y: 452 },
  hint: { x: 512, y: 492 },
};

export const CLASS_TINT = ['s1', 's2', 's3', 's4'];
export const classCol = (c, i) => c[CLASS_TINT[i % 4]];

/** Four class chips, chained by measured width so long tags never overlap. */
export function drawTally(ctx, c, x, tags, counts) {
  let px = x, row = 0;
  const rows = [LAYOUT.tally.y1, LAYOUT.tally.y2];
  counts.forEach((v, i) => {
    const text = tags[i] + ' \u00d7 ' + v;
    const w = 24 + text.length * 15 * 0.55;
    if (px + w > LAYOUT.tally.max) { px = x; row++; }
    pill(ctx, c, text, px + w / 2, rows[Math.min(row, 1)], { bg: classCol(c, i), size: 15 });
    px += w + LAYOUT.tally.gap;
  });
}

/** The gametes a finished meiosis made, in the order they were drawn. */
export function drawGameteShelf(ctx, c, run, y, o = {}) {
  if (!run) return;
  const { x, pitch } = o;
  for (let i = 0; i < run.gametes.length; i++) {
    const gx = x + pitch * i;
    const k = o.pop ?? 1;
    if (k <= 0) continue;
    drawGamete(ctx, c, gx, y, run.gametes[i], {
      rec: isRecombinant(run.x, run.gametes[i]), scale: 0.55 + 0.45 * outBack(k),
    });
  }
}

/** A bundle of `pairs` short chromosome pairs, for a cell with a full count. */
export function drawChromoBundle(ctx, c, x, y, pairs, r, o = {}) {
  const col = o.col ?? c.s5;
  const cols = 3;
  const rows = Math.ceil(pairs / cols);
  const pw = Math.min(9, (r * 1.3) / cols);
  const ph = Math.min(11, (r * 1.3) / Math.max(1, rows));
  const gapx = pw * 1.55, gapy = ph * 1.4;
  const x0 = x - ((cols - 1) * gapx) / 2, y0 = y - ((rows - 1) * gapy) / 2;
  for (let i = 0; i < pairs; i++) {
    const px = x0 + (i % cols) * gapx, py = y0 + Math.floor(i / cols) * gapy;
    for (const s of [0, 1]) {
      const bx = px - pw * 0.55 + s * pw * 1.1;
      rr(ctx, bx - pw / 2, py - ph / 2 + 2, pw, ph, pw * 0.4);
      ctx.fillStyle = darken(col, 0.35);
      ctx.fill();
      rr(ctx, bx - pw / 2, py - ph / 2, pw, ph, pw * 0.4);
      ctx.fillStyle = col;
      ctx.fill();
    }
  }
}

const bez = (t, a, b, cc, d) => {
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * cc + t * t * t * d;
};

/** The pistil, the pollen grain, the tube and the egg. pt is 0..1. */
export function drawFlower(ctx, c, box, t, pt) {
  const { x, y, w, h } = box;
  const cx = x + w / 2;
  const green = mix(c.mold, c.bgSurface, 0.3);
  const ovaryY = y + h * 0.55;
  const ovaryH = h * 0.45;
  // the ovary: a rounded pouch at the base of the flower
  rr(ctx, cx - 56, ovaryY + 6, 112, ovaryH, 46);
  ctx.fillStyle = darken(green, 0.32);
  ctx.fill();
  rr(ctx, cx - 56, ovaryY, 112, ovaryH, 46);
  ctx.fillStyle = green;
  ctx.fill();
  ellipse(ctx, cx, ovaryY + ovaryH - 26, 34, 18);
  ctx.fillStyle = lighten(green, 0.16);
  ctx.fill();
  // the style, a short thick stalk up to the stigma
  rr(ctx, cx - 8, y + 46 + 4, 16, ovaryY - y - 40, 8);
  ctx.fillStyle = darken(green, 0.32);
  ctx.fill();
  rr(ctx, cx - 8, y + 46, 16, ovaryY - y - 40, 8);
  ctx.fillStyle = green;
  ctx.fill();
  // two sepals where the flower opens
  for (const s of [-1, 1]) {
    ellipse(ctx, cx + s * 30, y + 52, 24, 11, s * 0.6);
    ctx.fillStyle = darken(green, 0.2);
    ctx.fill();
  }
  // the flower: a fan of petals with the stigma waiting in the middle
  const petal = mix(c.warning, c.bgSurface, 0.26);
  for (let i = 0; i < 5; i++) {
    const a = -2.05 + i * 0.55;
    const px = cx + Math.cos(a) * 21, py = y + 30 + Math.sin(a) * 13;
    ellipse(ctx, px, py + 3, 14, 8, a);
    ctx.fillStyle = darken(petal, 0.24);
    ctx.fill();
    ellipse(ctx, px, py, 14, 8, a);
    ctx.fillStyle = petal;
    ctx.fill();
  }
  rr(ctx, cx - 12, y + 21 + 3, 24, 22, 11);
  ctx.fillStyle = darken(green, 0.28);
  ctx.fill();
  rr(ctx, cx - 12, y + 21, 24, 22, 11);
  ctx.fillStyle = lighten(green, 0.2);
  ctx.fill();
  // the egg inside the ovary, with its nucleus
  const eggY = ovaryY + ovaryH * 0.5;
  ellipse(ctx, cx, eggY + 4, 32, 29);
  ctx.fillStyle = darken(c.accent, 0.35);
  ctx.fill();
  ellipse(ctx, cx, eggY, 32, 29);
  ctx.fillStyle = mix(c.accent, c.bgSurface, 0.3);
  ctx.fill();
  ellipse(ctx, cx - 11, eggY - 10, 9, 6, -0.5);
  ctx.fillStyle = lighten(c.accent, 0.5);
  ctx.fill();
  const fused = pt > 0.86;
  ellipse(ctx, cx, eggY, fused ? 13 : 9, fused ? 13 : 9);
  ctx.fillStyle = c.s5;
  ctx.fill();
  // the pollen tube, growing down the style into the ovary
  const top = y + 42, bot = eggY - 6, bend = cx + 22;
  const grow = Math.max(0, Math.min(1, (pt - 0.12) / 0.5));
  if (grow > 0) {
    ctx.strokeStyle = darken(c.warning, 0.25);
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 26; i++) {
      const u = (i / 26) * grow;
      ctx.lineTo(bez(u, cx, bend, bend, cx), bez(u, top, top + (bot - top) * 0.5, top + (bot - top) * 0.5, bot));
    }
    ctx.stroke();
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  // the nucleus riding down the tube, then joining the egg's
  if (grow > 0.55 && !fused) {
    const u = Math.min(1, (grow - 0.55) / 0.45);
    const px = bez(u, cx, bend, bend, cx);
    const py = bez(u, top, top + (bot - top) * 0.5, top + (bot - top) * 0.5, bot);
    ellipse(ctx, px, py, 13, 13);
    ctx.fillStyle = alpha(c.warning, 0.25);
    ctx.fill();
    ellipse(ctx, px, py, 7, 7);
    ctx.fillStyle = lighten(c.warning, 0.4);
    ctx.fill();
  }
  if (fused) {
    const k = Math.min(1, (pt - 0.86) / 0.14);
    ctx.strokeStyle = alpha(c.warning, 1 - k);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, eggY, 13 + 24 * k, 0, Math.PI * 2);
    ctx.stroke();
  }
  // the pollen grain, with a face, that will grow the tube
  drawMicrobe(ctx, cx - 44, y + 30, 15, c.s2, t, { face: true, ph: 1.2 });
  return { cx, eggY, top };
}

/** The joined cell dividing by mitosis, and the seed it builds. pr is 0..1. */
export function drawSeedRail(ctx, c, box, pr, t) {
  const { x, y, w, h } = box;
  const cy = y + h * 0.5;
  const r0 = Math.min(40, h * 0.2);
  const zx = x + w * 0.13, dx = x + w * 0.37, fx = x + w * 0.63;
  const y2 = [cy - h * 0.18, cy + h * 0.18];
  const y4 = [cy - h * 0.29, cy - h * 0.1, cy + h * 0.1, cy + h * 0.29];
  const link = (ax, ay, bx, by) => {
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.setLineDash([]);
  };
  const cell = (cx, yy, r) => {
    ellipse(ctx, cx, yy + 4, r, r * 0.9);
    ctx.fillStyle = darken(c.accent, 0.4);
    ctx.fill();
    ellipse(ctx, cx, yy, r, r * 0.9);
    ctx.fillStyle = mix(c.accent, c.bgSurface, 0.28);
    ctx.fill();
    ellipse(ctx, cx - r * 0.34, yy - r * 0.36, r * 0.26, r * 0.16, -0.5);
    ctx.fillStyle = lighten(c.accent, 0.45);
    ctx.fill();
    drawChromoBundle(ctx, c, cx, yy, 11, r * 0.66, { col: c.s5 });
  };
  const k1 = Math.max(0, Math.min(1, pr / 0.16));
  const k2 = Math.max(0, Math.min(1, (pr - 0.26) / 0.24));
  const k3 = Math.max(0, Math.min(1, (pr - 0.56) / 0.26));
  cell(zx, cy, r0 * (0.62 + 0.38 * k1));
  for (let i = 0; i < 2; i++) {
    if (k2 <= 0.01) break;
    link(zx, cy, dx, y2[i]);
    cell(dx, y2[i], r0 * 0.8 * (0.5 + 0.5 * k2));
  }
  for (let i = 0; i < 4; i++) {
    if (k3 <= 0.01) break;
    link(dx, y2[i < 2 ? 0 : 1], fx, y4[i]);
    cell(fx, y4[i], r0 * 0.64 * (0.5 + 0.5 * k3));
  }
  const sk = Math.max(0, Math.min(1, (pr - 0.6) / 0.4));
  if (sk > 0) {
    const s = Math.min(2.2, Math.max(1.4, w * 0.008));
    drawSeed(ctx, c, x + w * 0.84, cy + 2, s, t, { shoot: sk, root: sk * 0.5, ang: -0.25 });
  }
}

// -- The what-if: a lineage that doubles, or one that halves first ------------

export const GEN_S = 1.15;
/** Kabir's rule: each gamete carries the full count, so every child doubles. */
export const DOUBLING = [22, 44, 88, 176, 352];
/** Meiosis first: every gamete is halved, so the count holds. */
export const HOLDING = [22, 22, 22, 22, 22];

export class Lineage {
  constructor() { this.reset(true); }
  reset(doubling) {
    this.doubling = doubling !== false;
    this.gen = 0;
    this.t = 0;
    this.running = false;
    this.done = false;
  }
  get busy() { return this.running; }
  counts() { return this.doubling ? DOUBLING : HOLDING; }
  /** How a cell of this generation looks: fine, strained, lopsided, or dead. */
  stateOf(i) {
    if (!this.doubling) return i < this.gen ? 'happy' : 'wait';
    if (i > this.gen) return 'wait';
    if (i === 3) return 'lopsided';
    if (i === 4) return 'dead';
    if (i === 2) return 'strained';
    return 'happy';
  }
  start() { this.reset(this.doubling); this.running = true; }
  step(d) {
    if (!this.running) return null;
    this.t += d;
    const g = Math.min(DOUBLING.length, Math.floor(this.t / GEN_S));
    if (g > this.gen) {
      this.gen = g;
      if (g >= DOUBLING.length) { this.running = false; this.done = true; return 'done'; }
      return 'gen';
    }
    return null;
  }
}

/** A nucleus packed with `count` chromosome sticks; the overflow spills out. */
export function drawSticks(ctx, c, x, y, count, r, o = {}) {
  y = y + r * 0.38;
  const inside = Math.min(count, 24);
  const cols = 6, rows = 4;
  const pitch = 6.5;
  const x0 = x - ((cols - 1) * pitch) / 2, y0 = y - ((rows - 1) * pitch) / 2;
  const stick = (px, py, col) => {
    rr(ctx, px - 1.5, py - 2.5, 3, 5, 1.5);
    ctx.fillStyle = col;
    ctx.fill();
  };
  const good = o.col ?? c.s5;
  for (let i = 0; i < inside; i++) {
    const px = x0 + (i % cols) * pitch, py = y0 + Math.floor(i / cols) * pitch;
    stick(px, py + 2, darken(good, 0.35));
    stick(px, py, good);
  }
  const spill = Math.min(Math.max(0, count - 24), 30);
  for (let i = 0; i < spill; i++) {
    const a = (i / 30) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * (r + 7), py = y + Math.sin(a) * (r * 0.8 + 7);
    stick(px, py + 2, darken(c.warning, 0.35));
    stick(px, py, c.warning);
  }
}

/** One generation in the lineage: a cell, its count, and what became of it. */
export function drawGenBox(ctx, c, x, y, w, h, count, state, t, o = {}) {
  drawCard(ctx, c, x, y, w, h);
  const cx = x + w / 2, cy = y + h * 0.4;
  const r = Math.min(34, w * 0.3);
  // A generation whose division slipped is drawn squashed: lopsided daughters.
  const lop = state === 'lopsided';
  const dead = state === 'dead';
  const body = dead ? mix(c.s6, c.waste, 0.5) : c.s3;
  const mood = dead ? 'dead' : lop ? 'lopsided' : state === 'strained' ? 'strain' : state === 'wait' ? 'calm' : 'happy';
  const rx = r * (lop ? 1.16 : dead ? 0.88 : 1);
  const ry = r * 0.9 * (lop ? 0.66 : dead ? 0.88 : 1);
  ellipse(ctx, cx, cy + 4, rx, ry);
  ctx.fillStyle = darken(body, 0.35);
  ctx.fill();
  ellipse(ctx, cx, cy, rx, ry);
  ctx.fillStyle = body;
  ctx.fill();
  ellipse(ctx, cx - rx * 0.34, cy - ry * 0.46, rx * 0.28, ry * 0.19, -0.5);
  ctx.fillStyle = lighten(body, 0.5);
  ctx.fill();
  if (count > 0) {
    drawSticks(ctx, c, cx, cy, count, r, { col: dead ? c.warning : c.s5 });
  }
  drawFace(ctx, c, cx, cy - ry * 0.48, r * 0.5, darken(body, 0.78), t, mood);
  if (count > 0) {
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 22, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(count), cx, y + h * 0.78);
  }
  pill(ctx, c, o.label, cx, y + h - 14, {
    bg: state === 'dead' ? c.bad : state === 'strained' || state === 'lopsided' ? c.warning : c.labelMuted,
    size: 14,
  });
  if (state === 'wait') {
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

/** The two gametes meeting between one generation and the next. */
export function drawJoin(ctx, c, x, cy, k, count, t) {
  if (k <= 0) return;
  const gap = 34 * (1 - k);
  const r = 13;
  for (const s of [-1, 1]) {
    const gx = x + s * gap;
    ellipse(ctx, gx, cy + 3, r, r * 0.9);
    ctx.fillStyle = darken(c.s3, 0.35);
    ctx.fill();
    ellipse(ctx, gx, cy, r, r * 0.9);
    ctx.fillStyle = mix(c.s3, c.bgSurface, 0.2);
    ctx.fill();
    drawSticks(ctx, c, gx, cy, Math.min(count, 8), r * 0.7, { col: c.s5 });
  }
  if (k > 0.7) {
    const kk = (k - 0.7) / 0.3;
    ellipse(ctx, x, cy, 4 + 10 * kk, 4 + 10 * kk);
    ctx.fillStyle = alpha(c.warning, 1 - kk);
    ctx.fill();
  }
  void t;
}

// -- The two panels, shared by the observe and the explain scene --------------

/** A tick on a disc, drawn rather than typed: the font has no check glyph. */
export function drawTick(ctx, c, x, y, r, col) {
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.44, y - r * 0.02);
  ctx.lineTo(x - r * 0.1, y + r * 0.32);
  ctx.lineTo(x + r * 0.46, y - r * 0.36);
  ctx.stroke();
}

/** A dashed ring that names the part the beat's paragraph is about. */
export function drawMarkRing(ctx, c, x, y, r, t) {
  ctx.save();
  ctx.globalAlpha *= 0.7;
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 3;
  ctx.setLineDash([5, 6]);
  ctx.lineDashOffset = -t * 14;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/** The class counts made so far, from the pips already on the board. */
export function liveTotals(board) {
  const out = new Array(board.totals.length).fill(0);
  for (let k = 0; k < board.cells.length; k++) out[board.cells[k].cls] += board.filled[k] || 0;
  return out;
}

/** How far a finished meiosis's gametes have popped onto their shelf. */
export function shelfPop(rig, which) {
  const run = which === 'A' ? rig.runA : rig.runB;
  if (!run || !run.x) return 0;
  if (run.t >= RUN_END) return 1;
  return Math.max(0, (run.t - RUN_SPLIT) / (RUN_END - RUN_SPLIT));
}

/** Left half: the cross, the Punnett board, the ratio, and the verdict. */
export function drawCrossPanel(ctx, c, x, rig, o = {}) {
  const L = LAYOUT;
  pill(ctx, c, x.cross, L.title.x, L.title.y, { bg: c.accent, size: 16, align: 'left' });
  pill(ctx, c, o.where ?? x.where, L.where.x, L.where.y, { bg: c.labelMuted, size: 14, align: 'left' });
  drawPunnettGrid(ctx, c, rig.board, L.grid);
  // n*n distinct gamete pairings on the board, board.total pips drawn across
  // them: two different numbers, and only the second one is a count of children
  pill(ctx, c, rig.board.n * rig.board.n + ' combinations \u00b7 ' + rig.board.total + ' children',
    L.combos.x, L.combos.y, { bg: c.labelMuted, size: 14, align: 'right' });
  const live = liveTotals(rig.board);
  drawRatioBar(ctx, c, L.bar.x, L.bar.y, L.bar.w, L.bar.h, live, live.reduce((s, v) => s + v, 0));
  if (rig.state !== 'counted') return;
  const V = L.verdict;
  drawCard(ctx, c, V.x, V.y, V.w, V.h);
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 26, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(rig.board.totals.join(' : '), V.x + V.w / 2 - 12, V.y + 28);
  drawTick(ctx, c, V.x + V.w - 26, V.y + 28, 13, c.good);
  drawTally(ctx, c, L.tally.x, x.classes, rig.board.totals);
  if (o.at < 0) return;
  const p = popAt(o.at, 0.3);
  const target = x.target === 'between' ? 'between 3 : 1 and 9 : 3 : 3 : 1' : 'Mendel: ' + x.target;
  if (p) pill(ctx, c, target, V.x + V.w / 2, V.y + 60, { bg: x.target === 'between' ? c.accent : c.good, size: 14, ...p });
}

/** Right half: the cell running meiosis, and the two shelves of gametes. */
export function drawCellPanel(ctx, c, rig, t, o = {}) {
  const L = LAYOUT;
  pill(ctx, c, o.head ?? 'in the cell', L.cellChip.x, L.cellChip.y, { bg: c.labelMuted, size: 14, align: 'left' });
  pill(ctx, c, rig.activeIsA ? 'parent A' : 'parent B', L.cellChip.x + 292, L.cellChip.y,
    { bg: c.s2, size: 14, align: 'right' });
  const geo = drawMeiosisCell(ctx, c, L.cell, rig.showing().run, t, { cellCol: rig.activeIsA ? c.s5 : c.s2 });
  pill(ctx, c, 'gametes from A', L.cellChip.x, 268, { bg: c.s1, size: 14, align: 'left' });
  pill(ctx, c, 'gametes from B', L.cellChip.x, 336, { bg: c.s2, size: 14, align: 'left' });
  drawGameteShelf(ctx, c, rig.runA, L.shelfA.y, { x: L.shelfA.x, pitch: L.shelfA.pitch, pop: shelfPop(rig, 'A') });
  drawGameteShelf(ctx, c, rig.runB, L.shelfB.y, { x: L.shelfB.x, pitch: L.shelfB.pitch, pop: shelfPop(rig, 'B') });
  for (const m of o.marks || []) drawMarkRing(ctx, c, m.x, m.y, m.r, t);
  return geo;
}

/** The ratios the three cases give, for the closing summary. */
export function summaryRows() {
  return ['one', 'two', 'far'].map((id) => {
    const x = CASES[id];
    const z = zygoteCells(x);
    return { x, totals: z.totals, ratio: z.totals.join(' : ') };
  });
}
