/**
 * MeiosisKit - L08-03-02 ("The shuffle"): the one model behind all three
 * MeiosisShuffleScene presets, and every part they share - the microscope
 * field, the cell, the chromosomes drawn in two shades (one from each
 * parent), the bivalents lining up, the two divisions, the tetrad of four
 * gametes, the book that files the gametes it has found, and the linked
 * chromosome of the no-crossing world.
 *
 * THE MODEL. One cell, n homologous pairs. Pair p has two members: the
 * maternal one and the paternal one, drawn in two shades. Every chromosome
 * was copied first (s03 beat 0), so each member is two sister chromatids
 * joined at its centromere. Then:
 *
 *   copy   each single chromosome thickens and gains its sister, joined.
 *   lineup the pairs come together across the cell's middle, one member from
 *          each parent side by side. WHICH member goes to which side is a
 *          fresh coin for every pair, every run.
 *   swap   only when the exchange is on: while the pair lies together, two of
 *          its four chromatids, one from each member, trade a stretch, so each
 *          is left carrying a piece of the other. The number of distinct kinds
 *          is then not 2^n at all.
 *   div1   the pairs separate: the left daughter takes one member of every
 *          pair, the right daughter the other.
 *   div2   the copies separate: each daughter splits into two, and every one
 *          of the four gametes holds one chromosome of every pair.
 *   out    the tetrad sits there; the scene files its gametes.
 *
 * A crossover is reciprocal and it uses ONE breakpoint: the two members
 * trade at the same place, so neither can come away with a segment the other
 * kept. It also uses only two of a bivalent's four chromatids, one from each
 * member; the sister that sat out keeps the whole chromosome. So with the
 * exchange off one meiosis gives two kinds (the sisters are copies), and
 * with it on it can give four. 2^n is the number of kinds a person makes
 * over many meioses, not over one. The book counts kinds, never gametes.
 *
 * NUMBERS. Three pairs is Kabir's toy cell (2^3 = 8 kinds, slide s01) and
 * twenty-three is a human (2^23 = 8,388,608, "over eight million", slide
 * s03). More than six pairs cannot be drawn one by one inside a cell, so
 * past six the cell is drawn as a karyotype bundle and a magnifier shows
 * three real pairs. A meiosis takes hours; one run here takes about six
 * seconds. Colours from theme tokens only.
 */
import {
  mix, alpha, lighten, darken, font, pill, rr, ellipse, blob, leader,
  mulberry32, outBack, drawCard, drawWall, sparkle,
} from '../shared/StoryKit.js';
import { drawField, drawCell } from '../L08-01-03/MitosisKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { drawSeed } from '../L00-01-03/SeedKit.js';
import { drawJar, jarBox } from '../shared/LabKit.js';

export { drawKabir, drawSeed, drawJar, jarBox, drawField, drawCell };

// -- Glyphs as char codes, so this file stays pure ASCII ------------------------

export const TIMES = String.fromCharCode(215);   // multiplication sign
export const ARROW = String.fromCharCode(8594);   // right arrow
export const TICK = String.fromCharCode(10003);  // tick
export const CROSS = String.fromCharCode(10007); // cross
export const DOT = String.fromCharCode(183);     // middle dot
export const SUP2 = String.fromCharCode(178);     // superscript two
export const SUP3 = String.fromCharCode(179);     // superscript three
export const SUP23 = SUP2 + SUP3;                 // "23"

const TAU = Math.PI * 2;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, u) => a + (b - a) * u;
const smooth = (u) => u * u * (3 - 2 * u);
/** From the piecewise phases: which phase, and how far through it (0..1). */
const easeInOut = smooth;

// -- The two parent shades -------------------------------------------------------

/** One shade for the chromosomes a person got from their mother, one for the father. */
export const MOTHER = 's4';
export const FATHER = 's7';
export const parentCol = (c, k) => c[k === 'm' ? MOTHER : FATHER];
export const segCol = (c, segs, i) => parentCol(c, segs[i] || segs[0]);

// -- Where everything sits, in the 680 x 520 design space ------------------------

export const G = {
  cx: 206, cy: 250,            // the cell's centre
  fieldR: 142,
  rx: 112, ry: 108,            // the one cell
  pileGap: 20, pilePitch: 26, pileLen: 40, pileW: 6,
  rodLen: 46, rodW: 7,         // a copied chromosome
  bpitch: 40, sw: 11,          // a pair on the equator: column pitch, chromatid gap
  divX: 56, divPitch: 26, divLen: 44,
  qDx: 56, qDy: 52, qRx: 40, qRy: 46,     // the four gametes
  qPitch: 32, qLen: 26, qW: 7,
};

/** The book on the right: every gamete the learner has found so far. */
export const BOOK = { x: 372, y: 26, w: 292, h: 468 };

/** Past this many pairs the cell is drawn as a bundle, not one rod at a time. */
export const DENSE_AT = 7;
/** A run's phases, in order, with the short static chip each one gets. */
export const PHASES = [
  { id: 'copy', dur: 0.9, chip: 'copy' },
  { id: 'lineup', dur: 1.3, chip: 'line up' },
  { id: 'swap', dur: 1.5, chip: 'swap' },
  { id: 'div1', dur: 1.2, chip: 'pairs apart' },
  { id: 'div2', dur: 1.2, chip: 'copies apart' },
  { id: 'out', dur: 0.8, chip: 'gametes' },
];
export const phaseIndex = (id) => Math.max(0, PHASES.findIndex((p) => p.id === id));
/** How long a full run takes, in seconds. */
export const RUN_S = PHASES.reduce((a, p) => a + p.dur, 0);

// -- One chromosome ---------------------------------------------------------------

/**
 * One chromatid: a rod of one or more segments, top to bottom, each segment
 * coloured for the parent it came from. o: { alpha, flash, genes } - flash
 * white-lights the whole rod (a segment that has just changed hands) and
 * genes draws one dot per band, so two members of a pair visibly carry the
 * same genes in the same order.
 */
