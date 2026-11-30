/**
 * SlackKit - lesson L06-03-04, "A code with no spare words": what a thousand
 * sloppy copies do under the real code, and what the same typos do under a code
 * that has no spare words.
 *
 * The code is not invented here. CODE_TABLE, the sixty-one sense codons, the
 * twenty beads of IV.5 and their four personalities all come from
 * L06-03-02/CodebreakerKit.js, so the two codes are read off one table:
 *
 *   real    sixty-four codons, sixty-one of them naming twenty beads; most beads
 *           have several codons, and those codons differ in the third letter.
 *   strict  sixty-one beads, one codon each: no bead has a second name, so a
 *           typo can never land on a like-for-like bead. A like-for-like swap
 *           needs a synonym, and this code has none.
 *
 * The model, and every number in it:
 *   a message is a gene of CODON_N = 120 codons, so 360 letters;
 *   CORE_N = 36 of those codons sit in the fold's core (30%), and a core bead is
 *           drawn from the oily eight, because a real core is hydrophobic;
 *   IV.5's rule, as the Lens states it - a swap in the core breaks the fold, a
 *           swap on the surface does not. So one typo reads:
 *     the codon still names the same bead            -> unchanged
 *     the bead changes and the codon sits in the core -> broken
 *     the bead changes and it sits on the surface    -> changed, fold holds
 *   and under the strict code every change is to an unlike substance, so every
 *   change breaks the fold and the "fold holds" bin is empty.
 *   Per typo that is 0.25 / 0.50 / 0.25 under the real code and 0 / 0 / 1 under
 *   the strict one, so the broken counts come out three to four times apart.
 *
 * tally() measures the arrangement the slide claims, straight off the table: of
 * the 549 single-letter changes, 126 are third-letter changes that name the same
 * bead - 23%, the "about a quarter" the slide quotes - while a first-letter
 * change names a bead of the same personality 42% of the time and a second-letter
 * change 27%.
 *
 * Not a scene: no class here extends StoryScene. Colours are theme tokens and
 * mixes of them only.
 */
import {
  W, H, rr, ellipse, font, pill, leader, mix, alpha, darken, lighten,
  outBack, mulberry32, drawCard, drawWall, drawShelf,
} from '../shared/StoryKit.js';
import {
  beadOfCodon, isStopCodon, allCodons, baseCol, aaName, blockOf, drawChart, BLOCK_HEADS,
  AMINO, clsOf, classInfo, beadCol, chainBead, drawMark, drawKabir,
} from '../L06-03-02/CodebreakerKit.js';

export { baseCol, aaName, classInfo, beadCol, chainBead, drawMark, drawKabir, drawChart, blockOf };

// -- The run's numbers --------------------------------------------------------

/** Messages in one run: the Lens's "a thousand messages, each a real gene". */
export const GENES = 1000;
/** Codons in a message, so 360 letters - a small gene. */
export const CODON_N = 120;
/** Codons buried in the fold, and the share of the message they are. */
export const CORE_N = 36;
export const CORE_FRAC = CORE_N / CODON_N;
/** The Lens's rate: one typo per thousand letters, a sloppy copier. */
export const BASE_RATE = 1;
export const RATE_MIN = 0.5;
export const RATE_MAX = 12;
export const RATE_STEP = 0.1;
/** Seconds for the scan of a thousand messages. */
export const RUN_S = 2.8;
/** The seed both codes share, so the same typos land in the same places. */
export const SEED = 4242;
/** One slip in a billion letters: the rate Book VIII copies at. */
export const BOOK_VIII_RATE = 1e-9;
/** Letters in one genome, for the Book VIII tally on the explain slide. */
export const GENOME_N = 3e9;

// -- The code, read off the table --------------------------------------------

export const K_SAME = 0;      // the codon still names the same bead
export const K_LIKE = 1;      // a different bead, same personality
export const K_UNLIKE = 2;    // a different bead, unlike
export const K_STOP = 3;      // the change makes a stop codon: the chain ends
export const KIND_NAME = ['same bead', 'like bead', 'unlike bead', 'no bead'];

export const BASES = ['U', 'C', 'A', 'G'];

/** The three alternatives for one position, as { base, codon, kind }. */
export function codonNeighbours(codon) {
  const bead = beadOfCodon(codon);
  const out = [];
  for (let p = 0; p < 3; p++) {
    for (const alt of BASES) {
      if (alt === codon[p]) continue;
      const next = codon.slice(0, p) + alt + codon.slice(p + 1);
      const to = beadOfCodon(next);
      let kind = K_UNLIKE;
      if (!bead) kind = K_STOP;
      else if (isStopCodon(next)) kind = K_STOP;
      else if (to === bead) kind = K_SAME;
      else if (clsOf(to) === clsOf(bead)) kind = K_LIKE;
      out.push({ pos: p, base: alt, codon: next, bead: to, kind });
    }
  }
  return out;
}

