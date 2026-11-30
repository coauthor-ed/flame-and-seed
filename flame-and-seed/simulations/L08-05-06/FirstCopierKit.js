/**
 * FirstCopierKit - the shared bench for L08-05-06 "The RNA world", the two
 * scenes that build the first copier. Not a scene: no class here extends
 * StoryScene, and nothing in here is exported as a scene.
 *
 * Borrowed rather than redrawn, because the learner already owns these props
 * (S10.4): the RNA strand, the four letter tiles, the sugar-phosphate backbone,
 * the dotted hydrogen bonds and the IV.7 L03 hairpin all come from
 * L04-07-03/HairpinKit. The pool, the folding copier glyph and the population
 * run are new, because no earlier lesson has a warm prebiotic pool.
 *
 * The picture on the board:
 *   POOL      a wide tank of warm water on the bench, the only place anything
 *             happens. Drawn flat: a cushion under the tank, a water fill, one
 *             lighter surface line, and a slow shimmer of light on the water.
 *   PAIRING   a short strand, its antiparallel partner, and the copy the
 *             partner templates. Three rows of letter tiles, the bonds dotted.
 *   FOLD      the IV.7 L03 hairpin, folding from a straight strand (phi = PI/2)
 *             to the closed fold (phi = 0), with its pocket marked at the loop.
 *   TEST      the same comparison the slide asks for: a flat strand and the
 *             folded hairpin, side by side, taking nucleotides from the same
 *             pool over the same six seconds.
 *   POPULATION  54 copier glyphs in the pool, coloured by fold, and a stacked
 *             share bar. The run is a thousand rounds in nine seconds.
 *
 * Numbers (the scene's own; the batch log carries them):
 *   the pool is 60 C, and the Lens card says it is drawn a hundred million
 *     times bigger than life;
 *   the paired strand is six letters, built by the learner from the loose
 *     nucleotides; the partner is its exact antiparallel complement, and the
 *     copy the partner templates reads the same as the original, letter for
 *     letter, because a copy of a complement is the thing you started with;
 *   pairing takes 0.55 s a letter, and the templated copy 0.35 s a letter, so
 *     both runs are watchable and neither is a flicker;
 *   the fold test runs 6 s: a flat strand takes 1 nucleotide in that time and
 *     the folded hairpin takes 6, so the chip reads "6x faster";
 *   the population is 1000 rounds in 9 s (about 110 rounds a second), started
 *     from one founder fold, "plain". Copying errors are off at the start: a
 *     perfect copier makes identical copies, so nothing varies and nothing can
 *     be selected, and the thousand rounds end with the pool exactly as it
 *     began. Turning errors on is what makes the run mean anything.
 *
 * The five folds the pool knows. Selection acts on the copies a fold makes
 * that come out RIGHT, so a fast sloppy fold and a slow sure one are judged on
 * the same number:
 *   fold      rate (copies a round)   accuracy     weight = rate x (1 - error)
 *   quick     1.40                    0.98         1.3985   <- the winner
 *   wild      1.30                    0.80         1.2982
 *   plain     1.00                    0.95         0.9989   <- the founder
 *   careful   0.75                    0.99         0.7492
 *   slow      0.50                    1.00         0.4995
 * "wild" is the fastest thing in the pool and it still loses, because a fold
 * that is wrong often is not often right.
 *
 * Copying errors. err(fold) = ERR_MU x (1.5 - accuracy), so a sloppy fold
 * errs more and nobody is perfect: about 1 copy in 900 for the founder. A
 * real polymerase is nearer 1 in 10 000, so the pool's error rate is an
 * order-of-magnitude magnification, and the chip now carries both numbers so
 * a learner is never left holding 1 in 900 as a fact about copying. It is
 * also the only source of new folds, which is the whole point of the beat.
 *
 * Selection is run as the deterministic share recursion
 * (sh_i' = sh_i w_i^S, renormalised) rather than as a random sample of
 * parents, so a lucky founder cannot decide the result (S12.5). S = SEL_S is
 * the model's own dial and its only job is pacing: it is what makes the
 * takeover take most of the nine seconds instead of a blink. Checked at
 * S = 0.02 the run reads plain 90% at round 100, quick 29% at 400, quick 50%
 * at 600 and quick 69% at 1000, with wild second on 22%: the same winner for
 * every learner, by a factor of three.
 */