export function drawGeneRod(ctx, c, x, y, len, w, segs, o = {}) {
  if (len < 3 || w < 1.4) return;
  const n = Math.max(1, segs.length);
  const h = len / n;
  const base = segCol(c, segs, 0);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // the cushion, one shade under the rod
  rr(ctx, x - w / 2 - 1, y - len / 2 + 3, w + 2, len + 2, w / 2 + 1);
  ctx.fillStyle = darken(base, 0.4);
  ctx.fill();
  for (let i = 0; i < n; i++) {
    const col = segCol(c, segs, i);
    const y0 = y - len / 2 + i * h;
    rr(ctx, x - w / 2, y0, w, h - (i === n - 1 ? 0 : 1.2), Math.min(w / 2, 3.5));
    ctx.fillStyle = col;
    ctx.fill();
  }
  // one highlight down the left of the whole rod
  rr(ctx, x - w / 2 + 1.2, y - len / 2 + 3, Math.max(1.4, w * 0.22), len - 6, 1);
  ctx.fillStyle = alpha(lighten(base, 0.6), 0.8);
  ctx.fill();
  if (o.flash) {
    rr(ctx, x - w / 2 - 1, y - len / 2 + 3, w + 2, len + 2, w / 2 + 1);
    ctx.fillStyle = alpha(c.label, 0.5 * o.flash);
    ctx.fill();
  }
  if (o.genes !== false && w >= 5 && h >= 5) {
    for (let i = 0; i < n; i++) {
      ctx.beginPath();
      ctx.arc(x, y - len / 2 + (i + 0.5) * h, Math.min(w * 0.24, h * 0.22), 0, TAU);
      ctx.fillStyle = darken(segCol(c, segs, i), 0.62);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** The join that holds two sister chromatids together, drawn as a bead between them. */
export function drawCentromere(ctx, c, xa, xb, y, col) {
  ctx.save();
  ctx.beginPath();
  ctx.arc((xa + xb) / 2, y, 3.4, 0, TAU);
  ctx.fillStyle = darken(col, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc((xa + xb) / 2 - 0.8, y - 0.8, 1.5, 0, TAU);
  ctx.fillStyle = alpha(lighten(col, 0.7), 0.9);
  ctx.fill();
  ctx.restore();
}

/**
 * n chromosomes side by side: one gamete, or one slot in the book. Past six
 * the row is thinned to six rods spread evenly along it, so a twenty-three
 * pair gamete is still a thumbnail rather than a bar across the card.
 */
export function drawStack(ctx, c, x, y, sigs, len, w, pitch, o = {}) {
  const n = sigs.length;
  const MAX = 6;
  const idx = n <= MAX
    ? sigs.map((_, i) => i)
    : Array.from({ length: MAX }, (_, k) => Math.round((k * (n - 1)) / (MAX - 1)));
  for (let k = 0; k < idx.length; k++) {
    const px = x + (k - (idx.length - 1) / 2) * pitch;
    drawGeneRod(ctx, c, px, y, len, w, sigs[idx[k]], { alpha: o.alpha, genes: o.genes });
  }
}

// -- The run ----------------------------------------------------------------------

/** The gene stretch a crossover makes in pair p, member m (0 maternal, 1 paternal). */
function crossedSegs(m, pos) {
  const out = [];
  for (let i = 0; i < 3; i++) out.push(i <= pos ? (m === 0 ? 'm' : 'f') : (m === 0 ? 'f' : 'm'));
  return out;
}

export class MeiosisRun {
  constructor() {
    this.opts = { pairs: 3, exchange: false };
    this.phase = 'copy';
    this.u = 0;
    this.phaseT = 0;
    this.playing = false;
    this.finished = false;
    this.seed = 1;
    this.face = 'full';
    this.build();
  }

  /**
   * n pairs, exchange on or off, and a fresh line-up for this run.
   *
   * segs is indexed by CHROMATID, not by member: four of them per pair, the
   * first two the maternal member's sisters and the last two the paternal
   * member's. A crossover uses one chromatid of each homolog and leaves the
   * other sister of each alone, so a bivalent drawn with the exchange on has
   * two mosaic rods and two whole ones - which is what makes one meiosis give
   * four kinds rather than two. (Both breakpoints are the same single pos: a
   * crossover is reciprocal, so neither member can come away with a segment
   * the other kept.)
   */
  build(opts = {}, seed = this.seed) {
    this.opts = { ...this.opts, ...opts };
    this.seed = seed;
    this.n = this.opts.pairs;
    this.dense = this.n >= DENSE_AT;
    const rnd = mulberry32(seed * 7919 + this.n * 131);
    this.leftOf = [];
    this.segs = [];
    this.breaks = [];
    this.recomb = [];
    this.jit = [];
    for (let p = 0; p < this.n; p++) {
      this.leftOf.push(rnd() < 0.5 ? 0 : 1);
      // ONE breakpoint for the pair: a crossover is reciprocal, so the two
      // members trade at the same place and neither can come away with a
      // segment the other kept. Drawing the spot per member made half of all
      // pairs non-reciprocal (segment 1 paternal on both homologues).
      const pos = rnd() < 0.5 ? 0 : 1;
      this.breaks.push(pos);
      // and one chromatid of each member: the sister that did not take part
      // keeps the whole chromosome it was copied as
      const took = [rnd() < 0.5 ? 0 : 1, rnd() < 0.5 ? 0 : 1];
      const segs = [], recomb = [];
      for (let j = 0; j < 4; j++) {
        const m = this.member(j), s = j % 2;
        const trades = this.opts.exchange && s === took[m];
        segs.push(trades ? crossedSegs(m, pos) : [m === 0 ? 'm' : 'f']);
        recomb.push(trades);
      }
      this.segs.push(segs);
      this.recomb.push(recomb);
      this.jit.push([[(rnd() - 0.5) * 11, (rnd() - 0.5) * 9], [(rnd() - 0.5) * 11, (rnd() - 0.5) * 9]]);
    }
    this.rnd = rnd;
    this.phase = 'copy';
    this.u = 0;
    this.phaseT = 0;
    this.playing = false;
    this.finished = false;
    this.face = 'full';
  }

  /** Play the run from the top. stopAfter: a phase id to hold at (the explain scene). */
  start(seed, stopAfter = null) {
    this.build({}, seed);
    this.stopAfter = stopAfter;
    this.playing = true;
    this.t = 0;
  }

  get busy() { return this.playing; }

  /** Which chromatid of which member this chromatid is: 0,1 maternal, 2,3 paternal. */
  member(j) { return j < 2 ? 0 : 1; }

  /**
   * The four gametes, one per quadrant: the left pair of quadrants holds the
   * member of every pair that went left, the right pair the one that went
   * right, and the two sisters of each land in the two quadrants of that side.
   * The sisters are read one chromatid at a time, because with the exchange
   * on they are no longer the same: only one of each pair's two sisters traded.
   */
  gametes() {
    const out = [];
    for (let j = 0; j < 4; j++) {
      const sig = [];
      for (let p = 0; p < this.n; p++) {
        const m = j < 2 ? this.leftOf[p] : 1 - this.leftOf[p];
        sig.push(this.segs[p][m * 2 + (j % 2)].slice());
      }
      out.push(sig);
    }
    return out;
  }

  /** Which parent a quadrant's copy of pair p came from, in this run. */
  sideOfQuadrant(j, p) { return j < 2 ? this.leftOf[p] : 1 - this.leftOf[p]; }

  /** Did chromatid j of pair p take part in the exchange? Two of the four do. */
  traded(p, j) { return !!this.recomb[p][j]; }

  /** A gamete's identity: 'mmm' for a whole maternal set, 'mff' for a swapped one. */
  static key(sig) { return sig.map((s) => s.join('')).join('|'); }
  key(sig) { return MeiosisRun.key(sig); }

  step(d) {
    if (!this.playing) return null;
    const want = this.opts.exchange ? PHASES : PHASES.filter((p) => p.id !== 'swap');
    let i = phaseIndex(this.phase);
    if (i < 0) i = 0;
    const list = want.filter((p) => p.id === this.phase);
    const dur = list.length ? list[0].dur : 0;
    this.phaseT += d;
    this.u = dur > 0 ? clamp01(this.phaseT / dur) : 1;
    if (this.phase === 'lineup' || this.phase === 'swap') this.face = 'grip';
    else this.face = 'full';
    if (this.phaseT < dur) return null;
    const ended = this.phase;
    if (this.stopAfter === ended) { this.playing = false; this.finished = true; this.u = 1; return ended; }
    const next = want[i + 1];
    if (!next) { this.playing = false; this.finished = true; return 'done'; }
    this.phase = next.id;
    this.phaseT = 0;
    this.u = 0;
    return ended;
  }

  // -- where every chromatid is, phase by phase ------------------------------------
  key_(name, p, j) {
    const n = this.n, m = this.member(j), s = j % 2;
    const jx = this.jit[p][m][0], jy = this.jit[p][m][1];
    if (name === 'a') return { x: G.cx + (m - 0.5) * 2 * G.pileGap + jx, y: G.cy + (p - (n - 1) / 2) * G.pilePitch + jy, w: G.pileW, len: G.pileLen };
    if (name === 'b') return { x: G.cx + (m - 0.5) * 2 * G.pileGap + jx + (s ? 1 : -1) * 4.5, y: G.cy + (p - (n - 1) / 2) * G.pilePitch + jy, w: G.rodW, len: G.rodLen };
    if (name === 'c') return { x: G.cx + (p - (n - 1) / 2) * G.bpitch + (j - 1.5) * G.sw, y: G.cy, w: G.rodW, len: G.rodLen };
    if (name === 'd') {
      const side = this.leftOf[p] === m ? -1 : 1;
      return { x: G.cx + side * G.divX + (s ? 1 : -1) * 5, y: G.cy + (p - (n - 1) / 2) * G.divPitch, w: G.rodW, len: G.divLen };
    }
    return { x: G.cx + (j < 2 ? -1 : 1) * G.qDx, y: G.cy + (s ? 1 : -1) * G.qDy + (p - (n - 1) / 2) * G.qPitch, w: G.qW, len: G.qLen };
  }

  posAt(p, j) {
    const u = smooth(this.u);
    const a = this.key_('a', p, j), b = this.key_('b', p, j), cc = this.key_('c', p, j);
    const d = this.key_('d', p, j), e = this.key_('e', p, j);
    const mix2 = (f, g) => ({ x: lerp(f.x, g.x, u), y: lerp(f.y, g.y, u), w: lerp(f.w, g.w, u), len: lerp(f.len, g.len, u) });
    if (this.phase === 'copy') return mix2(a, b);
    if (this.phase === 'lineup') return mix2(b, cc);
    if (this.phase === 'swap') return cc;
    if (this.phase === 'div1') return mix2(cc, d);
    if (this.phase === 'div2') return mix2(d, e);
    return e;
  }

  /** The swap is under way: the stretch that changes hands. 0..1, or 0 when off. */
  get swapping() { return this.phase === 'swap' && this.opts.exchange ? this.u : 0; }

  /** The phase this run has reached, for the fixed row of phase chips. */
  reached() {
    if (!this.playing && !this.finished) return -1;
    if (!this.playing) return PHASES.length;      // the run is over: every chip is done
    return phaseIndex(this.phase);
  }

  // -- drawing ---------------------------------------------------------------------
  draw(ctx, c, t) {
    if (this.dense) return this.drawDense(ctx, c, t);
    const at = (p, j) => this.posAt(p, j);
    const swapU = this.swapping;
    drawCell(ctx, c, G.cx, G.cy, G.rx, G.ry, { t, ph: 0.4, face: this.face, faceScale: 20 });
    this.drawEquator(ctx, c);
    // the four daughter cells, once the second division is under way: they sit
    // inside the parent cell, which is still the wall they came from
    if (this.phase === 'div2' || this.phase === 'out') {
      const k = this.phase === 'out' ? 1 : smooth(this.u);
      for (let j = 0; j < 4; j++) {
        const e = this.key_('e', 0, j);
        const pop = this.phase === 'out' ? 1 + 0.06 * Math.sin(t * 6) : 1;
        drawCell(ctx, c, e.x, e.y, G.qRx * k * pop, G.qRy * k * pop, {
          t, ph: 0.3 + j * 0.7, face: this.face, faceScale: 9,
        });
      }
    }
    for (let p = 0; p < this.n; p++) {
      for (let j = 0; j < 4; j++) {
        const q = at(p, j);
        let segs = this.segs[p][j];
        let flash = 0;
        if (this.traded(p, j) && swapU > 0.55) { flash = 1 - (swapU - 0.55) / 0.45; }
        drawGeneRod(ctx, c, q.x, q.y, q.len, q.w, segs, { flash, genes: true });
      }
      // the join that holds the sisters together, while they are still sisters
      if (this.phase !== 'div2' && this.phase !== 'out') {
        for (let m = 0; m < 2; m++) {
          const a = at(p, m * 2), b = at(p, m * 2 + 1);
          drawCentromere(ctx, c, a.x, b.x, a.y, parentCol(c, m === 0 ? 'm' : 'f'));
        }
      }
    }
    if (swapU > 0) this.drawSwapArrows(ctx, c, t, swapU);
  }

  /** The equator the pairs line up across. */
  drawEquator(ctx, c) {
    ctx.save();
    ctx.strokeStyle = alpha(c.glass, 0.4);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 8]);
    ctx.beginPath();
    ctx.moveTo(G.eq, G.cy - G.ry * 0.82);
    ctx.lineTo(G.eq, G.cy + G.ry * 0.82);
    ctx.stroke();
    ctx.restore();
  }

  /** Which of the two possible crossover spots pair p used. Both members use it. */
  crossPos(p) { return this.breaks[p]; }

  /**
   * The two arrows that carry a stretch from one member of a pair to the other.
   * They join the two chromatids that actually traded, which are not always
   * the two nearest the middle now that a crossover can pick either sister.
   */
  drawSwapArrows(ctx, c, t, u) {
    ctx.save();
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (let p = 0; p < this.n; p++) {
      const a = this.traders(p);
      if (!a) continue;
      const xa = this.key_('c', p, a[0]).x;
      const xb = this.key_('c', p, a[1]).x;
      const col = mix(c.warning, c.label, 0.15);
      const yy = G.cy + (p - (this.n - 1) / 2) * 6;
      const k = 0.4 + 0.6 * Math.sin(u * Math.PI);
      ctx.globalAlpha = 0.35 + 0.65 * k;
      for (const [x0, x1, dir] of [[xa, xb, 1], [xb, xa, -1]]) {
        const bend = yy - 16 * dir * (0.5 + 0.5 * Math.sin(u * Math.PI));
        ctx.strokeStyle = col;
        ctx.beginPath();
        ctx.moveTo(x0, yy);
        ctx.quadraticCurveTo((x0 + x1) / 2, bend, x1, yy);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x1, yy);
        ctx.lineTo(x1 - dir * 6, yy - 5);
        ctx.moveTo(x1, yy);
        ctx.lineTo(x1 - dir * 6, yy + 5);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /** The two chromatids of pair p that trade, as chromatid indices, or null. */
  traders(p) {
    const out = [];
    for (let j = 0; j < 4; j++) if (this.recomb[p][j]) out.push(j);
    return out.length === 2 ? out : null;
  }

  /** Twenty-three pairs cannot be drawn one at a time: a bundle plus a magnifier. */
  drawDense(ctx, c, t) {
    const n = this.n;
    const pitch = Math.min(11, (G.ry * 1.7) / n);
    const h = Math.max(4, pitch - 2);
    const w = 3.6;
    const q = this.phase;
    const u = smooth(this.u);
    const spread = q === 'div1' ? u : q === 'div2' || q === 'out' ? 1 : 0;
    const quad = q === 'div2' || q === 'out';
    const copied = q === 'copy' ? u : 1;
    drawCell(ctx, c, G.cx, G.cy, G.rx, G.ry, { t, ph: 0.4, face: this.face, faceScale: 20 });
    if (quad) {
      for (let j = 0; j < 4; j++) {
        const e = this.key_('e', 0, j);
        drawCell(ctx, c, e.x, e.y, G.qRx, G.qRy, { t, ph: 0.3 + j * 0.7, face: this.face, faceScale: 9 });
      }
    }
    for (let p = 0; p < n; p++) {
      for (let m = 0; m < 2; m++) {
        for (let s = 0; s < 2; s++) {
          const j = m * 2 + s;
          let x, y;
          if (quad) {
            // one compact stack per gamete: n dashes, two columns of sisters
            const qx = G.cx + (j < 2 ? -1 : 1) * G.qDx;
            const qy = G.cy + (j % 2 ? 1 : -1) * G.qDy;
            x = qx + (s ? 4.5 : -4.5);
            y = qy + (p - (n - 1) / 2) * ((G.qRy * 1.55) / n);
          } else {
            // the pair tightens across the equator, then each member walks to its pole
            const side = this.leftOf[p] === m ? -1 : 1;
            const tight = q === 'lineup' || q === 'swap' ? 1 : 0;
            const off = (s ? 1 : -1) * 4.5 * copied;
            const jx = this.jit[p][m][0] * 0.3;
            const x0 = lerp(G.cx + (m - 0.5) * 2 * 24 + off + jx, G.cx + (m - 0.5) * 2 * 9 + off * 0.8, tight);
            x = lerp(x0, G.cx + side * G.divX + off, spread);
            y = G.cy + (p - (n - 1) / 2) * pitch;
          }
          drawGeneRod(ctx, c, x, y, h, w, this.segs[p][j], { genes: false });
        }
      }
    }
    this.drawMagnifier(ctx, c, t);
  }

  /** The inset that shows what one pair really looks like, at any pair count. */
  drawMagnifier(ctx, c, t) {
    const x = 94, y = 324, r = 32;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y + 4, r + 6, 0, TAU);
    ctx.fillStyle = darken(c.bgDeep, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r + 6, 0, TAU);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = mix(c.bgDeep, c.s5, 0.14);
    ctx.fill();
    const magX = (j) => x + (j < 2 ? -11 : 11) + (j % 2 ? 4 : -4);
    for (let p = 0; p < 3; p++) {
      for (let j = 0; j < 4; j++) {
        drawGeneRod(ctx, c, magX(j), y + (p - 1) * 17, 15, 5, this.segs[p][j], { genes: false });
      }
    }
    const sw = this.swapping;
    if (sw > 0) {
      ctx.save();
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.strokeStyle = mix(c.warning, c.label, 0.15);
      for (let p = 0; p < 3; p++) {
        const a = this.traders(p);
        if (!a) continue;
        const xa = magX(a[0]), xb = magX(a[1]);
        const yy = y + (p - 1) * 17;
        for (const dir of [1, -1]) {
          ctx.beginPath();
          ctx.moveTo(xa, yy - 3);
          ctx.lineTo(xb, yy - 3);
          ctx.moveTo(xb, yy - 3);
          ctx.lineTo(xb - 6 * dir, yy - 7);
          ctx.moveTo(xb, yy - 3);
          ctx.lineTo(xb - 6 * dir, yy + 1);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(x, y, r, Math.PI * 1.05, Math.PI * 1.45);
    ctx.strokeStyle = alpha(lighten(c.glass, 0.35), 0.55);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'one pair, big', x, y + r + 18, { bg: c.labelMuted, size: 14 });
    sparkle(ctx, x - r * 0.5, y - r * 0.4, 6, alpha(c.glass, 0.3));
  }
}

// -- The book of gametes found ------------------------------------------------------

const fmt = (n) => n.toLocaleString('en-US');
export const POW2_23 = 8388608;                 // 2^23, "over eight million" (slide s03)
export const KINDS_3 = 8;                      // 2^3 (slide s01)

/**
 * The record on the right: every kind of gamete the learner has found, one
 * slot each, and the count. Drawn as dots and bars, never as a number that
 * changes under the learner's eyes - the tally is a row of filled slots, and
 * the big number only ever appears once.
 */
export class GameteBook {
  constructor() { this.reset(3, false); }

  reset(pairs, exchange) {
    this.n = pairs;
    this.exchange = exchange;
    this.found = [];
    this.seen = new Set();
    this.revealed = false;      // the 2^n count, shown after the first run
    this.lastRun = null;        // the four gametes of the last run, for the 2 x 2
    this.mode = 'auto';         // 'auto' | 'sum' | 'seeds'
    this.pop = [];              // slot index -> seconds since it was filled
    this.t = 0;
  }

  /** File the four gametes of a finished run. Returns how many were new. */
  file(sigs) {
    this.lastRun = sigs;
    let added = 0;
    for (const sig of sigs) {
      const k = MeiosisRun.key(sig);
      if (this.seen.has(k)) continue;
      this.seen.add(k);
      this.found.push({ sig, at: this.t });
      added++;
    }
    this.revealed = true;
    return added;
  }

  get complete() { return !this.exchange && this.found.length >= Math.pow(2, this.n); }
  get max() { return this.exchange ? 0 : Math.pow(2, this.n); }

  step(d) { this.t += d; }

  /** The card. o: { title, note, reached } - title is a short static chip. */
  draw(ctx, c, t, o = {}) {
    const { x, y, w, h } = BOOK;
    drawCard(ctx, c, x, y, w, h);
    pill(ctx, c, o.title || 'gametes you have found', x + w / 2, y + 22, { bg: c.labelMuted, size: 14 });
    if (this.mode === 'sum') return this.drawSum(ctx, c, t, o);
    if (this.mode === 'seeds') return this.drawSeedList(ctx, c, t, o);
    if (this.n >= DENSE_AT) this.drawCount(ctx, c, t, o);
    else this.drawSlots(ctx, c, t, o);
  }

  /**
   * The summary beat: the three things the slide bolds, one row each, and a
   * row lights as the run reaches it. reached is the run's phase index.
   */
  drawSum(ctx, c, t, o = {}) {
    const { x, y, w } = BOOK;
    const cx = x + w / 2;
    const rows = [
      { id: 0, label: 'line up at random', icon: 'line' },
      { id: 3, label: 'copies split', icon: 'split' },
      { id: 2, label: 'stretches swap', icon: 'swap' },
    ];
    const reached = o.reached ?? -1;
    rows.forEach((r, i) => {
      const ry = y + 86 + i * 92;
      const on = reached >= r.id;
      rr(ctx, x + 22, ry - 34, w - 44, 68, 10);
      ctx.fillStyle = on ? mix(c.bgDeep, c.accent, 0.16) : mix(c.bgDeep, c.raised, 0.55);
      ctx.fill();
      ctx.strokeStyle = on ? alpha(c.accent, 0.7) : alpha(c.stroke, 0.5);
      ctx.lineWidth = 2;
      ctx.stroke();
      const ix = x + 54;
      ctx.save();
      ctx.strokeStyle = on ? c.accent : c.labelMuted;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      if (r.icon === 'line') {
        for (const d of [-1, 1]) {
          drawGeneRod(ctx, c, ix + d * 7, ry, 30, 5, [d < 0 ? 'm' : 'f'], { genes: false });
        }
      } else if (r.icon === 'split') {
        drawGeneRod(ctx, c, ix - 7, ry, 30, 5, ['m'], { genes: false });
        drawGeneRod(ctx, c, ix + 7, ry, 30, 5, ['f'], { genes: false });
        ctx.beginPath();
        ctx.moveTo(ix, ry - 16);
        ctx.lineTo(ix, ry + 16);
        ctx.stroke();
      } else {
        drawGeneRod(ctx, c, ix - 8, ry, 28, 5, ['m', 'f'], { genes: false });
        drawGeneRod(ctx, c, ix + 8, ry, 28, 5, ['f', 'm'], { genes: false });
      }
      ctx.restore();
      if (on) drawTick(ctx, c, x + 44, ry, 9);
      else {
        ctx.beginPath();
        ctx.arc(x + 44, ry, 8, 0, TAU);
        ctx.strokeStyle = alpha(c.stroke, 0.9);
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      pill(ctx, c, r.label, x + 68, ry, { bg: c.raised, ink: c.label, size: 15, align: 'left' });
    });
    pill(ctx, c, 'in every meiosis', cx, y + 380, { bg: c.labelMuted, size: 15 });
  }

  /**
   * The seed beat: what each seed in the jar carries, one row each. The pitch
   * is tight enough for a full jar - at the old 42 the ninth row landed on the
   * caption, which is what a seed the jar could not show looked like.
   */
  drawSeedList(ctx, c, t, o = {}) {
    const { x, y, w } = BOOK;
    const cx = x + w / 2;
    const sigs = o.seeds || [];
    sigs.forEach((sig, i) => {
      const ry = y + 58 + i * 30;
      rr(ctx, x + 22, ry - 14, w - 44, 28, 8);
      ctx.fillStyle = mix(c.bgDeep, c.raised, 0.6);
      ctx.fill();
      pill(ctx, c, `seed ${i + 1}`, x + 34, ry, { bg: c.raised, ink: c.label, size: 13, align: 'left' });
      drawStack(ctx, c, cx, ry, sig, 20, 5.5, 13, { genes: false });
      drawTick(ctx, c, x + w - 52, ry, 8);
    });
    pill(ctx, c, 'no two the same', cx, y + 442, { bg: c.accent, size: 15 });
  }

  /** Three pairs: eight slots, filling as the learner finds them. */
  drawSlots(ctx, c, t, o) {
    const { x, w } = BOOK;
    const cols = 2, rows = 4, sw = 128, sh = 52, gx = 12, gy = 8;
    const x0 = x + (w - (cols * sw + gx)) / 2;
    const y0 = BOOK.y + 46;
    for (let i = 0; i < KINDS_3; i++) {
      const px = x0 + (i % cols) * (sw + gx);
      const py = y0 + Math.floor(i / cols) * (sh + gy);
      const got = this.found[i];
      ctx.save();
      rr(ctx, px, py, sw, sh, 9);
      ctx.fillStyle = got ? mix(c.bgDeep, c.raised, 0.7) : alpha(c.stroke, 0.18);
      ctx.fill();
      ctx.strokeStyle = got ? alpha(c.stroke, 0.5) : alpha(c.stroke, 0.7);
      ctx.lineWidth = 2;
      ctx.setLineDash(got ? [] : [5, 5]);
      ctx.stroke();
      ctx.restore();
      if (got) {
        const age = this.t - got.at;
        const k = 1 + 0.12 * outBack(clamp01(age / 0.4)) * (1 - clamp01((age - 0.4) / 0.3));
        drawStack(ctx, c, px + sw / 2, py + sh / 2, got.sig, 30 * k, 8 * k, 20, { genes: true });
      } else {
        pill(ctx, c, '?', px + sw / 2, py + sh / 2, { bg: c.raised, ink: c.label, size: 15 });
      }
    }
    this.drawTally(ctx, c, t, y0 + rows * (sh + gy) + 10, o);
    // the count the slide works out, written out longhand
    if (!this.exchange) {
      pill(ctx, c, `2 ${TIMES} 2 ${TIMES} 2 = 8`, x + w / 2, BOOK.y + 356, { bg: c.raised, ink: c.label, size: 15 });
    }
  }

  /** The tally: a row of dots, one per kind, and a static label under it. */
  drawTally(ctx, c, t, y, o = {}) {
    const { x, w } = BOOK;
    const total = this.exchange ? 8 : Math.pow(2, this.n);
    const n = Math.min(8, total);
    const r = 7, gap = 20;
    const x0 = x + w / 2 - ((n - 1) * gap) / 2;
    for (let i = 0; i < n; i++) {
      const got = i < this.found.length;
      ctx.beginPath();
      ctx.arc(x0 + i * gap, y, r, 0, TAU);
      ctx.fillStyle = got ? c.good : mix(c.stroke, c.label, 0.25);
      ctx.fill();
      if (got) {
        ctx.beginPath();
        ctx.arc(x0 + i * gap, y, r, 0, TAU);
        ctx.strokeStyle = darken(c.good, 0.4);
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }
    const label = o.note || (this.exchange ? 'every one new' : 'kinds, from one person');
    pill(ctx, c, label, x + w / 2, y + 26, { bg: c.labelMuted, size: 14 });
  }

  /** Twenty-three pairs: the count, which only appears once a run has been made. */
  drawCount(ctx, c, t, o = {}) {
    const { x, y, w } = BOOK;
    const cx = x + w / 2;
    if (this.exchange) {
      // no closed form once the stretches swap, and the slide says so
      rr(ctx, cx - 96, y + 52, 192, 64, 10);
      ctx.fillStyle = mix(c.bgDeep, c.warning, 0.16);
      ctx.fill();
      ctx.strokeStyle = alpha(c.warning, 0.5);
      ctx.lineWidth = 2;
      ctx.stroke();
      if (this.revealed) {
        ctx.fillStyle = c.warning;
        ctx.font = font(c, 800, 32, true);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('no limit', cx, y + 84);
      } else {
        drawLock(ctx, c, cx, y + 84);
      }
      pill(ctx, c, 'stretches swap: no fixed count', cx, y + 144, { bg: c.labelMuted, size: 14 });
      this.drawFour(ctx, c, cx, y + 220, this.lastRun, { caption: '' });
      this.drawTally(ctx, c, t, y + 330, o);
      return;
    }
    // 2 to the 23rd
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 17);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`2${SUP23} kinds, one person`, cx, y + 62);
    rr(ctx, cx - 108, y + 78, 216, 66, 10);
    ctx.fillStyle = mix(c.bgDeep, c.raised, 0.8);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.6);
    ctx.lineWidth = 2;
    ctx.stroke();
    if (this.revealed) {
      ctx.fillStyle = c.good;
      ctx.font = font(c, 800, 30, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fmt(POW2_23), cx, y + 111);
    } else {
      drawLock(ctx, c, cx, y + 111);
    }
    this.drawFour(ctx, c, cx, y + 206, this.lastRun);
    this.drawTally(ctx, c, t, y + 330, o);
  }

  /**
   * The four gametes one meiosis makes, as a 2 x 2 - ghosts until a run has
   * been made. With the exchange off the two on each side are the same kind
   * twice, because they are sisters: one meiosis gives two kinds, not four.
   * With it on the sister that did not take part is still whole, so all four
   * can differ.
   */
  drawFour(ctx, c, cx, cy, sigs, o = {}) {
    for (let j = 0; j < 4; j++) {
      const gx = cx + (j % 2 ? 1 : -1) * 38;
      const gy = cy + (j < 2 ? -1 : 1) * 30;
      rr(ctx, gx - 34, gy - 25, 68, 50, 8);
      ctx.fillStyle = mix(c.bgDeep, c.raised, 0.7);
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.55);
      ctx.lineWidth = 2;
      ctx.stroke();
      if (sigs) {
        drawStack(ctx, c, gx, gy, sigs[j], 32, 5.5, 10.5, { genes: false });
      } else {
        for (let i = -1; i <= 1; i++) {
          rr(ctx, gx + i * 15 - 3, gy - 12, 6, 24, 3);
          ctx.fillStyle = alpha(c.stroke, 0.75);
          ctx.fill();
        }
      }
    }
    const cap = o.caption === '' ? '' : o.caption || 'four from one meiosis';
    if (cap) pill(ctx, c, cap, cx, cy + 74, { bg: c.labelMuted, size: 14 });
  }
}

/** A tick drawn, not typed: a bead with a check on it. */
export function drawTick(ctx, c, x, y, r = 9) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 3, r + 1.5, 0, TAU);
  ctx.fillStyle = darken(c.good, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r + 1.5, 0, TAU);
  ctx.fillStyle = c.good;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.45, y + 0.5);
  ctx.lineTo(x - r * 0.08, y + r * 0.4);
  ctx.lineTo(x + r * 0.5, y - r * 0.42);
  ctx.stroke();
  ctx.restore();
}