/** The one alternative the cursor sits on, for a codon and a position. */
export function neighbourAt(codon, pos) {
  return codonNeighbours(codon).filter((n) => n.pos === pos);
}

// -- The arrangement, measured off the table ---------------------------------

/**
 * What a single-letter change does, per position, over a set of codons. Only
 * changes that land on another codon of the set are counted, so a block's tally
 * is the block's own neighbourhood.
 */
export function tally(codons) {
  const set = new Set(codons);
  const rows = [0, 1, 2].map(() => ({ n: 0, kinds: [0, 0, 0, 0] }));
  for (const codon of codons) {
    for (const nb of codonNeighbours(codon)) {
      if (!set.has(nb.codon)) continue;
      const row = rows[nb.pos];
      row.n++;
      row.kinds[nb.kind]++;
    }
  }
  return rows;
}

/** The whole table's tally: what a typo in each position tends to do. */
export const TABLE_TALLY = tally(allCodons().filter((c) => beadOfCodon(c)));
/** Share of all single-letter changes that name the same bead: 126 of 549. */
export const NOOP_SHARE = TABLE_TALLY.reduce((s, r) => s + r.kinds[K_SAME], 0)
  / TABLE_TALLY.reduce((s, r) => s + r.n, 0);

// -- The messages -------------------------------------------------------------

const OILY = AMINO.filter((a) => a.cls === 'oily').map((a) => a.code);
const ALL = AMINO.map((a) => a.code);

/** The codons that name each bead. */
const CODONS_OF = {};
for (const codon of allCodons()) {
  const bead = beadOfCodon(codon);
  if (!bead) continue;
  (CODONS_OF[bead] = CODONS_OF[bead] || []).push(codon);
}
const CODON_INDEX = new Map(allCodons().map((c, i) => [c, i]));

let POOL = null;

/**
 * The thousand messages, built once: which codon sits at each place, and whether
 * that place is buried in the fold. Both codes read the same pool, so a typo
 * lands in the same place under either code.
 */
export function genePool() {
  if (POOL) return POOL;
  const rnd = mulberry32(SEED);
  const codons = new Uint8Array(GENES * CODON_N);
  const core = new Uint8Array(GENES * CODON_N);
  for (let g = 0; g < GENES; g++) {
    const buried = new Set();
    while (buried.size < CORE_N) buried.add(Math.floor(rnd() * CODON_N));
    for (let i = 0; i < CODON_N; i++) {
      const pool = buried.has(i) ? OILY : ALL;
      const bead = pool[Math.floor(rnd() * pool.length)];
      const list = CODONS_OF[bead];
      codons[g * CODON_N + i] = CODON_INDEX.get(list[Math.floor(rnd() * list.length)]);
    }
    for (const i of buried) core[g * CODON_N + i] = 1;
  }
  POOL = { codons, core };
  return POOL;
}

/** What a run found, per message: unchanged, fold holds, or broken. */
export const V_SAME = 0, V_HOLDS = 1, V_BROKEN = 2;
export const V_NAME = ['unchanged', 'changed, works', 'broken'];
export const V_KEY = ['labelMuted', 'good', 'bad'];

/** Per-typo odds, straight off the composition above: 0.25 / 0.50 / 0.25. */
function noopRate(pool) {
  let n = 0, same = 0;
  for (const bead of pool) {
    for (const codon of CODONS_OF[bead]) {
      for (const nb of codonNeighbours(codon)) {
        if (nb.kind === K_STOP) continue;
        n++;
        if (nb.kind === K_SAME) same++;
      }
    }
  }
  return n ? same / n : 0;
}
const CORE_NOOP = noopRate(OILY);
const SURF_NOOP = noopRate(ALL);
/** Per typo, under the real code. */
export const R_NOOP = CORE_FRAC * CORE_NOOP + (1 - CORE_FRAC) * SURF_NOOP;
export const R_BROKEN = CORE_FRAC * (1 - CORE_NOOP);
export const R_HOLDS = 1 - R_NOOP - R_BROKEN;
/** And under the strict one, where no change is ever like-for-like. */
export const S_NOOP = 0, S_BROKEN = 1, S_HOLDS = 0;

// -- The run ------------------------------------------------------------------

/**
 * One run: a thousand messages read under one code at one typo rate. The
 * verdicts are all judged at once (the tape is copied, then counted), and the
 * scene reveals them with the scan, so the numbers only land once.
 */
export class TapeRun {
  /** seed: which slips fall where. Both codes are handed the same one, so
   *  they always see the very same tape; a caller that wants a fresh roll of
   *  the dice passes a different one. */
  constructor(code = 'real', rate = BASE_RATE, seed = SEED) {
    this.code = code;
    this.rate = rate;
    this.seed = seed;
    this.reset();
  }