import {
  W, H, rr, ellipse, pill, popAt, leader, font, stadium,
  mix, alpha, darken, lighten, mulberry32, outBack, drawCard, drawWall, drawShelf,
} from '../shared/StoryKit.js';
import {
  COMP, BASE_KEY, SHORT, shortLayout, drawStrand, drawBase, drawBonds, pillWidth,
} from '../L04-07-03/HairpinKit.js';

export { COMP, BASE_KEY, SHORT, shortLayout, drawStrand, drawBase, drawBonds };

// -- The numbers ------------------------------------------------------------------

export const POOL_TEMP = 60;                  // degrees C, the warm pool
export const POOL_C = 'a warm pool, 60 \u00b0C';
export const POOL_LENS = 'the pool: 100 million\u00d7 bigger';
export const LEN = 6;                         // letters in the paired strand
export const PITCH = 48;
export const BASE_R = 17;
export const PAIR_S = 0.55;                   // seconds a partner letter takes
export const COPY_S = 0.35;                   // seconds a copied letter takes
export const FOLD_S = 1.6;                    // seconds to fold the hairpin
export const TEST_S = 6;                      // the length of the fold test
export const FLAT_JOINS = 1;                  // what the flat strand manages
export const FOLD_JOINS = 6;                  // what the fold manages in the same time
export const POP_GLYPHS = 54;
export const ROUNDS = 1000;
export const RUN_S = 9;
export const ERR_MU = 0.002;                  // error rate at zero accuracy
export const SEL_S = 0.02;                    // selection strength per round
export const FOUND = 'plain';                 // the fold the pool starts with
export const ERR_CHIP = 'errors: 1 in 900; a real replicase, 1 in 10 000';
export const POOL_SEED = 60517;

export function rnaCol(c, letter) { return c[BASE_KEY[letter]] ?? c.s1; }

/**
 * The exact antiparallel complement, drawn left to right under its template.
 * The rows are stacked vertically with a bond at every slot, so the letter
 * under a base has to be its complement: reversing the strand as well would
 * put the right letters in the wrong places and claim five hydrogen bonds
 * that do not exist. A copy of this is the thing you started with.
 */
export function partnerOf(seq) {
  return seq.split('').map((b) => COMP[b] || 'A').join('');
}

/** A copy of a partner is the thing you started with: letter for letter. */
export function copyOf(seq) {
  return partnerOf(partnerOf(seq));
}