/** A small padlock, for a count that has not been earned yet. */
export function drawLock(ctx, c, x, y) {
  ctx.save();
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y - 7, 7, Math.PI, 0);
  ctx.stroke();
  rr(ctx, x - 11, y - 6, 22, 17, 4);
  ctx.fillStyle = c.labelMuted;
  ctx.fill();
  ctx.restore();
}

// -- The linked chromosome of the no-crossing world ---------------------------------

/**
 * One chromosome of the what-if: a chain of gene beads, a useful spelling
 * beside a harmful one. With the exchange off the whole chain is copied into
 * the child, bead for bead, and the two spellings stay chained for ever; with
 * it on, a crossover lands between them and the child can be given the useful
 * one without the harmful one.
 */
export class LinkRun {
  constructor() { this.configure(false); }

  configure(exchange) {
    this.exchange = exchange;
    this.t = 0;
    this.armed = exchange;
  }

  /** The child's copy: the whole chain, or a chain cut at the useful gene. */
  childBeads() {
    if (!this.exchange) return [2, 3, 1, 0];        // the grand chain, order kept
    return [2, 1, 0];                              // cut after bead 2: the useful one travels alone
  }

  step(d) { this.t += d; }
}

// -- Seeds in Ajji's jar, one combination each ---------------------------------------