  reset() {
    this.marks = null;
    this.final = { same: 0, holds: 0, broken: 0, touched: 0, typos: 0 };
    this.live = { same: 0, holds: 0, broken: 0, touched: 0, typos: 0 };
    this.running = false;
    this.t = 0;
    this.shown = 0;
    this.case = null;
    return this;
  }

  /** The proportions this code's code alone would give, for one typo. */
  get odds() {
    return this.code === 'strict'
      ? [S_NOOP, S_HOLDS, S_BROKEN]
      : [R_NOOP, R_HOLDS, R_BROKEN];
  }

  /** Copy and read a thousand messages. Returns false if a run is already on. */
  run() {
    if (this.running) return false;
    this._judge();
    this.running = true;
    this.t = 0;
    this.shown = 0;
    this.live = { same: 0, holds: 0, broken: 0, touched: 0, typos: 0 };
    return true;
  }

  _judge() {
    const { codons, core } = genePool();
    const table = allCodons();
    const marks = new Uint8Array(GENES).fill(255);
    const out = { same: 0, holds: 0, broken: 0, touched: 0, typos: 0 };
    const rnd = mulberry32(this.seed);
    const strict = this.code === 'strict';
    for (let g = 0; g < GENES; g++) {
      let v = V_SAME;
      let typos = 0;
      for (let i = 0; i < CODON_N; i++) {
        const at = g * CODON_N + i;
        const codon = table[codons[at]];
        for (let p = 0; p < 3; p++) {
          // both draws happen whatever the rate, so raising the rate only adds
          // typos to the same tape: the two codes see the very same slips
          const slip = rnd();
          const roll = rnd();
          if (slip >= this.rate / 1000) continue;
          typos++;
          const alt = BASES[(BASES.indexOf(codon[p]) + 1 + Math.floor(roll * 3)) % 4];
          const next = codon.slice(0, p) + alt + codon.slice(p + 1);
          if (strict) { v = V_BROKEN; continue; }
          if (isStopCodon(next)) { v = V_BROKEN; continue; }
          if (beadOfCodon(next) === beadOfCodon(codon)) continue;      // the same bead
          v = core[at] ? V_BROKEN : Math.max(v, V_HOLDS);
        }
      }
      marks[g] = v;
      out.typos += typos;
      if (!typos) continue;
      out.touched++;
      if (v === V_SAME) out.same++;
      else if (v === V_HOLDS) out.holds++;
      else out.broken++;
    }
    this.marks = marks;
    this.final = out;
    this.case = this._pickCase(rnd);
    return out;
  }

  /** One slip from the run, for the close-up: where it landed and what it did. */
  _pickCase(rnd) {
    const { codons, core } = genePool();
    const table = allCodons();
    const g = Math.floor(rnd() * GENES);
    const i = Math.floor(rnd() * CODON_N);
    const at = g * CODON_N + i;
    const codon = table[codons[at]];
    const nbs = codonNeighbours(codon);
    const nb = nbs[Math.floor(rnd() * nbs.length)];
    return {
      codon, buried: !!core[at], gene: g, index: i,
      pos: nb.pos, next: nb.codon, kind: nb.kind,
      before: beadOfCodon(codon), after: beadOfCodon(nb.codon),
    };
  }

  /** Advance the scan; returns 'done' when the thousandth message lands. */
  step(d) {
    if (!this.running) return null;
    this.t += d;
    const want = Math.min(GENES, Math.floor((this.t / RUN_S) * GENES) + 1);
    while (this.shown < want) {
      const v = this.marks[this.shown];
      if (v !== 255) {
        if (v === V_SAME) this.live.same++;
        else if (v === V_HOLDS) this.live.holds++;
        else this.live.broken++;
      }
      this.shown++;
    }
    if (this.shown >= GENES) {
      this.running = false;
      this.live = { ...this.final, touched: 0 };
      return 'done';
    }
    return null;
  }

  /** Where the scan line is, 0..1, for the cell's sweep. */
  get scan() { return this.running ? this.shown / GENES : 1; }
}

// -- The one slip the close-up shows ------------------------------------------

/**
 * The case the tape card always shows: GCU, alanine, with its third letter
 * mistyped to GCA. Under the real code the codon still names alanine, so the
 * message reads the same; under the strict code the two codons name two
 * different beads, so the message changes.
 */
export const CASE = {
  codon: 'GCU', pos: 2, next: 'GCA',
  before: beadOfCodon('GCU'), after: beadOfCodon('GCA'),
  kind: K_SAME,
  buried: false,
  /** The rest of the word, so the close-up is a message and not a codon. */
  window: 'AUGGCU',
};

/** The first n messages of a run, for a field too small to hold a thousand. */
export function headOf(run, n) {
  return run.marks ? run.marks.subarray(0, n) : new Uint8Array(n);
}