export function count(n) {
  return String(Math.max(0, Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// -- Where everything sits, in the 680 x 520 design space -------------------------

export const LAY = {
  pool: { x: 20, y: 56, w: 452, h: 414 },
  cardA: { x: 486, y: 56, w: 174, h: 208 },
  cardB: { x: 486, y: 276, w: 174, h: 194 },
  rowY: [140, 252, 364],
  x0: 126,
  benchY: 474,
  bar: { x: 44, y: 408, w: 404, h: 20 },
  glyph: { x0: 62, y0: 106, dx: 44, dy: 46, cols: 9, r: 12 },
};

export function slotX(i) { return LAY.x0 + i * LAY.pitch; }

/** A straight row of letter tiles: the backbone runs through the tile centres. */
export function rowLayout(xs, y) {
  return { pts: xs.map((x) => ({ x, y, bx: x, by: y })), pairs: [] };
}

/** A dotted-bond layout for two rows of tiles, the lower one antiparallel. */
export function bondLayout(xs, yTop, yBot) {
  const pts = [];
  for (const x of xs) pts.push({ bx: x, by: yTop });
  for (const x of xs) pts.push({ bx: x, by: yBot });
  const pairs = [];
  for (let i = 0; i < xs.length; i++) pairs.push([i, 2 * xs.length - 1 - i]);
  return { pts, pairs };
}

/**
 * The bag of loose nucleotides in the pool. A fixed spell, so every learner
 * builds out of the same letters; the learner picks the order, and the partner
 * and the copy follow from it. All four letters are here many times over.
 */
export const BAG = 'AUGCGAUCGCUAUGCAUG';
export const FREE_N = BAG.length;
export const FREE_R = 13;

/**
 * The keep-out places on beat 1: the three strand rows with their row names and
 * their 5'/3' marks, so no loose nucleotide ever drifts on top of a letter.
 */
const BUSY_X = [66, 126, 424];
const BUSY_ROWS = [152, 262, 372];
const FREE_PTS = (() => {
  const rnd = mulberry32(POOL_SEED);
  const pts = [];
  const far = (x, y) => {
    for (const ry of BUSY_ROWS) {
      if (Math.abs(y - ry) >= 36) continue;
      for (const bx of BUSY_X) if (Math.abs(x - bx) < 36) return false;
      for (let i = 0; i < LEN; i++) if (Math.abs(x - (156 + i * 44)) < 30) return false;
    }
    return true;
  };
  let guard = 0;
  while (pts.length < FREE_N && guard++ < 8000) {
    const x = LAY.pool.x + 30 + rnd() * (LAY.pool.w - 60);
    const y = LAY.pool.y + 80 + rnd() * (LAY.pool.h - 116);
    if (!far(x, y)) continue;
    if (pts.some((p) => Math.hypot(p.x - x, p.y - y) < 38)) continue;
    pts.push({ x, y });
  }
  return pts;
})();

export function freePt(i) { return FREE_PTS[i % FREE_PTS.length]; }
export function freeLetter(i) { return BAG[i % BAG.length]; }

/** Where loose nucleotide i drifts, given the scene clock. */
export function freeAt(i, t) {
  const q = freePt(i);
  return {
    x: q.x + 8 * Math.sin(t * 0.7 + i * 1.7),
    y: q.y + 7 * Math.cos(t * 0.6 + i * 2.3),
  };
}

/** The loose nucleotide nearest a tap, or -1. Design coordinates. */
export function freeHit(p) {
  let best = -1, bd = 32 * 32;
  for (let i = 0; i < FREE_N; i++) {
    const q = freePt(i);
    const d = (p.x - q.x) ** 2 + (p.y - q.y) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

// -- The pool ---------------------------------------------------------------------

/**
 * The warm pool: a tank on the bench, filled to a water line, with a slow
 * shimmer of light on the surface. Flat fills only, one cushion and one
 * highlight, so it reads in both themes.
 */
export function drawPool(ctx, c, t, o = {}) {
  const b = LAY.pool;
  const level = b.y + 32;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, b.x, b.y + 6, b.w, b.h, 22);
  ctx.fillStyle = darken(c.bgSurface, 0.45);
  ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, 22);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.34);
  ctx.fill();
  ctx.save();
  rr(ctx, b.x + 7, b.y + 7, b.w - 14, b.h - 14, 17);
  ctx.clip();
  // the water, one flat tone
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.34);
  ctx.fillRect(b.x + 7, level, b.w - 14, b.y + b.h - level);
  // the surface: a bright meniscus and a lighter band just under it
  ctx.fillStyle = mix(c.water, c.label, 0.2);
  ctx.fillRect(b.x + 7, level, b.w - 14, 18);
  stadium(ctx, b.x + 7, level - 2, b.w - 14, 5);
  ctx.fillStyle = lighten(c.water, 0.5);
  ctx.fill();
  // glints sliding along the surface
  ctx.fillStyle = alpha(lighten(c.water, 0.62), 0.55);
  for (let i = 0; i < 5; i++) {
    const u = (t * 0.09 + i / 5) % 1;
    ellipse(ctx, b.x + 30 + u * (b.w - 110), level + 9 + 4 * Math.sin(t * 1.3 + i), 27, 4);
    ctx.fill();
  }
  // fine motes suspended in the water, drifting up
  ctx.fillStyle = alpha(lighten(c.water, 0.45), 0.5);
  for (let i = 0; i < 22; i++) {
    const ph = i * 2.399;
    const u = (t * 0.035 + i * 0.11) % 1;
    const mx = b.x + 24 + ((i * 97) % (b.w - 48)) + 6 * Math.sin(ph + t * 0.4);
    const my = b.y + b.h - 14 - u * (b.h - 62);
    ctx.beginPath();
    ctx.arc(mx, my, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // the tank's own highlight along the top rim
  rr(ctx, b.x + 14, b.y + 8, b.w - 28, 8, 4);
  ctx.fillStyle = alpha(lighten(c.stroke, 0.5), 0.55);
  ctx.fill();
  ctx.restore();
}

/** The temperature tag that sits on the pool's rim. */
export function drawPoolTag(ctx, c) {
  const b = LAY.pool;
  pill(ctx, c, POOL_C, b.x + b.w / 2, b.y + 16, { bg: c.warning, size: 15 });
}

// -- Letter rows ------------------------------------------------------------------

/**
 * One strand row: backbone, then the letter tiles on it, the bonds already
 * drawn by the caller so they sit under the tiles. `n` limits the row to the
 * letters made so far, so a half-built strand's backbone stops where it stops.
 */
export function drawRow(ctx, c, seq, xs, y, o = {}) {
  const n = o.n ?? seq.length;
  if (n <= 0) return;
  const cut = xs.slice(0, n);
  drawStrand(ctx, c, rowLayout(cut, y), {
    seq, r: o.r ?? BASE_R, bonds: false, w: o.w ?? 7, col: o.col,
  });
}

/** The loose nucleotides drifting in the water, with the ones in use gone. */
export function drawLoose(ctx, c, t, used) {
  for (let i = 0; i < FREE_N; i++) {
    if (used && used.has(i)) continue;
    const q = freeAt(i, t);
    drawBase(ctx, c, freeLetter(i), q.x, q.y, FREE_R, { alpha: 0.92 });
  }
}

/**
 * The three rows of the pairing beat, with the bonds between them. The top
 * row is the strand the learner built, the middle one its antiparallel
 * partner, and the bottom one the copy that partner templates, which reads
 * the same as the top row.
 */
export function drawPairs(ctx, c, o) {
  const xs = Array.from({ length: LEN }, (_, i) => slotX(i));
  const { seq, made, copied, t } = o;
  const [yA, yB, yC] = LAY.rowY;
  if (made > 0) drawBonds(ctx, c, bondLayout(xs, yA, yB), { col: alpha(c.glass, 0.8) });
  if (copied > 0) drawBonds(ctx, c, bondLayout(xs, yB, yC), { col: alpha(c.glass, 0.55) });
  drawRow(ctx, c, copyOf(seq), xs, yC, { n: copied });
  drawRow(ctx, c, partnerOf(seq), xs, yB, { n: made });
  drawRow(ctx, c, seq, xs, yA, { n: seq.length });
  // the newest letter on each growing row gets a ring, so the run is readable
  const ring = (n, y, col) => {
    if (n <= 0) return;
    const x = slotX(n - 1);
    ctx.beginPath();
    ctx.arc(x, y, BASE_R + 7 + 2 * Math.sin(t * 6), 0, Math.PI * 2);
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.stroke();
  };
  ring(made, yB, c.accent);
  ring(copied, yC, c.good);
}

// -- The fold ---------------------------------------------------------------------

/** IV.7 L03's own hairpin, moved and scaled into the pool. */
export function hairpinAt(cx, cy, phi, k = 1) {
  const lay = shortLayout(phi);
  return {
    pts: lay.pts.map((p) => ({
      ...p,
      x: cx + (p.x - 340) * k,
      y: cy + (p.y - 296) * k,
      bx: cx + (p.bx - 340) * k,
      by: cy + (p.by - 296) * k,
    })),
    pairs: lay.pairs,
  };
}

/**
 * The hairpin, with its pocket called out: a dashed ring round the loop, and
 * the ring's place returned so the chip can sit beside the fold on a leader
 * rather than on top of it.
 */
export function drawFold(ctx, c, t, o = {}) {
  const k = o.k ?? 1;
  const lay = hairpinAt(o.cx, o.cy, o.phi, k);
  const r = 13 * k;
  // plain: the backbone and the bonds only, for a fold drawn too small to
  // letter. The letters would be illegible at that size, so they are left off.
  drawStrand(ctx, c, lay, {
    seq: o.plain ? '' : SHORT.seq, r, bondCol: alpha(c.glass, 0.9), w: 5 * k,
  });
  if (!o.pocket) return null;
  const p = lay.pts[5];                            // the first loop letter
  const rad = r + 12;
  ctx.save();
  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.bx, p.by, rad + 2 * Math.sin(t * 4), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  return { x: p.bx, y: p.by, r: rad };
}

/** The two test panels of the fold beat: a flat strand, and the fold. */
export const TEST_BOX = [
  { id: 'flat', x: 40, w: 192, label: 'flat' },
  { id: 'fold', x: 260, w: 192, label: 'folded' },
];
export const TEST_Y = 210;
export const TEST_H = 190;
export const TEST_STRAND_Y = 268;
export const TEST_DIGITS = 8;

/** A straight row of `TEST_DIGITS` small letters inside a test panel. */
export function testXs(box) {
  const pitch = 21;
  const x0 = box.x + (box.w - (TEST_DIGITS - 1) * pitch) / 2;
  return Array.from({ length: TEST_DIGITS }, (_, i) => x0 + i * pitch);
}

/** A little folding-copier glyph: the shape a fold makes, with a face. */
export function drawCopier(ctx, c, x, y, col, o = {}) {
  const r = o.r ?? 12;
  const t = o.t ?? 0;
  const face = o.face ?? 'plain';
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // the fold: two short arms joined by a round loop
  ctx.beginPath();
  ctx.moveTo(x - r * 0.75, y + r * 0.62);
  ctx.lineTo(x - r * 0.75, y - r * 0.18);
  ctx.arc(x, y - r * 0.18, r * 0.75, Math.PI, 0, true);
  ctx.lineTo(x + r * 0.75, y + r * 0.62);
  ctx.strokeStyle = darken(col, 0.45);
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.stroke();
  // the pocket at the loop
  ctx.beginPath();
  ctx.arc(x, y - r * 0.18, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  if (o.face) {
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.28, y + r * 0.2, r * 0.14, r * 0.17);
      ctx.fillStyle = c.bgDeep;
      ctx.fill();
    }
    ctx.beginPath();
    if (face === 'happy') ctx.arc(x, y + r * 0.42, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
    else { ctx.moveTo(x - r * 0.18, y + r * 0.5); ctx.lineTo(x + r * 0.18, y + r * 0.5); }
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

// -- The five folds and the population run ----------------------------------------

export const FOLDS = [
  { id: 'quick', name: 'quick', rate: 1.40, acc: 0.98, key: 's1' },
  { id: 'wild', name: 'wild', rate: 1.30, acc: 0.80, key: 's6' },
  { id: 'plain', name: 'plain', rate: 1.00, acc: 0.95, key: 's2' },
  { id: 'careful', name: 'careful', rate: 0.75, acc: 0.99, key: 's3' },
  { id: 'slow', name: 'slow', rate: 0.50, acc: 1.00, key: 's5' },
];
export const FOLD_BY_ID = Object.fromEntries(FOLDS.map((f) => [f.id, f]));
export const FOLD_I = Object.fromEntries(FOLDS.map((f, i) => [f.id, i]));
export const N_FOLDS = FOLDS.length;

/** How often a copy of this fold comes out wrong. */
export function errOf(f) { return ERR_MU * (1.5 - f.acc); }

/** What selection acts on: the copies a round that come out right. */
export function weight(f) { return f.rate * (1 - errOf(f)); }
export function weightOf(id) { return weight(FOLD_BY_ID[id]); }

export function foldCol(c, id) { return c[FOLD_BY_ID[id].key]; }

/**
 * The population run. One founder, a thousand rounds, and the shares it
 * settles on. Selection is the deterministic share recursion, so the winner is
 * the same for every learner and no founder can win by luck; errors are the
 * only source of new folds, so with errors off nothing varies at all.
 */
export class Copiers {
  constructor() { this.reset(); }

  reset() {
    this.sh = new Array(N_FOLDS).fill(0);
    this.sh[FOLD_I[FOUND]] = 1;
    this.errors = false;
    this.running = false;
    this.round = 0;
    this.copies = 0;
    this.rnd = mulberry32(POOL_SEED);
    this._acc = 0;
    this.keys = Array.from({ length: POP_GLYPHS }, (_, i) => (i + 0.5) / POP_GLYPHS);
    for (let i = this.keys.length - 1; i > 0; i--) {
      const j = Math.floor(this.rnd() * (i + 1));
      [this.keys[i], this.keys[j]] = [this.keys[j], this.keys[i]];
    }
    this.slots = new Array(POP_GLYPHS).fill(FOUND);
    this.done = false;
  }

  /** One round of selection, then one round of copying errors on the result. */
  tick() {
    if (this.round >= ROUNDS) return;
    const sh = this.sh;
    let tot = 0;
    const w = sh.map((s, i) => s * Math.pow(weight(FOLDS[i]), SEL_S));
    for (const v of w) tot += v;
    if (tot <= 0) return;
    const next = w.map((v) => v / tot);
    let missed = 0;
    const m = next.slice();
    for (let i = 0; i < N_FOLDS; i++) {
      const e = this.errors ? errOf(FOLDS[i]) : 0;
      m[i] = next[i] * (1 - e);
      missed += next[i] * e;
    }
    if (missed > 0) for (let j = 0; j < N_FOLDS; j++) m[j] += missed / (N_FOLDS - 1);
    let sum = 0;
    for (const v of m) sum += v;
    this.sh = sum > 0 ? m.map((v) => v / sum) : next;
    // what the pool actually made this round: every member, at its own rate
    for (let i = 0; i < N_FOLDS; i++) this.copies += next[i] * POP_GLYPHS * FOLDS[i].rate;
    this.round++;
    this.recolour();
    if (this.round >= ROUNDS) { this.running = false; this.done = true; }
  }

  /**
   * The drawn pool really shows the shares it has: every glyph slot carries a
   * fixed shuffled key, and the fold it holds is whichever band of the
   * cumulative shares that key falls in. The keys never move, so the pool
   * re-sorts smoothly as the shares move instead of jumping.
   */
  recolour() {
    const keys = this.keys;
    for (let j = 0; j < keys.length; j++) {
      // the keys are shuffled, so each one is walked from the start of the
      // cumulative shares: sharing out the slots is a fair sample, not a sort
      let acc = 0, k = N_FOLDS - 1;
      for (let m = 0; m < N_FOLDS - 1; m++) {
        acc += this.sh[m];
        if (keys[j] < acc) { k = m; break; }
      }
      this.slots[j] = FOLDS[k].id;
    }
  }

  start() { if (this.round < ROUNDS) { this.running = true; this.done = false; } }

  /** The leader, and how far ahead it is. */
  leader() {
    let bi = 0;
    for (let i = 1; i < N_FOLDS; i++) if (this.sh[i] > this.sh[bi]) bi = i;
    return { id: FOLDS[bi].id, share: this.sh[bi], i: bi };
  }

  /** How many folds are in the pool at all (more than a fiftieth of a percent). */
  variation() {
    return this.sh.filter((v) => v > 0.02).length;
  }

  step(d) {
    if (!this.running) return;
    this._acc = (this._acc ?? 0) + d * (ROUNDS / RUN_S);
    let n = Math.floor(this._acc);
    if (n <= 0) return;
    this._acc -= n;
    while (n-- > 0 && this.running) this.tick();
  }
}

/** The share bar: one stacked bar, segments in pool order, leader outlined. */
export function drawShareBar(ctx, c, sh, o = {}) {
  const b = LAY.bar;
  rr(ctx, b.x, b.y + 4, b.w, b.h, b.h / 2);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, b.h / 2);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.3);
  ctx.fill();
  let x = b.x;
  for (let i = 0; i < N_FOLDS; i++) {
    const w = sh[i] * b.w;
    if (w < 0.6) continue;
    const col = foldCol(c, FOLDS[i].id);
    ctx.save();
    ctx.beginPath();
    rr(ctx, b.x, b.y, b.w, b.h, b.h / 2);
    ctx.clip();
    rr(ctx, x, b.y, Math.max(w, 1), b.h, 3);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.restore();
    x += w;
  }
  if (o.leader != null) {
    const lx = b.x + sh.slice(0, o.leader).reduce((a, v) => a + v, 0) * b.w;
    if (lx > b.x + 2) {
      rr(ctx, lx - 2, b.y - 4, 4, b.h + 8, 2);
      ctx.fillStyle = c.label;
      ctx.fill();
    }
  }
}

// -- The reading cards --------------------------------------------------------------

/** The three numbers the stub asks for: copies made, variation, winners. */
export function drawReadout(ctx, c, o) {
  const b = LAY.cardA;
  drawCard(ctx, c, b.x, b.y, b.w, b.h);
  pill(ctx, c, 'the pool', b.x + 16, b.y + 22, { bg: c.accent, size: 15, align: 'left' });
  const rows = [
    ['copies made', o.copies],
    ['variation', o.variation],
    ['winner', o.winner],
  ];
  rows.forEach((r, i) => {
    const y = b.y + 62 + i * 50;
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r[0], b.x + 16, y - 14);
    const big = typeof r[1] === 'number';
    ctx.fillStyle = big ? c.good : c.label;
    ctx.font = font(c, 800, big ? 20 : 16, big);
    ctx.fillText(String(r[1]), b.x + 16, y + 10);
  });
}

/** The second card: a short list of steps, ticked as they are done. */
export function drawSteps(ctx, c, title, steps) {
  const b = LAY.cardB;
  drawCard(ctx, c, b.x, b.y, b.w, b.h);
  pill(ctx, c, title, b.x + 16, b.y + 22, { bg: c.s3, size: 15, align: 'left' });
  steps.forEach((s, i) => {
    const y = b.y + 62 + i * 40;
    const col = s.done ? c.good : (s.now ? c.accent : c.labelMuted);
    ctx.beginPath();
    ctx.arc(b.x + 22, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = s.done ? mix(c.bgSurface, c.good, 0.25) : c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    if (s.done) {
      ctx.beginPath();
      ctx.moveTo(b.x + 18, y);
      ctx.lineTo(b.x + 21, y + 3.5);
      ctx.lineTo(b.x + 26, y - 3.5);
      ctx.strokeStyle = c.bgDeep;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.fillStyle = s.now ? c.accent : c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.text, b.x + 40, y);
  });
}

/** The population's own card: every fold and its share, leader ticked. */
export function drawFoldTable(ctx, c, sh, leaderId) {
  const b = LAY.cardB;
  drawCard(ctx, c, b.x, b.y, b.w, b.h);
  pill(ctx, c, 'the pool, by fold', b.x + 16, b.y + 22, { bg: c.s3, size: 15, align: 'left' });
  const rows = FOLDS.map((f) => ({ f, v: sh[FOLD_I[f.id]] }))
    .sort((a, z) => z.v - a.v);
  rows.forEach((r, i) => {
    const y = b.y + 58 + i * 28;
    const lead = r.f.id === leaderId;
    if (lead) {
      rr(ctx, b.x + 10, y - 13, b.w - 20, 26, 8);
      ctx.fillStyle = mix(c.bgSurface, c.good, 0.22);
      ctx.fill();
    }
    drawCopier(ctx, c, b.x + 24, y, foldCol(c, r.f.id), { r: 9, face: lead ? 'happy' : 'flat' });
    ctx.fillStyle = lead ? c.good : c.label;
    ctx.font = font(c, lead ? 800 : 700, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.f.name, b.x + 40, y);
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(r.v * 100)}%`, b.x + b.w - 14, y);
  });
}

// -- The explain scene's own bits -----------------------------------------------------
// The summary slide (s03) is comparison cards, a hypothesis ladder, an evidence
// board and a verdict. That is a DomSimulation (S5), so its constants and its
// marks live here beside the model they describe, and the scene only lays them
// out. Colours are var(--sim-*) tokens; the marks are SVG so no font glyph is
// asked for.

/** A tick or a cross, drawn as strokes in whatever colour the CSS gives it. */
export const TICK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true">'
  + '<path d="M5 12.5 L10 18 L19 6" fill="none" stroke="currentColor" stroke-width="4" '
  + 'stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const CROSS_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true">'
  + '<path d="M6.5 6.5 L17.5 17.5 M17.5 6.5 L6.5 17.5" fill="none" stroke="currentColor" '
  + 'stroke-width="4" stroke-linecap="round"/></svg>';

const RAIL = (d) => '<path d="' + d + '" fill="none" stroke="var(--sim-series-1)" stroke-width="3.5" stroke-linecap="round"/>';
const RUNG = (y) => '<path d="M10 ' + y + ' L30 ' + y + '" fill="none" stroke="var(--sim-series-4)" stroke-width="3" stroke-linecap="round"/>';

/** DNA as the lesson draws it: a tape, two rails and its rungs. */
export const DNA_GLYPH = '<svg viewBox="0 0 40 56" aria-hidden="true">'
  + RAIL('M10 4 C 26 14, 26 26, 10 36 S 26 48, 10 54')
  + RAIL('M30 4 C 14 14, 14 26, 30 36 S 14 48, 30 54')
  + RUNG(9) + RUNG(20) + RUNG(32) + RUNG(43) + '</svg>';

/** A protein as a folded chain of beads, the shape a machine takes. */
export const PROTEIN_GLYPH = '<svg viewBox="0 0 40 56" aria-hidden="true">'
  + '<path d="M8 44 L16 32 L12 18 L26 10 L33 24" fill="none" stroke="var(--sim-series-5)" '
  + 'stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
  + [[8, 44], [16, 32], [12, 18], [26, 10], [33, 24]].map(([x, y]) =>
    '<circle cx="' + x + '" cy="' + y + '" r="6" fill="var(--sim-series-5)"/>'
    + '<circle cx="' + (x - 1.6) + '" cy="' + (y - 1.8) + '" r="2" fill="var(--sim-bg-deep)" opacity="0.35"/>'
  ).join('') + '</svg>';

/** RNA as the lesson draws it: one strand, folded back on itself, with a pocket. */
export const RNA_GLYPH = '<svg viewBox="0 0 40 56" aria-hidden="true">'
  + '<path d="M9 50 L9 26 A 11 11 0 0 1 31 26 L31 50" fill="none" stroke="var(--sim-series-2)" '
  + 'stroke-width="4" stroke-linecap="round"/>'
  + [[9, 46], [9, 36], [9, 26], [20, 15], [31, 26], [31, 36], [31, 46]].map(([x, y]) =>
    '<rect x="' + (x - 3.4) + '" y="' + (y - 3.4) + '" width="6.8" height="6.8" rx="2" fill="var(--sim-series-2)"/>'
  ).join('') + '</svg>';

/** The three things s03 sets side by side, and the only two jobs it names. */
export const KINDS = [
  {
    id: 'dna', name: 'DNA', tag: 'a tape', glyph: DNA_GLYPH, tone: 'one',
    jobs: { message: true, tool: false }, last: 'cannot start alone',
  },
  {
    id: 'protein', name: 'protein', tag: 'a machine', glyph: PROTEIN_GLYPH, tone: 'two',
    jobs: { message: false, tool: true }, last: 'cannot start alone',
  },
  {
    id: 'rna', name: 'RNA', tag: 'a little of both', glyph: RNA_GLYPH, tone: 'three',
    jobs: { message: true, tool: true }, last: 'the ribosome is RNA',
  },
];
export const JOBS = [
  { id: 'message', name: 'carries a message' },
  { id: 'tool', name: 'folds into a tool' },
];

/** The hypothesis, as the six things s03 says had to happen, in order. */
export const STEPS = [
  'warm water, no wall',
  'RNA strands',
  'folded into copiers',
  'copies, with errors',
  'variation',
  'the quick, sure ones grow',
];
export const STEP_POOL = 40;

/**
 * The pool strip's two states. With errors off every member is the founder and
 * nothing can change; with errors on the strip settles on the same shares the
 * observe scene's thousand rounds reach, so the two scenes agree.
 */
export const POOL_SETTLED = { quick: 28, wild: 9, plain: 2, careful: 1 };

/** The strip with errors on: the settled mix, dealt out in one fixed order. */
export const POOL_DECK = (() => {
  const ids = [];
  for (const [id, n] of Object.entries(POOL_SETTLED)) for (let k = 0; k < n; k++) ids.push(id);
  const out = ids.slice(0, STEP_POOL);
  const rnd = mulberry32(60607);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
})();

/** The strip with errors off: one founder, forty times, and nothing can change. */
export const POOL_REST = new Array(STEP_POOL).fill(FOUND);

/** The evidence s03 lists, split the way it splits it. */
export const EVIDENCE = [
  {
    side: 'for', title: 'the evidence for',
    rows: [
      'the ribosome\'s RNA heart',
      'RNA tools in every cell',
      'ATP is an RNA nucleotide',
      'lab strands copy other strands',
    ],
  },
  {
    side: 'against', title: 'the evidence against',
    rows: ['no full self-copier made yet', 'the first nucleotides are hard'],
  },
];
export const ONE_OF_SEVERAL = 'a hypothesis, and one of several';

/** The three words s03 ends on, in the order it ends on them. */
export const VERDICTS = [
  { text: 'supported', mark: 'yes' },
  { text: 'not proven', mark: 'no' },
  { text: 'not the only idea', mark: 'no' },
];