/**
 * The last beat of the explain: a jar of moong seeds, and on each seed a band
 * for every pair, coloured for the parent that pair's chromosome came from.
 * combos: an array of segment lists, one per seed. o.rows/o.cols size the grid,
 * because a jar that fills up needs somewhere for the next seed to go.
 */
export function drawSeedJar(ctx, c, box, combos, t, o = {}) {
  drawJar(ctx, c, box, 0.12, { neck: true, cork: true });
  const rows = o.rows || 3, cols = o.cols || 4;
  const inner = (box.x1 - box.x0) - 56;
  const gx = cols > 1 ? inner / (cols - 1) : 0;
  const gy = 40;
  const y0 = box.y1 - 42 - (rows - 1) * gy;
  combos.slice(0, rows * cols).forEach((sig, i) => {
    const r = Math.floor(i / cols), k = i % cols;
    const x = box.x0 + 28 + gx * k;
    const y = y0 + r * gy;
    // what this seed carries: one short rod for each pair, in the parent's shade
    drawStack(ctx, c, x, y - 19, sig, 13, 4.5, 8, { genes: false });
    const pop = clamp01(((o.age ?? 1) - i * 0.1) / 0.4);
    drawSeed(ctx, c, x, y, 0.62 * (0.55 + 0.45 * outBack(pop)), t, {
      ang: ((i % 3) - 1) * 0.42, swell: 1,
    });
  });
  pill(ctx, c, o.label || 'a different mix in every seed', (box.x0 + box.x1) / 2, box.y1 + 20, { bg: c.accent, size: 15 });
}