/** Judge a whole run at once and hand back its counts, with no scan to watch. */
export function countAt(code, rate = BASE_RATE, seed = SEED) {
  const run = new TapeRun(code, rate, seed);
  run.run();
  run.step(RUN_S + 1);
  return run.final;
}

/** What one slip does to the fold, under either code, for the case above. */
export function caseVerdict(code) {
  if (code === 'strict') return { holds: false, changed: true, text: 'new bead', col: 'bad' };
  if (CASE.kind === K_SAME) return { holds: true, changed: false, text: 'same bead', col: 'good' };
  return { holds: !CASE.buried, changed: true, text: CASE.buried ? 'fold breaks' : 'like bead', col: CASE.buried ? 'bad' : 'good' };
}

// -- Drawing ------------------------------------------------------------------

/** The warm wall and the bench the apparatus stands on. */
export function drawBench(ctx, c) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 10, W - 10, 502);
}

/** A codon written as three letter tiles, with one of them marked. */
export function drawLetters(ctx, c, o) {
  const { x, y, letters, mark = -1, w = 24, h = 28, gap = 4, size = 16 } = o;
  for (let i = 0; i < letters.length; i++) {
    const bx = x + i * (w + gap);
    const hot = i === mark;
    const tile = hot ? c.warning : mix(c.bgSurface, baseCol(c, letters[i]), 0.9);
    ctx.save();
    // the lift is a stroke, never a second filled rect: a filled rect under a
    // letter is taken for the letter's plate
    ctx.strokeStyle = darken(tile, 0.45);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx + 4, y + h + 2);
    ctx.lineTo(bx + w - 4, y + h + 2);
    ctx.stroke();
    ctx.restore();
    rr(ctx, bx, y, w, h, 6);
    ctx.fillStyle = tile;
    ctx.fill();
    if (hot) {
      rr(ctx, bx - 3, y - 3, w + 6, h + 6, 8);
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 800, size, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letters[i], bx + w / 2, y + h / 2 + 1);
  }
  return x + letters.length * (w + gap) - gap;
}

/** A bead of the real twenty, with its one-letter code. */
export function drawBead(ctx, c, code, x, y, r, o = {}) {
  chainBead(ctx, c, code, x, y, r, { alpha: o.alpha });
  if (o.tag) pill(ctx, c, o.tag, x, y + r + 13, { bg: o.tagCol ?? c.labelMuted, size: 14 });
}

/**
 * A bead of the strict code: sixty-one substances the fold has never met, so
 * one of the twenty never appears - a plain disc with no letter on it.
 */
export function drawNovelBead(ctx, c, x, y, r, o = {}) {
  const col = o.col ?? c.s5;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + 4, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r - 3, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(c.bgDeep, 0.4);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/**
 * A little folded chain: six beads in a ring, for the close-up that shows a
 * fold holding or coming apart. o: { code, r, holds, t, mark, name }
 */
export function drawFoldRow(ctx, c, o) {
  const n = o.n ?? 7;
  const r = o.r ?? 13;
  const x0 = o.x;
  const y0 = o.y;
  const t = o.t ?? 0;
  const holds = o.holds !== false;
  const strict = !!o.strict;
  const gap = o.dx ?? 2 * r + 10;
  const xs = [];
  for (let i = 0; i < n; i++) xs.push(x0 + i * gap);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < n - 1; i++) {
    const sag = holds ? Math.sin(((i + 0.5) / n) * Math.PI) * -8 : 0;
    const wild = holds ? 0 : Math.sin(i * 2.1 + t * 3) * 9;
    ctx.strokeStyle = darken(c.stroke, 0.15);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(xs[i], y0 + sag + wild);
    ctx.quadraticCurveTo((xs[i] + xs[i + 1]) / 2, y0 + sag - 10 + wild * 1.4, xs[i + 1], y0 + wild);
    ctx.stroke();
  }
  ctx.restore();
  for (let i = 0; i < n; i++) {
    const sag = holds ? Math.sin(((i + 0.5) / n) * Math.PI) * -8 : 0;
    const wild = holds ? 0 : Math.sin(i * 2.1 + t * 3) * 9;
    const bob = Math.sin(t * 2 + i) * 1.5;
    if (strict) drawNovelBead(ctx, c, xs[i], y0 + sag + wild + bob, r);
    else drawBead(ctx, c, o.codes?.[i] ?? 'V', xs[i], y0 + sag + wild + bob, r, { alpha: o.alpha });
    if (i === o.mark) {
      ctx.save();
      ctx.strokeStyle = holds ? c.good : c.bad;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(xs[i], y0 + sag + wild + bob, r + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  return { x1: xs[n - 1] + r, y0 };
}

/** A field of a thousand messages inside a cell, revealed by the scan. */
export function drawField(ctx, c, o) {
  const { x, y, w, h, marks, shown = 0, cols = 50, rows = 20 } = o;
  const pitch = w / cols;
  const dy = h / rows;
  const mw = pitch - 2.4;
  const mh = dy - 2.4;
  const n = Math.min(shown, marks.length);
  const cell = (i) => ({ x: x + (i % cols) * pitch + 1.2, y: y + Math.floor(i / cols) * dy + 1.2 });
  ctx.save();
  // everything the scan has not reached yet, in one path
  ctx.beginPath();
  for (let i = n; i < marks.length; i++) {
    const p = cell(i);
    ctx.rect(p.x, p.y, mw, mh);
  }
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.8);
  ctx.fill();
  const batches = [
    [V_SAME, mix(c.bgSurface, c.label, 0.16)],
    [V_HOLDS, c.good],
    [V_BROKEN, c.bad],
  ];
  for (const [v, col] of batches) {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      if (marks[i] !== v) continue;
      const p = cell(i);
      ctx.rect(p.x, p.y, mw, mh);
    }
    ctx.fillStyle = col;
    ctx.fill();
  }
  // the broken ones get a cross, so they read as broken machines
  ctx.strokeStyle = darken(c.bad, 0.55);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    if (marks[i] !== V_BROKEN) continue;
    const p = cell(i);
    const k = Math.min(mw, mh) * 0.28;
    const cx = p.x + mw / 2, cy = p.y + mh / 2;
    ctx.moveTo(cx - k, cy - k);
    ctx.lineTo(cx + k, cy + k);
    ctx.moveTo(cx + k, cy - k);
    ctx.lineTo(cx - k, cy + k);
  }
  ctx.stroke();
  ctx.restore();
  return { pitch, dy, mw, mh };
}