/**
 * One chromosome of the what-if, lying down: a rod with four gene beads on
 * it, useful spellings first and harmful ones after, and the links between
 * them drawn as the chain that keeps them together.
 *
 * o:
 *   genes  four booleans, true for a useful spelling. A null is a bead whose
 *          spelling is not ours to call - drawn neutral, not green: crossing
 *          over moves a segment, it does not launder what is on it
 *   mixed  true when the right half came from the other parent
 *   arrive 0..1, how much of the right half has come in
 *   cut    index of the link that has been cut, or -1
 *   cutU   0..1, how open the cut is
 */
export function drawChainChrom(ctx, c, x, y, len, o = {}) {
  const h = 20, hw = len / 2;
  const genes = o.genes || [true, true, false, false];
  const r = o.r ?? 11;
  const beadX = (i) => x - hw + (i + 0.5) * (len / 4);
  const arrive = o.arrive ?? 1;
  const right = len / 2 * arrive;
  ctx.save();
  // the rod, in the two parent shades: one whole, or a mosaic
  const mid = x - hw + len / 2;
  const segs = o.mixed
    ? [[x - hw, len / 2, 'm'], [mid, right, 'f']]
    : [[x - hw, len * arrive, 'm']];
  for (const [sx, sw, side] of segs) {
    if (sw < 2) continue;
    rr(ctx, sx, y - h / 2 + 3, sw, h + 2, h / 2 + 1);
    ctx.fillStyle = darken(parentCol(c, side), 0.4);
    ctx.fill();
    rr(ctx, sx, y - h / 2, sw, h, h / 2);
    ctx.fillStyle = parentCol(c, side);
    ctx.fill();
    rr(ctx, sx + 3, y - h / 2 + 3, Math.min(3, sw - 6), h - 6, 1.5);
    ctx.fillStyle = alpha(lighten(parentCol(c, side), 0.6), 0.8);
    ctx.fill();
  }
  // the links: the chain that keeps neighbouring genes together
  const cut = o.cut ?? -1;
  for (let i = 0; i < 3; i++) {
    if (i === cut) continue;
    const a = beadX(i) + r * 0.8, b = beadX(i + 1) - r * 0.8;
    ctx.save();
    ctx.strokeStyle = alpha(c.bgDeep, 0.55);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a, y);
    ctx.lineTo(b, y);
    ctx.stroke();
    ctx.restore();
  }
  // the beads themselves. A null gene is the other parent's own spelling: it
  // is drawn in a neutral shade, because crossing over relocates a stretch of
  // a different person's chromosome and does not make it safe.
  for (let i = 0; i < 4; i++) {
    if (o.mixed && i >= 2 && arrive < 0.6) continue;
    const bx = beadX(i);
    const g = genes[i];
    const col = g == null ? c.labelMuted : g ? c.good : c.bad;
    ctx.beginPath();
    ctx.arc(bx, y + 3, r, 0, TAU);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, y, r, 0, TAU);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx - r * 0.32, y - r * 0.34, r * 0.28, 0, TAU);
    ctx.fillStyle = alpha(lighten(col, 0.7), 0.9);
    ctx.fill();
  }
  // the cut, opening
  const cu = o.cutU ?? 0;
  if (cut >= 0 && cu > 0) {
    const a = beadX(cut) + r * 0.8, b = beadX(cut + 1) - r * 0.8;
    const mid2 = (a + b) / 2;
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.65 * cu;
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a, y);
    ctx.lineTo(mid2, y);
    ctx.moveTo(mid2, y);
    ctx.lineTo(b, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mid2, y - 9 * cu);
    ctx.lineTo(mid2, y + 9 * cu);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

// -- A small drawn dial, so the what-if shows where the world is set ------------------

/**
 * The OFF/ON dial drawn on the apparatus (the host's control bar highlights
 * the pressed button too). x,y is the dial's centre; on is which side is lit.
 */
export function drawDial(ctx, c, x, y, on, o = {}) {
  const w = 116, h = 30;
  rr(ctx, x - w / 2, y - h / 2 + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, h / 2);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  const kw = w / 2 - 4;
  const kx = on ? x + w / 2 - kw / 2 - 2 : x - w / 2 + kw / 2 + 2;
  rr(ctx, kx - kw / 2, y - h / 2 + 4, kw, h - 8, (h - 8) / 2);
  ctx.fillStyle = darken(on ? c.good : c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, kx - kw / 2, y - h / 2 + 1, kw, h - 8, (h - 8) / 2);
  ctx.fillStyle = on ? c.good : c.raised;
  ctx.fill();
  const ink = on ? c.bgDeep : c.label;
  ctx.fillStyle = ink;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('OFF', x - w / 4, y);
  ctx.fillText('ON', x + w / 4, y);
  if (o.label) pill(ctx, c, o.label, x, y - h / 2 - 14, { bg: c.labelMuted, size: 14 });
}

/** A chip that says what a set of genes did, drawn beside a chain. */
export function drawChain(ctx, c, x, y, o = {}) {
  const genes = o.genes || [2, 3, 1, 0];
  const r = o.r ?? 11, gap = o.gap ?? 34;
  const x0 = x - ((genes.length - 1) * gap) / 2;
  for (let i = 0; i < genes.length; i++) {
    const bx = x0 + i * gap;
    const col = genes[i] === 0 || genes[i] === 1 ? c.good : c.bad;
    ctx.beginPath();
    ctx.arc(bx, y + 4, r, 0, TAU);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, y, r, 0, TAU);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx - r * 0.3, y - r * 0.34, r * 0.26, 0, TAU);
    ctx.fillStyle = alpha(lighten(col, 0.7), 0.9);
    ctx.fill();
  }
  // the chain: a link between every bead that stays together
  if (o.chained !== false) {
    ctx.save();
    ctx.strokeStyle = alpha(c.labelMuted, 0.8);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < genes.length - 1; i++) {
      if (o.broken != null && (i === o.broken || i + 1 === o.broken)) continue;
      ctx.moveTo(x0 + i * gap + r * 0.7, y);
      ctx.lineTo(x0 + (i + 1) * gap - r * 0.7, y);
    }
    ctx.stroke();
    ctx.restore();
  }
  if (o.broken != null && o.breakU > 0) {
    const i = o.broken;
    ctx.save();
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const u = clamp01(o.breakU);
    ctx.beginPath();
    ctx.moveTo(x0 + i * gap + r, y - 12 * u);
    ctx.lineTo(x0 + (i + 1) * gap - r, y - 12 * u);
    ctx.stroke();
    ctx.restore();
  }
}