/** The scan line sweeping the field, and the read head's lamp. */
export function drawScan(ctx, c, o) {
  const { x, y, w, h, frac, rows = 20 } = o;
  if (frac >= 1) return;
  const sx = x + w * frac;
  const row = Math.min(rows - 1, Math.floor(frac * rows));
  ctx.save();
  ctx.globalAlpha = 0.5;
  const g = ctx.createLinearGradient(sx - 40, 0, sx, 0);
  g.addColorStop(0, alpha(c.warning, 0));
  g.addColorStop(1, alpha(c.warning, 0.5));
  ctx.fillStyle = g;
  ctx.fillRect(sx - 40, y + row * (h / rows) - 2, 40, h / rows);
  ctx.fillStyle = c.warning;
  ctx.fillRect(sx - 2, y + row * (h / rows) - 2, 4, h / rows);
  ctx.restore();
}

/**
 * The cell: a membrane, a face that answers to the damage, and the field of
 * messages inside it. o: { x, y, w, h, marks, shown, scan, label, sub, mood }
 */
export function drawCell(ctx, c, o) {
  const { x, y, w, h } = o;
  const marks = o.marks ?? null;
  const pad = o.pad ?? 108;
  const fieldY = o.fieldY ?? 36;
  const field = { x: x + pad, y: y + fieldY, w: w - pad - 16, h: h - fieldY - 14 };
  ctx.save();
  // the membrane
  rr(ctx, x, y + 5, w, h, 26);
  ctx.fillStyle = darken(c.s5, 0.5);
  ctx.fill();
  rr(ctx, x, y, w, h, 26);
  ctx.fillStyle = mix(c.bgSurface, c.s5, 0.3);
  ctx.fill();
  ctx.strokeStyle = alpha(c.s5, 0.9);
  ctx.lineWidth = 4;
  ctx.stroke();
  // the inner fluid, and a couple of organelles so it is not a flat box
  rr(ctx, x + 8, y + 8, w - 16, h - 16, 20);
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.18);
  ctx.fill();
  const orn = mulberry32(31);
  for (let i = 0; i < 3; i++) {
    const ox = x + 40 + orn() * (w - 80);
    const oy = y + fieldY + orn() * (h - fieldY - 40);
    if (ox > field.x - 10 && ox < field.x + field.w && oy > field.y - 10 && oy < field.y + field.h) continue;
    ellipse(ctx, ox, oy, 9 + orn() * 5, 7 + orn() * 4, orn());
    ctx.fillStyle = alpha(mix(c.bgDeep, c.s2, 0.35), 0.5);
    ctx.fill();
  }
  ctx.restore();
  if (marks) drawField(ctx, c, { ...field, marks, shown: o.shown ?? 0, cols: o.cols ?? 50, rows: o.rows ?? 20 });
  if (o.scan != null) drawScan(ctx, c, { ...field, frac: o.scan, rows: o.rows ?? 20 });
  drawCellFace(ctx, c, x + (o.faceX ?? pad / 2), y + h / 2, o.faceR ?? 30, o);
  if (o.hot) {
    rr(ctx, x - 5, y - 5, w + 10, h + 10, 30);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  if (o.label) pill(ctx, c, o.label, x + 14, y + 16, { bg: c.s5, size: 15, align: 'left' });
  return field;
}