/** Wall + field + bench, the shared backdrop for every scene in this folder. */
export function drawRoom(ctx, c, o = {}) {
  drawWall(ctx, c);
  if (o.bench !== false) {
    // a microscope stand the field sits in: a slab, a column, a base
    const wood = mix(c.wood, c.bgDeep, 0.55);
    const x = 20, y = 496, w = 640;
    rr(ctx, x, y + 5, w, 18, 8);
    ctx.fillStyle = darken(wood, 0.45);
    ctx.fill();
    rr(ctx, x, y, w, 18, 8);
    ctx.fillStyle = wood;
    ctx.fill();
    rr(ctx, x + 10, y + 3, w - 20, 4, 2);
    ctx.fillStyle = lighten(wood, 0.3);
    ctx.fill();
  }
  drawField(ctx, c, G.cx, G.cy, G.fieldR, o.t || 0);
}

/**
 * The row of phase chips under the field. Every chip's text is fixed for the
 * life of the run - the chip that is running is lit, the ones behind it are
 * ticked, and nothing ever has to change its wording where it stands.
 * o: { y0, t, showSwap, rows } - showSwap false leaves the exchange out of the
 * row, which is what the beats where it is off want.
 */
export function drawPhaseRow(ctx, c, reached, o = {}) {
  const ids = ['copy', 'lineup', ...(o.showSwap === false ? [] : ['swap']), 'div1', 'div2', 'out'];
  const half = Math.ceil(ids.length / 2);
  const rows = o.rows || [ids.slice(0, half), ids.slice(half)];
  for (let r = 0; r < rows.length; r++) {
    ctx.save();
    ctx.font = font(c, 800, 14);
    const widths = rows[r].map((id) => ctx.measureText(PHASES[phaseIndex(id)].chip).width + 24);
    ctx.restore();
    const total = widths.reduce((a, w) => a + w, 0) + (rows[r].length - 1) * 8;
    let x = G.cx - total / 2;
    for (let i = 0; i < rows[r].length; i++) {
      const i0 = phaseIndex(rows[r][i]);
      const on = i0 === reached;
      const done = i0 < reached;
      const bg = done ? c.good : on ? c.accent : mix(c.stroke, c.label, 0.25);
      pill(ctx, c, PHASES[i0].chip, x + widths[i] / 2, o.y0 + r * 28, {
        bg, size: 14, scale: on ? 1 + 0.06 * Math.sin((o.t || 0) * 5) : 1,
      });
      x += widths[i] + 8;
    }
  }
}