/** The cell's face: it smiles while the machines work and frowns as they break. */
export function drawCellFace(ctx, c, x, y, r, o = {}) {
  const broken = o.broken ?? 0;
  const t = o.t ?? 0;
  const hurt = Math.max(0, Math.min(1, broken / 0.35));
  const bob = Math.sin(t * 1.6) * 2;
  const yy = y + bob;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, yy + 3, r + 3, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s5, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, yy, r + 3, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.s5, c.label, 0.4);
  ctx.fill();
  const ink = darken(c.bgDeep, 0.1);
  for (const s of [-1, 1]) {
    const ex = x + s * r * 0.36, ey = yy - r * 0.12;
    if (hurt > 0.55) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 6, ey - 6);
      ctx.lineTo(ex + 6, ey + 6);
      ctx.moveTo(ex + 6, ey - 6);
      ctx.lineTo(ex - 6, ey + 6);
      ctx.stroke();
    } else {
      ellipse(ctx, ex, ey, 7, 8.5);
      ctx.fillStyle = c.label;
      ctx.fill();
      ellipse(ctx, ex + s * 2, ey + 2, 4, 4.6);
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }
  ctx.strokeStyle = hurt > 0.5 ? c.bad : c.good;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (hurt > 0.5) {
    ctx.arc(x, yy + r * 0.5, 9, 1.15 * Math.PI, 1.85 * Math.PI);
  } else {
    ctx.arc(x, yy + r * 0.1, 9, 0.18 * Math.PI, 0.82 * Math.PI);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * The count card: three rows, each a colour, a bar and a big number. o:
 * { x, y, w, h, counts, title, target, note, shown }
 */
export function drawCountCard(ctx, c, o) {
  const { x, y, w, h } = o;
  const wide = o.wide === true;
  const labelW = o.labelW ?? 128;
  const numSize = o.numSize ?? (wide ? 30 : 25);
  drawCard(ctx, c, x, y, w, h);
  if (o.title) pill(ctx, c, o.title, x + 12, y + 20, { bg: o.titleCol ?? c.accent, size: 15, align: 'left' });
  if (o.aside) {
    pill(ctx, c, o.aside, x + w - 12, y + 20, {
      bg: o.asideCol ?? c.labelMuted, size: 15, align: 'right',
      ...(o.asideP ?? {}), scale: o.asideScale ?? (o.asideP?.scale ?? 1),
    });
  }
  const rows = [
    { key: 'same', col: V_KEY[V_SAME], name: 'unchanged' },
    { key: 'holds', col: V_KEY[V_HOLDS], name: 'changed, works' },
    { key: 'broken', col: V_KEY[V_BROKEN], name: 'broken' },
  ];
  const counts = rows.map((r) => o.counts?.[r.key] ?? 0);
  const max = Math.max(1, ...counts);
  if (o.pending) {
    // the numbers only land once the whole thousand has been read
    if (wide) {
      rows.forEach((row, i) => pill(ctx, c, row.name, x + (i + 0.5) * (w / 3), y + 52, { bg: c.labelMuted, size: 14 }));
      return;
    }
  }
  if (o.hidden) {
    // the prediction beat: the shape of the answer, and no numbers in it
    const top0 = y + (o.top ?? 44);
    const gap0 = (h - 60) / 3;
    rows.forEach((row, i) => {
      const ry = top0 + i * gap0 + gap0 / 2;
      const barX = x + labelW;
      const barW = w - labelW - 96;
      ctx.save();
      ctx.beginPath();
      ctx.arc(barX - 12, ry, 7, 0, Math.PI * 2);
      ctx.fillStyle = c[row.col];
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(row.name, barX + 2, ry);
      ctx.save();
      ctx.strokeStyle = alpha(c.labelMuted, 0.85);
      ctx.lineWidth = 3;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(barX, ry + 16);
      ctx.lineTo(barX + barW, ry + 16);
      ctx.moveTo(x + w - 40, ry);
      ctx.lineTo(x + w - 14, ry);
      ctx.stroke();
      ctx.restore();
    });
    if (typeof o.hidden === 'string') {
      pill(ctx, c, o.hidden, x + w - 12, y + 20, { bg: c.warning, size: 15, align: 'right' });
    }
    return;
  }
  if (o.pending) {
    // nothing to show yet: the labels and their bars, and a reading chip
    const top0 = y + (o.top ?? 44);
    const gap0 = (h - 60) / 3;
    rows.forEach((row, i) => {
      const ry = top0 + i * gap0 + gap0 / 2;
      const barX = x + labelW;
      const barW = w - labelW - 96;
      ctx.save();
      ctx.beginPath();
      ctx.arc(barX - 12, ry, 7, 0, Math.PI * 2);
      ctx.fillStyle = c[row.col];
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(row.name, barX + 2, ry);
      rr(ctx, barX, ry + 12, barW, 7, 3.5);
      ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.6);
      ctx.fill();
      const n = counts[i];
      if (n > 0) {
        rr(ctx, barX, ry + 12, Math.max(6, barW * (n / max)), 7, 3.5);
        ctx.fillStyle = c[row.col];
        ctx.fill();
      }
    });
    if (o.aside) pill(ctx, c, o.aside, x + w - 12, y + 20, { bg: c.accent, size: 15, align: 'right' });
    return;
  }
  if (wide) {
    // three columns: a swatch, the name, the count, and its share of the run
    rows.forEach((row, i) => {
      const cx = x + (i + 0.5) * (w / 3);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx - 44, y + 52, 7, 0, Math.PI * 2);
      ctx.fillStyle = c[row.col];
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(row.name, cx - 30, y + 52);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, numSize, true);
      ctx.textAlign = 'center';
      ctx.fillText(String(counts[i]), cx, y + 88);
      const bw = (w / 3) - 44;
      const bx = cx - bw / 2;
      rr(ctx, bx, y + 112, bw, 9, 4.5);
      ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.6);
      ctx.fill();
      if (counts[i] > 0) {
        rr(ctx, bx, y + 112, Math.max(8, bw * (counts[i] / max)), 9, 4.5);
        ctx.fillStyle = c[row.col];
        ctx.fill();
      }
      if (o.target != null && row.key === 'broken') {
        const tx = bx + bw * Math.min(1, o.target / max);
        ctx.save();
        ctx.strokeStyle = c.warning;
        ctx.lineWidth = 3;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(tx, y + 104);
        ctx.lineTo(tx, y + 123);
        ctx.stroke();
        ctx.restore();
      }
    });
    return;
  }
  // three rows, for the narrow cards of the what-if
  const top = y + (o.top ?? 44);
  const gap = (h - 60) / 3;
  rows.forEach((row, i) => {
    const ry = top + i * gap + gap / 2;
    const n = counts[i];
    const barX = x + labelW;
    const barW = w - labelW - 96;
    ctx.save();
    ctx.beginPath();
    ctx.arc(barX - 12, ry, 7, 0, Math.PI * 2);
    ctx.fillStyle = c[row.col];
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(row.name, barX + 2, ry);
    rr(ctx, barX, ry + 12, barW, 7, 3.5);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.6);
    ctx.fill();
    if (n > 0) {
      rr(ctx, barX, ry + 12, Math.max(6, barW * (n / max)), 7, 3.5);
      ctx.fillStyle = c[row.col];
      ctx.fill();
    }
    if (o.target != null && row.key === 'broken') {
      const tx = barX + barW * Math.min(1, o.target / max);
      ctx.save();
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(tx, ry + 6);
      ctx.lineTo(tx, ry + 24);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, numSize, true);
    ctx.textAlign = 'right';
    ctx.fillText(String(n), x + w - 14, ry + 4);
  });
}

/**
 * The tape card: one slip, magnified - the letters, the two codons and the two
 * beads they name. o: { x, y, w, h, code, t, tCase }
 */
export function drawTapeCase(ctx, c, o) {
  const { x, y, w, h } = o;
  const tCase = o.tCase ?? CASE;
  const strict = o.code === 'strict';
  const cy = y + 46;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, 'one typo', x + 14, y + 16, { bg: c.warning, size: 15, align: 'left' });
  if (o.extra) pill(ctx, c, o.extra, x + w - 14, y + 16, { bg: c.s1, size: 15, align: 'right' });
  // the message, with the mistyped letter picked out
  drawLetters(ctx, c, {
    x: x + 16, y: y + 32, letters: [tCase.codon[0], tCase.codon[1], tCase.codon[2]],
    mark: tCase.pos, w: 24, h: 28, gap: 4, size: 16,
  });
  pill(ctx, c, `${['1st', '2nd', '3rd'][tCase.pos]} letter`, x + 14, y + h - 13, { bg: c.labelMuted, size: 14, align: 'left' });
  // the two readings. Fixed anchors rather than a measured chain, so the two
  // codons, the beads they name and the verdict can never crowd each other.
  const arrow = (ax, ay) => {
    ctx.save();
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(ax - 8, ay);
    ctx.lineTo(ax + 6, ay);
    ctx.moveTo(ax, ay - 5);
    ctx.lineTo(ax + 6, ay);
    ctx.lineTo(ax, ay + 5);
    ctx.stroke();
    ctx.restore();
  };
  pill(ctx, c, tCase.codon, x + 165, cy, { bg: mix(c.bgSurface, c.label, 0.8), size: 15, display: true });
  arrow(x + 210, cy);
  pill(ctx, c, tCase.next, x + 255, cy, { bg: c.warning, size: 15, display: true });
  if (strict) {
    drawNovelBead(ctx, c, x + 320, cy, 15);
    drawNovelBead(ctx, c, x + 380, cy, 15);
  } else {
    drawBead(ctx, c, tCase.before, x + 320, cy, 15);
    drawBead(ctx, c, tCase.after, x + 380, cy, 15);
  }
  arrow(x + 420, cy);
  const v = caseVerdict(strict ? 'strict' : 'real');
  return pill(ctx, c, v.text, x + 480, cy, { bg: c[v.col], size: 15 });
}

/**
 * The wall chart of one block of sixteen codons, with the neighbourhood of the
 * focus codon tinted by what a change there does: green where the bead would be
 * the same, amber where it would be a bead of the same personality, red where
 * it would be unlike. The selected position's own ring is picked out, so the
 * learner can walk the three positions round the table.
 * o: { x, y, w, h, first, code, focus, pos }
 */
export function drawChartPanel(ctx, c, o) {
  const { x, y, w, h, first, code } = o;
  const strict = code === 'strict';
  const focus = o.focus ?? `${first}UA`;
  const pos = o.pos ?? 2;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, o.title ?? (strict ? '61 beads, one codon each' : 'the real table'), x + 12, y + 20, {
    bg: strict ? c.s5 : c.accent, size: 15, align: 'left',
  });
  const cw = 60;
  const chh = 38;
  const x0 = x + 30;
  const y0 = y + 46;
  const rows = blockOf(first);
  const heads = BLOCK_HEADS.filter((two) => two[0] === first);
  const fRow = heads.indexOf(focus.slice(0, 2));
  const fCol = BASES.indexOf(focus[2]);
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    // the row head: the first two bases, the block's own labels
    rr(ctx, x0 - 6, y0 + r * (chh + 4), 30, chh, 7);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.35);
    ctx.fill();
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = baseCol(c, row.two[i]);
      ctx.font = font(c, 800, 15, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(row.two[i], x0 - 6 + 8 + i * 12, y0 + r * (chh + 4) + chh / 2);
    }
    row.cells.forEach((cell, i) => {
      const cx = x0 + 30 + i * (cw + 4);
      const cy = y0 + r * (chh + 4);
      const isFocus = cell.codon === focus;
      const sameRow = r === fRow;
      const sameCol = i === fCol;
      const near = !isFocus && (sameRow || sameCol);
      const kind = near ? kindOf(focus, cell.codon) : K_SAME;
      const tint = strict || !near ? null
        : kind === K_SAME ? c.good
          : kind === K_LIKE ? c.warning
            : kind === K_STOP ? c.labelMuted : c.bad;
      // which position a change to reach this cell makes
      const at = sameRow ? 2 : sameCol ? 1 : 0;
      const on = near && at === pos;
      rr(ctx, cx, cy + 3, cw, chh, 9);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, cx, cy, cw, chh, 9);
      ctx.fillStyle = isFocus ? mix(c.bgSurface, c.accent, 0.32)
        : tint ? mix(c.bgSurface, tint, on ? 0.34 : 0.18)
          : mix(c.bgSurface, c.raised, 0.7);
      ctx.fill();
      ctx.strokeStyle = isFocus ? c.accent : on ? c.label : tint ? alpha(tint, 0.9) : alpha(c.stroke, 0.8);
      ctx.lineWidth = isFocus || on ? 4 : 2;
      ctx.stroke();
      for (let k = 0; k < 3; k++) {
        ctx.fillStyle = baseCol(c, cell.codon[k]);
        ctx.font = font(c, 800, 14, true);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cell.codon[k], cx + 8 + k * 9, cy + chh / 2);
      }
      // r 12 or more: a 14px letter has to sit inside the bead's cushion
      if (strict || !cell.bead) drawNovelBead(ctx, c, cx + 46, cy + chh / 2, 12);
      else chainBead(ctx, c, cell.bead, cx + 46, cy + chh / 2, 12, {});
    });
  }
  return { x0, y0, cw, chh };
}

/** What changing `from` into `to` does: the same bead, a like one, or unlike. */
export function kindOf(from, to) {
  const bead = beadOfCodon(from);
  if (!bead) return K_STOP;
  if (isStopCodon(to)) return K_STOP;
  const next = beadOfCodon(to);
  if (next === bead) return K_SAME;
  return clsOf(next) === clsOf(bead) ? K_LIKE : K_UNLIKE;
}

/** The three positions of one cell, as the positions of its eight neighbours. */
export function neighbourhood(codon) {
  const out = [[], [], []];
  for (const nb of codonNeighbours(codon)) out[nb.pos].push(nb.codon);
  return out;
}
